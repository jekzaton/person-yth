// src/app/api/auth/provider/route.ts
import crypto from "crypto";
import { type NextRequest, NextResponse } from "next/server";
import {
  buildHealthIdAuthUrl,
  resolveProviderRedirectUri,
  resolveRequestOrigin,
  shouldUseSecureCookie,
} from "@/lib/provider-id";

const BASE_PATH = "/person-yth";
const STATE_COOKIE_NAME = "provider_oauth_state";
const REDIRECT_COOKIE_NAME = "provider_oauth_redirect";

export async function GET(request: NextRequest) {
  const origin = resolveRequestOrigin(request);
  const secureCookie = shouldUseSecureCookie(request);

  try {
    const state = crypto.randomBytes(24).toString("hex");
    const redirectUri = resolveProviderRedirectUri(request);
    const authUrl = buildHealthIdAuthUrl(state, redirectUri);

    const response = NextResponse.redirect(authUrl);

    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: state,
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: BASE_PATH,
      maxAge: 60 * 10,
    });

    response.cookies.set({
      name: REDIRECT_COOKIE_NAME,
      value: redirectUri,
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: BASE_PATH,
      maxAge: 60 * 10,
    });

    return response;
  } catch (error) {
    console.error("[PROVIDER AUTH INIT ERROR]", error);
    const loginUrl = new URL(`${BASE_PATH}/`, origin);
    loginUrl.searchParams.set("auth_error", "PROVIDER_AUTH_FAILED");
    return NextResponse.redirect(loginUrl);
  }
}
