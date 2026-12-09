// src/app/api/auth/provider/route.ts
import crypto from "crypto";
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
    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: state,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: BASE_PATH,
      maxAge: 60 * 10, // 10 นาที
    });

    return response;
  } catch (error) {
    console.error("[PROVIDER AUTH INIT ERROR]", error);
    const fallbackBase =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const loginUrl = new URL(`${BASE_PATH}/`, fallbackBase);
    loginUrl.searchParams.set("auth_error", "PROVIDER_AUTH_FAILED");
    return NextResponse.redirect(loginUrl);
  }
}
