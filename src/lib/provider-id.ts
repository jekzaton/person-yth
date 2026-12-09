// src/lib/provider-id.ts
import crypto from "crypto";
<<<<<<< HEAD
import type { NextRequest } from "next/server";

const BASE_PATH = "/person-yth";
const CALLBACK_PATH = `${BASE_PATH}/api/auth/provider/callback`;
=======
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15

export interface ProviderProfile {
  account_id: string;
  hash_cid: string;
  provider_id: string;
  title_th: string | null;
  special_title_th: string | null;
  name_th: string;
  firstname_th: string;
  lastname_th: string;
  email?: string;
  organization: Array<{
    hcode?: string;
    hcode9?: string;
    hname_th?: string;
    position?: string;
    position_type?: string;
    is_hr_admin?: boolean;
    is_director?: boolean;
  }>;
}

export class ProviderAuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "ProviderAuthError";
  }
}

<<<<<<< HEAD
/** ตรวจจับ Origin จริงของเว็บอัตโนมัติ (รองรับทั้ง https://yth.moph.go.th และ http://172.16.101.22:2025) */
export function resolveRequestOrigin(request?: NextRequest): string {
  if (request) {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const host = forwardedHost || request.headers.get("host")?.trim();

    if (host && !host.startsWith("0.0.0.0") && !host.startsWith("127.0.0.1")) {
      const forwardedProto = request.headers
        .get("x-forwarded-proto")
        ?.split(",")[0]
        ?.trim();
      const isIpHost = /^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(host);
      const proto =
        forwardedProto ||
        (isIpHost ? "http" : new URL(request.url).protocol.replace(":", ""));
      return `${proto}://${host}`;
    }
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }

  return "https://yth.moph.go.th";
}

/** ตรวจสอบว่า Request ปัจจุบันควรตั้งค่า Cookie Secure หรือไม่ */
export function shouldUseSecureCookie(request?: NextRequest): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return resolveRequestOrigin(request).startsWith("https://");
}

/** สร้าง Redirect URI อัตโนมัติตามโดเมนหรือ IP ที่ผู้ใช้งานเปิดอยู่ */
export function resolveProviderRedirectUri(request?: NextRequest): string {
  if (request) {
    return `${resolveRequestOrigin(request)}${CALLBACK_PATH}`;
  }
  return (
    process.env.HEALTH_ID_REDIRECT_URI ||
    `${resolveRequestOrigin()}${CALLBACK_PATH}`
  );
}

/** แปลงเลขบัตรประชาชน 13 หลักเป็น SHA-256 hex (ตัวพิมพ์เล็ก) เพื่อเทียบกับ hash_cid */
export function hashCidSha256(cid: string): string {
  return crypto
    .createHash("sha256")
    .update(cid.trim())
    .digest("hex")
    .toLowerCase();
}

/** 1. สร้าง URL สำหรับ Redirect ไปหน้า Login Health ID */
export function buildHealthIdAuthUrl(
  state: string,
  redirectUriOverride?: string,
): string {
  const baseUrl = process.env.HEALTH_ID_URL;
  const clientId = process.env.HEALTH_ID_CLIENT_ID;
  const redirectUri = redirectUriOverride || resolveProviderRedirectUri();

  if (!baseUrl || !clientId || !redirectUri) {
    throw new ProviderAuthError(
      "CONFIG_MISSING",
      "ยังไม่ได้ตั้งค่า Health ID ในระบบ",
      500,
    );
=======
/** แปลงเลขบัตรประชาชน 13 หลักเป็น SHA-256 hex (ตัวพิมพ์เล็ก) เพื่อเทียบกับ hash_cid[span_4](start_span)[span_4](end_span) */
export function hashCidSha256(cid: string): string {
  return crypto.createHash("sha256").update(cid.trim()).digest("hex").toLowerCase();
}

/** 1. สร้าง URL สำหรับ Redirect ไปหน้า Login Health ID[span_5](start_span)[span_5](end_span) */
export function buildHealthIdAuthUrl(state: string): string {
  const baseUrl = process.env.HEALTH_ID_URL;
  const clientId = process.env.HEALTH_ID_CLIENT_ID;
  const redirectUri = process.env.HEALTH_ID_REDIRECT_URI;

  if (!baseUrl || !clientId || !redirectUri) {
    throw new ProviderAuthError("CONFIG_MISSING", "ยังไม่ได้ตั้งค่า Health ID ในระบบ", 500);
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  }

  const url = new URL(`${baseUrl}/oauth/redirect`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);

  return url.toString();
}

<<<<<<< HEAD
/** 2. นำ code ไปแลก Health ID Access Token (x-www-form-urlencoded) */
export async function exchangeHealthIdToken(
  code: string,
  redirectUriOverride?: string,
): Promise<string> {
  const baseUrl = process.env.HEALTH_ID_URL!;
  const redirectUri = redirectUriOverride || resolveProviderRedirectUri();

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
=======
/** 2. นำ code ไปแลก Health ID Access Token (x-www-form-urlencoded)[span_6](start_span)[span_6](end_span) */
export async function exchangeHealthIdToken(code: string): Promise<string> {
  const baseUrl = process.env.HEALTH_ID_URL!;
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: process.env.HEALTH_ID_REDIRECT_URI!,
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    client_id: process.env.HEALTH_ID_CLIENT_ID!,
    client_secret: process.env.HEALTH_ID_CLIENT_SECRET!,
  });

  const res = await fetch(`${baseUrl}/api/v1/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  const accessToken = json?.data?.access_token;

  if (!res.ok || !accessToken) {
    throw new ProviderAuthError(
      "HEALTH_TOKEN_FAILED",
      json?.message || "ไม่สามารถยืนยันตัวตนกับ Health ID ได้",
      res.status,
    );
  }

  return accessToken;
}

<<<<<<< HEAD
/** 3. นำ Health ID Token ไปขอ Provider ID Access Token */
export async function exchangeProviderIdToken(
  healthAccessToken: string,
): Promise<string> {
=======
/** 3. นำ Health ID Token ไปขอ Provider ID Access Token[span_7](start_span)[span_7](end_span) */
export async function exchangeProviderIdToken(healthAccessToken: string): Promise<string> {
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  const providerUrl = process.env.PROVIDER_ID_URL!;
  const res = await fetch(`${providerUrl}/api/v1/services/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.PROVIDER_ID_CLIENT_ID!,
      secret_key: process.env.PROVIDER_ID_CLIENT_SECRET!,
      token_by: "Health ID",
      token: healthAccessToken,
    }),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  const providerToken = json?.data?.access_token;

  if (!res.ok || !providerToken) {
<<<<<<< HEAD
=======
    // 400 = "This user has not provider id[span_8](start_span)"[span_8](end_span)
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    const isNotProvider = res.status === 400;
    throw new ProviderAuthError(
      isNotProvider ? "NO_PROVIDER_ID" : "PROVIDER_TOKEN_FAILED",
      isNotProvider
        ? "บัญชี Health ID ของท่านยังไม่ได้ลงทะเบียน Provider ID"
<<<<<<< HEAD
        : json?.message_th ||
            json?.message ||
            "ไม่สามารถขอ Token จาก Provider ID ได้",
=======
        : json?.message_th || json?.message || "ไม่สามารถขอ Token จาก Provider ID ได้",
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
      res.status,
    );
  }

  return providerToken;
}

<<<<<<< HEAD
/** 4. ดึงข้อมูลส่วนตัวและสังกัดจาก Provider ID */
export async function fetchProviderProfile(
  providerAccessToken: string,
): Promise<ProviderProfile> {
=======
/** 4. ดึงข้อมูลส่วนตัวและสังกัดจาก Provider ID[span_9](start_span)[span_9](end_span) */
export async function fetchProviderProfile(providerAccessToken: string): Promise<ProviderProfile> {
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  const providerUrl = process.env.PROVIDER_ID_URL!;
  const url = new URL(`${providerUrl}/api/v1/services/profile`);
  url.searchParams.set("moph_idp_permission", "1");
  url.searchParams.set("position_type", "1");

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${providerAccessToken}`,
      "client-id": process.env.PROVIDER_ID_CLIENT_ID!,
      "secret-key": process.env.PROVIDER_ID_CLIENT_SECRET!,
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);

  if (!res.ok || !json?.data) {
    throw new ProviderAuthError(
      "PROVIDER_PROFILE_FAILED",
      json?.message || "ไม่สามารถดึงข้อมูลบุคลากรจาก Provider ID ได้",
      res.status,
    );
  }

  return json.data as ProviderProfile;
}
