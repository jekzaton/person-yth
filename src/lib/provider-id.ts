// src/lib/provider-id.ts
import crypto from "crypto";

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
  }

  const url = new URL(`${baseUrl}/oauth/redirect`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);

  return url.toString();
}

/** 2. นำ code ไปแลก Health ID Access Token (x-www-form-urlencoded)[span_6](start_span)[span_6](end_span) */
export async function exchangeHealthIdToken(code: string): Promise<string> {
  const baseUrl = process.env.HEALTH_ID_URL!;
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: process.env.HEALTH_ID_REDIRECT_URI!,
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

/** 3. นำ Health ID Token ไปขอ Provider ID Access Token[span_7](start_span)[span_7](end_span) */
export async function exchangeProviderIdToken(healthAccessToken: string): Promise<string> {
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
    // 400 = "This user has not provider id[span_8](start_span)"[span_8](end_span)
    const isNotProvider = res.status === 400;
    throw new ProviderAuthError(
      isNotProvider ? "NO_PROVIDER_ID" : "PROVIDER_TOKEN_FAILED",
      isNotProvider
        ? "บัญชี Health ID ของท่านยังไม่ได้ลงทะเบียน Provider ID"
        : json?.message_th || json?.message || "ไม่สามารถขอ Token จาก Provider ID ได้",
      res.status,
    );
  }

  return providerToken;
}

/** 4. ดึงข้อมูลส่วนตัวและสังกัดจาก Provider ID[span_9](start_span)[span_9](end_span) */
export async function fetchProviderProfile(providerAccessToken: string): Promise<ProviderProfile> {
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
