import crypto from "crypto";
import { sql } from "drizzle-orm";

import { db } from "@/db";

export interface MophIdpConfig {
  apiUrl: string;
  hcode: string;
  apiToken: string;
}

export function getMophIdpConfig(): MophIdpConfig {
  const apiUrl = (
    process.env.MOPH_IDP_API_URL || "https://phr1.moph.go.th/idp/api"
  ).replace(/\/+$/, "");
  const hcode = (process.env.MOPH_IDP_HCODE || "11081").trim();
  const apiToken = (process.env.MOPH_IDP_API_TOKEN || "").trim();

  if (!apiToken) {
    throw new Error(
      "ยังไม่ได้ตั้งค่า MOPH_IDP_API_TOKEN ในไฟล์ .env กรุณาตรวจสอบการตั้งค่า",
    );
  }

  return { apiUrl, hcode, apiToken };
}

export function hashCidSha256(cid: string): string {
  return crypto
    .createHash("sha256")
    .update(cid.replace(/\D/g, ""))
    .digest("hex")
    .toLowerCase();
}

let cachedProviderColumn: string | null | undefined = undefined;

/** ตรวจสอบชื่อคอลัมน์ Provider ID ใน tbl_account */
export async function detectProviderIdColumn(): Promise<string | null> {
  if (cachedProviderColumn !== undefined) return cachedProviderColumn;

  try {
    const [rawRows] = await db.execute(sql`SHOW COLUMNS FROM \`tbl_account\``);
    const rows = Array.isArray(rawRows)
      ? (rawRows as Array<Record<string, unknown>>)
      : [];

    const candidates = ["provider_id", "providerid", "moph_id", "health_id"];
    for (const candidate of candidates) {
      const found = rows.find(
        (r) =>
          String(r.Field ?? r.field ?? "")
            .trim()
            .toLowerCase() === candidate,
      );
      if (found) {
        cachedProviderColumn = String(found.Field ?? found.field).trim();
        return cachedProviderColumn;
      }
    }
  } catch {
    // ignore
  }

  cachedProviderColumn = null;
  return null;
}

export async function checkHasProviderIdColumn(): Promise<boolean> {
  const col = await detectProviderIdColumn();
  return Boolean(col);
}

/** สร้างคอลัมน์ provider_id ใน tbl_account อัตโนมัติหากยังไม่มี */
async function ensureProviderIdColumn(): Promise<string> {
  const existing = await detectProviderIdColumn();
  if (existing) return existing;

  await db.execute(sql`
    ALTER TABLE \`tbl_account\`
    ADD COLUMN \`provider_id\` VARCHAR(100) NULL DEFAULT NULL
  `);

  cachedProviderColumn = "provider_id";
  return "provider_id";
}

function extractResultList(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return payload.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    );
  }
  if (!payload || typeof payload !== "object") return [];

  const obj = payload as Record<string, unknown>;
  for (const key of [
    "data",
    "result",
    "personnel",
    "records",
    "items",
    "list",
  ]) {
    const val = obj[key];
    if (Array.isArray(val)) {
      return val.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object",
      );
    }
  }
  return [];
}

export interface MophPersonnelSyncResult {
  hcode: string;
  totalChecked: number;
  matchedCount: number;
  updatedCount: number;
  syncedAt: string;
  message: string;
}

/**
 * เชื่อมต่อ MOPH IDP API (POST /idp/api/update_moph_personnel)
 * โดยใช้ MOPH_IDP_HCODE และ MOPH_IDP_API_TOKEN จากไฟล์ .env
 */
export async function syncMophProviderPersonnel(): Promise<MophPersonnelSyncResult> {
  const { apiUrl, hcode, apiToken } = getMophIdpConfig();
  const providerCol = await ensureProviderIdColumn();
  const providerColIdent = sql.raw(`\`${providerCol}\``);

  // 1. ดึงข้อมูลบุคลากรที่มีเลขบัตรประชาชน 13 หลักในระบบ
  const [accountRaw] = await db.execute(sql`
    SELECT
      \`u\`.\`ac_id\`,
      \`u\`.\`ac_cid\`,
      \`u\`.\`ac_pname\`,
      \`u\`.\`ac_fname\`,
      \`u\`.\`ac_lname\`,
      \`u\`.\`ac_email\`,
      \`u\`.\`ac_phone_number\`,
      \`u\`.\`ac_active\`,
      \`p\`.\`ps_name\`,
      \`d\`.\`dep_name\`
    FROM \`tbl_account\` AS \`u\`
    LEFT JOIN \`tbl_position\` AS \`p\` ON \`u\`.\`ps_id\` = \`p\`.\`ps_id\`
    LEFT JOIN \`tbl_department\` AS \`d\` ON \`u\`.\`dep_id\` = \`d\`.\`dep_id\`
    WHERE \`u\`.\`ac_cid\` IS NOT NULL AND LENGTH(TRIM(\`u\`.\`ac_cid\`)) = 13
    ORDER BY \`u\`.\`ac_active\` DESC, \`u\`.\`ac_id\` ASC
  `);

  const accounts = Array.isArray(accountRaw)
    ? (accountRaw as Array<Record<string, unknown>>)
    : [];

  const validPersonnel = accounts
    .map((acc) => ({
      ac_id: Number(acc.ac_id),
      cid: String(acc.ac_cid ?? "").replace(/\D/g, ""),
      pname: String(acc.ac_pname ?? "").trim(),
      fname: String(acc.ac_fname ?? "").trim(),
      lname: String(acc.ac_lname ?? "").trim(),
      email: String(acc.ac_email ?? "").trim(),
      phone: String(acc.ac_phone_number ?? "").replace(/\D/g, ""),
      position: String(acc.ps_name ?? "").trim(),
      department: String(acc.dep_name ?? "").trim(),
      active: Number(acc.ac_active ?? 1) === 1 ? "Y" : "N",
    }))
    .filter((p) => p.cid.length === 13);

  const cidRawMap = new Map<string, number>();
  const cidHashMap = new Map<string, number>();
  for (const person of validPersonnel) {
    cidRawMap.set(person.cid, person.ac_id);
    cidHashMap.set(hashCidSha256(person.cid), person.ac_id);
  }

  // 2. เตรียม Header ตามสเปก MOPH IDP: "11081 : {TOKEN}"
  const hcodeTokenString = apiToken.includes(":")
    ? apiToken
    : `${hcode} : ${apiToken}`;

  const endpoint = `${apiUrl}/update_moph_personnel`;

  const requestBody = JSON.stringify({
    hcode,
    hospcode: hcode,
    token: apiToken,
    personnel: validPersonnel.map((p) => ({
      cid: p.cid,
      pname: p.pname,
      fname: p.fname,
      lname: p.lname,
      position: p.position,
      department: p.department,
      status: p.active,
    })),
  });

  const headerVariants: Array<Record<string, string>> = [
    {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: hcodeTokenString,
      "X-Hcode": hcode,
    },
    {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${hcodeTokenString}`,
    },
    {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${apiToken}`,
      "X-Hcode": hcode,
    },
  ];

  let responseOk = false;
  let parsedResponse: unknown = null;
  let lastErrorDetail = "";

  for (const headers of headerVariants) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: requestBody,
        signal: controller.signal,
        cache: "no-store",
      });

      const rawText = await res.text();
      try {
        parsedResponse = JSON.parse(rawText);
      } catch {
        parsedResponse = null;
      }

      const msgCode =
        parsedResponse &&
        typeof parsedResponse === "object" &&
        "MessageCode" in parsedResponse
          ? Number((parsedResponse as { MessageCode?: unknown }).MessageCode)
          : res.status;

      if (res.ok && msgCode !== 401 && msgCode !== 403) {
        responseOk = true;
        break;
      }

      const apiMsg =
        parsedResponse &&
        typeof parsedResponse === "object" &&
        "Message" in parsedResponse
          ? String((parsedResponse as { Message?: unknown }).Message ?? "")
          : rawText.slice(0, 120);

      lastErrorDetail = `HTTP ${res.status}${apiMsg ? ` (${apiMsg})` : ""}`;
    } catch (err) {
      lastErrorDetail =
        err instanceof Error && err.name === "AbortError"
          ? "หมดเวลาเชื่อมต่อ MOPH IDP (Timeout 20 วินาที)"
          : err instanceof Error
            ? err.message
            : "Network Error";
    } finally {
      clearTimeout(timeout);
    }
  }

  // 3. อัปเดตผลตอบกลับจาก MOPH IDP ลง tbl_account
  let updatedCount = 0;

  if (responseOk && parsedResponse) {
    const resultList = extractResultList(parsedResponse);

    for (const item of resultList) {
      const statusFlag = String(
        item.provider_status ??
          item.ekyc_status ??
          item.registered ??
          item.status ??
          "1",
      )
        .trim()
        .toLowerCase();

      if (
        statusFlag === "0" ||
        statusFlag === "false" ||
        statusFlag === "n" ||
        statusFlag === "unregistered"
      ) {
        continue;
      }

      const rawCid = String(
        item.cid ?? item.ac_cid ?? item.id_card ?? "",
      ).replace(/\D/g, "");
      const hashCid = String(item.hash_cid ?? item.cid_hash ?? "")
        .trim()
        .toLowerCase();

      const acId =
        (rawCid && cidRawMap.get(rawCid)) ||
        (hashCid && cidHashMap.get(hashCid)) ||
        undefined;

      if (acId) {
        const providerIdVal = String(
          item.provider_id ?? item.account_id ?? item.moph_id ?? "VERIFIED",
        ).trim();

        await db.execute(sql`
          UPDATE \`tbl_account\`
          SET ${providerColIdent} = ${providerIdVal || "VERIFIED"}
          WHERE \`ac_id\` = ${acId}
        `);
        updatedCount += 1;
      }
    }
  }

  // 4. นับจำนวนผู้ลงทะเบียนในฐานข้อมูลปัจจุบัน
  const [countRaw] = await db.execute(sql`
    SELECT COUNT(*) AS cnt
    FROM \`tbl_account\`
    WHERE ${providerColIdent} IS NOT NULL AND TRIM(${providerColIdent}) <> ''
  `);
  const countRow = Array.isArray(countRaw)
    ? (countRaw[0] as { cnt?: number } | undefined)
    : undefined;
  const totalRegisteredInDb = Number(countRow?.cnt ?? 0);

  if (!responseOk) {
    throw new Error(
      `ไม่สามารถซิงค์ข้อมูลกับ ${endpoint} ได้ [${lastErrorDetail}] — กรุณาตรวจสอบค่า MOPH_IDP_API_TOKEN ในไฟล์ .env`,
    );
  }

  return {
    hcode,
    totalChecked: validPersonnel.length,
    matchedCount: totalRegisteredInDb,
    updatedCount,
    syncedAt: new Date().toISOString(),
    message:
      updatedCount > 0
        ? `ซิงค์ข้อมูล MOPH IDP (${hcode}) สำเร็จ: อัปเดต ${updatedCount} รายการ (รวมลงทะเบียนแล้ว ${totalRegisteredInDb} คน)`
        : `ส่งข้อมูลบุคลากรไปยัง MOPH IDP (${hcode}) สำเร็จ (พบผู้ลงทะเบียนในระบบ ${totalRegisteredInDb} คน)`,
  };
}
