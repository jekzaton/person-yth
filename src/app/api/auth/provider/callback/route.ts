// src/app/api/auth/provider/callback/route.ts
import { SignJWT } from "jose";
import { sql } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";

import { db } from "@/db";
import { tblAccount } from "@/db/schema";
import { detectProviderIdColumn } from "@/lib/moph-idp";
import {
  exchangeHealthIdToken,
  exchangeProviderIdToken,
  fetchProviderProfile,
  hashCidSha256,
  ProviderAuthError,
} from "@/lib/provider-id";

const BASE_PATH = "/person-yth";
const COOKIE_NAME = "person_yth_token";
const STATE_COOKIE_NAME = "provider_oauth_state";
const JWT_ISSUER = "person-yth";
const JWT_AUDIENCE = "person-yth-users";

function redirectWithError(
  request: NextRequest,
  errorCode: string,
): NextResponse {
  const url = new URL(`${BASE_PATH}/`, request.url);
  url.searchParams.set("auth_error", errorCode);
  const res = NextResponse.redirect(url);
  res.cookies.delete({ name: STATE_COOKIE_NAME, path: BASE_PATH });
  return res;
}

async function saveUserProviderId(
  accountId: number,
  providerId: string | null | undefined,
): Promise<void> {
  const valueToSave = providerId?.trim() || "VERIFIED";

  try {
    let providerCol = await detectProviderIdColumn();

    if (!providerCol) {
      await db.execute(sql`
        ALTER TABLE \`tbl_account\`
        ADD COLUMN \`provider_id\` VARCHAR(100) NULL DEFAULT NULL
      `);
      providerCol = "provider_id";
    }

    await db.execute(sql`
      UPDATE \`tbl_account\`
      SET ${sql.raw(`\`${providerCol}\``)} = ${valueToSave}
      WHERE \`ac_id\` = ${accountId}
    `);
  } catch (err) {
    // ไม่ให้การอัปเดตคอลัมน์ขัดขวางการเข้าสู่ระบบของผู้ใช้
    console.error("[SAVE PROVIDER_ID WARNING]", err);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const savedState = request.cookies.get(STATE_COOKIE_NAME)?.value;

  // 1. ตรวจสอบ code และ state ป้องกัน CSRF
  if (!code) {
    return redirectWithError(request, "MISSING_CODE");
  }

  if (!returnedState || !savedState || returnedState !== savedState) {
    return redirectWithError(request, "INVALID_STATE");
  }

  try {
    // 2. แลก Token ตามคู่มือ Health ID -> Provider ID -> Profile
    const healthToken = await exchangeHealthIdToken(code);
    const providerToken = await exchangeProviderIdToken(healthToken);
    const profile = await fetchProviderProfile(providerToken);

    if (!profile.hash_cid) {
      return redirectWithError(request, "MISSING_HASH_CID");
    }

    // 3. ค้นหาบุคลากรใน tblAccount โดยเทียบ SHA-256(ac_cid) === profile.hash_cid
    const targetHash = profile.hash_cid.trim().toLowerCase();
    const accounts = await db
      .select({
        ac_id: tblAccount.ac_id,
        ac_cid: tblAccount.ac_cid,
        ac_role: tblAccount.ac_role,
        level: tblAccount.level,
        ac_active: tblAccount.ac_active,
      })
      .from(tblAccount);

    const matchedUser = accounts.find(
      (acc) => acc.ac_cid && hashCidSha256(acc.ac_cid) === targetHash,
    );

    if (!matchedUser) {
      return redirectWithError(request, "ACCOUNT_NOT_FOUND");
    }

    if (matchedUser.ac_active !== 1) {
      return redirectWithError(request, "ACCOUNT_DISABLED");
    }

    // 4. บันทึกสถานะ Provider ID ลงฐานข้อมูลเพื่อแสดงไอคอนและนับจำนวนในหน้าจัดการบุคลากร
    await saveUserProviderId(matchedUser.ac_id, profile.provider_id);

    // 5. สร้าง JWT ให้ตรงตามเงื่อนไข verifyAuth() ใน src/proxy.ts
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET is missing or shorter than 32 characters");
    }

    const encodedSecret = new TextEncoder().encode(secret);
    const role =
      matchedUser.ac_role === "admin" || matchedUser.ac_role === "member"
        ? matchedUser.ac_role
        : "user";
    const level = typeof matchedUser.level === "number" ? matchedUser.level : 1;

    const jwt = await new SignJWT({
      ac_id: matchedUser.ac_id,
      ac_cid: matchedUser.ac_cid,
      ac_role: role,
      level,
      provider_id: profile.provider_id,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(matchedUser.ac_id))
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime("8h")
      .sign(encodedSecret);

    // 6. ตั้งค่า Cookie และ Redirect เข้าหน้า Profile
    const successUrl = new URL(`${BASE_PATH}/profile`, request.url);
    const response = NextResponse.redirect(successUrl);

    response.cookies.set({
      name: COOKIE_NAME,
      value: jwt,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: BASE_PATH,
      maxAge: 60 * 60 * 8, // 8 ชั่วโมง
    });

    response.cookies.delete({ name: STATE_COOKIE_NAME, path: BASE_PATH });

    return response;
  } catch (error) {
    console.error("[PROVIDER CALLBACK ERROR]", error);

    if (error instanceof ProviderAuthError) {
      return redirectWithError(request, error.code);
    }

    return redirectWithError(request, "PROVIDER_AUTH_FAILED");
  }
}
