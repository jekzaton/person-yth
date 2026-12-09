// src/app/api/auth/provider/route.ts
import crypto from "crypto";
<<<<<<< HEAD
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

=======
import { NextResponse } from "next/server";
import { buildHealthIdAuthUrl } from "@/lib/provider-id";

const BASE_PATH = "/person-yth";
const STATE_COOKIE_NAME = "provider_oauth_state";

export async function GET() {
  try {
    const state = crypto.randomBytes(24).toString("hex");
    const authUrl = buildHealthIdAuthUrl(state);

    // สั่ง Redirect ไปยัง Health ID โดยตรง
    const response = NextResponse.redirect(authUrl);
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: state,
      httpOnly: true,
<<<<<<< HEAD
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
=======
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: BASE_PATH,
      maxAge: 60 * 10, // 10 นาที
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    });

    return response;
  } catch (error) {
    console.error("[PROVIDER AUTH INIT ERROR]", error);
<<<<<<< HEAD
    const loginUrl = new URL(`${BASE_PATH}/`, origin);
=======
    const fallbackBase =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const loginUrl = new URL(`${BASE_PATH}/`, fallbackBase);
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    loginUrl.searchParams.set("auth_error", "PROVIDER_AUTH_FAILED");
    return NextResponse.redirect(loginUrl);
  }
}
