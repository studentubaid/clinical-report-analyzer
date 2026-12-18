import { NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/nurse", "/doctor", "/admin"];

const COOKIE_NAMES = [
  "clinical_session_nurse",
  "clinical_session_doctor",
  "clinical_session_admin",
  "clinical_session",
];

/**
 * Next.js 16 Proxy: optimistic check for any active session cookie before
 * Server Components verify exact role permissions.
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasAnySession = COOKIE_NAMES.some((name) => Boolean(request.cookies.get(name)?.value));
  if (!hasAnySession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/nurse/:path*", "/doctor/:path*", "/admin/:path*"],
};
