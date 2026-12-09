import createMiddleware from "next-intl/middleware";
import { jwtVerify } from "jose";
import { type NextRequest, NextResponse } from "next/server";
<<<<<<< HEAD
import { routing } from "./i18n/routing";

=======

import { routing } from "./i18n/routing";

// ======================================================
// CONFIG
// ======================================================
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
const intlMiddleware = createMiddleware(routing);

const BASE_PATH = "/person-yth";
const COOKIE_NAME = "person_yth_token";
const LOGIN_PATH = "/";
const DEFAULT_AUTH_PATH = "/profile";
<<<<<<< HEAD
=======

>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
const JWT_ISSUER = "person-yth";
const JWT_AUDIENCE = "person-yth-users";
const LOCALES: readonly string[] = routing.locales;

<<<<<<< HEAD
function stripBasePath(pathname: string): string {
  if (pathname === BASE_PATH) return "/";
=======
// ======================================================
// PATH HELPERS
// ======================================================
function stripBasePath(pathname: string): string {
  if (pathname === BASE_PATH) {
    return "/";
  }
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  if (pathname.startsWith(`${BASE_PATH}/`)) {
    return pathname.slice(BASE_PATH.length) || "/";
  }
  return pathname || "/";
}

function normalizePathname(pathname: string): {
  pathname: string;
  locale: string | null;
} {
  const path = stripBasePath(pathname);
  const segments = path.split("/").filter(Boolean);
  const firstSegment = segments[0];
<<<<<<< HEAD
=======

>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  const locale =
    firstSegment && LOCALES.includes(firstSegment) ? firstSegment : null;
  const remainingSegments = locale ? segments.slice(1) : segments;
  const normalizedPath =
    remainingSegments.length > 0 ? `/${remainingSegments.join("/")}` : "/";

<<<<<<< HEAD
  return { pathname: normalizedPath, locale };
=======
  return {
    pathname: normalizedPath,
    locale,
  };
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
}

function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

<<<<<<< HEAD
function resolveRequestOrigin(request: NextRequest): string {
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

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }

  return new URL(request.url).origin;
}

function shouldUseSecureCookie(request: NextRequest): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return resolveRequestOrigin(request).startsWith("https://");
}

async function verifyAuth(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;
=======
// ======================================================
// AUTHENTICATION
// ======================================================
async function verifyAuth(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return false;
  }
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("[AUTH PROXY] JWT_SECRET is missing");
    return false;
  }

  const encodedSecret = new TextEncoder().encode(secret);
  if (encodedSecret.length < 32) {
    console.error("[AUTH PROXY] JWT_SECRET must be at least 32 bytes");
    return false;
  }

  try {
    const { payload } = await jwtVerify(token, encodedSecret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    return (
      typeof payload.ac_id === "number" &&
      Number.isSafeInteger(payload.ac_id) &&
      payload.ac_id > 0 &&
      payload.sub === String(payload.ac_id) &&
      typeof payload.ac_cid === "string" &&
      /^\d{13}$/.test(payload.ac_cid) &&
      (payload.ac_role === "admin" ||
        payload.ac_role === "member" ||
        payload.ac_role === "user") &&
      typeof payload.level === "number" &&
      Number.isSafeInteger(payload.level) &&
      payload.level >= 0
    );
  } catch {
    return false;
  }
}

<<<<<<< HEAD
=======
// ======================================================
// REDIRECT
// ======================================================
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
function redirectTo(
  request: NextRequest,
  destination: string,
  locale: string | null,
): NextResponse {
  const localePrefix = locale ? `/${locale}` : "";
  const target =
    destination === "/"
      ? `${BASE_PATH}${localePrefix || "/"}`
      : `${BASE_PATH}${localePrefix}${destination}`;

<<<<<<< HEAD
  const origin = resolveRequestOrigin(request);
  const url = new URL(target, origin);
=======
  const url = new URL(target, request.url);
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  url.search = "";
  return NextResponse.redirect(url);
}

<<<<<<< HEAD
function clearAuthCookie(request: NextRequest, response: NextResponse): void {
=======
// ======================================================
// CLEAR AUTH COOKIE
// ======================================================
function clearAuthCookie(response: NextResponse): void {
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  response.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
<<<<<<< HEAD
    secure: shouldUseSecureCookie(request),
=======
    secure: process.env.NODE_ENV === "production",
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
    sameSite: "lax",
    path: BASE_PATH,
    maxAge: 0,
    expires: new Date(0),
  });
}

<<<<<<< HEAD
export default async function proxy(request: NextRequest) {
  const { pathname, locale } = normalizePathname(request.nextUrl.pathname);

=======
// ======================================================
// MAIN PROXY
// ======================================================
export default async function proxy(request: NextRequest) {
  const { pathname, locale } = normalizePathname(request.nextUrl.pathname);

  // 1. API ROUTES (ให้ API จัดการสิทธิ์เองด้วย requireAuth)
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  if (isApiPath(pathname)) {
    return NextResponse.next();
  }

<<<<<<< HEAD
  const authenticated = await verifyAuth(request);
  const isLoginPage = pathname === LOGIN_PATH || pathname === "/signin";

=======
  // 2. AUTHENTICATION CHECK
  const authenticated = await verifyAuth(request);
  const isLoginPage = pathname === LOGIN_PATH;

  // เข้าสู่ระบบแล้ว -> ห้ามอยู่หน้า Login ให้ไปหน้า /profile ทันที
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
  if (authenticated && isLoginPage) {
    return redirectTo(request, DEFAULT_AUTH_PATH, locale);
  }

<<<<<<< HEAD
  if (!authenticated && !isLoginPage) {
    const response = redirectTo(request, LOGIN_PATH, locale);
    clearAuthCookie(request, response);
    return response;
  }

  return intlMiddleware(request);
}

=======
  // ยังไม่เข้าสู่ระบบ -> ห้ามเข้าหน้าภายใน (รวมถึง /profile) ให้กลับหน้า Login
  if (!authenticated && !isLoginPage) {
    const response = redirectTo(request, LOGIN_PATH, locale);
    clearAuthCookie(response);
    return response;
  }

  // 3. NEXT-INTL MIDDLEWARE
  return intlMiddleware(request);
}

// ======================================================
// MATCHER
// ======================================================
>>>>>>> 0c5445081be5cc943a5e7ed7c77a6e0bc0295e15
export const config = {
  matcher: ["/", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
