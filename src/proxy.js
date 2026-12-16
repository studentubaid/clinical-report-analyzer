import { NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/nurse", "/doctor", "/admin"];

/**
 * Next.js 16 Proxy: performs an optimistic cookie check and redirects
 * unauthenticated visitors to /login. Full signature + DB role verification
 * happens inside each Server Component page and API Route Handler.
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("clinical_session")?.value;
  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/nurse/:path*", "/doctor/:path*", "/admin/:path*"],
};
