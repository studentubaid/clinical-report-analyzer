import { NextResponse } from "next/server";
import { findStaffUserByUsername } from "@/lib/clinicalStore";
import { verifyPassword } from "@/lib/password";
import {
  getRoleCookieName,
  sanitizeUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const user = await findStaffUserByUsername(username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This staff account is deactivated. Contact your clinic administrator." },
        { status: 403 }
      );
    }

    const token = signSessionToken(user);
    const safeUser = sanitizeUser(user);

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.nextUrl.protocol === "https:";

    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    };

    const response = NextResponse.json({ user: safeUser, token });
    // Store both a role-scoped cookie (allows Nurse, Doctor, and Admin tabs simultaneously)
    // and the generic cookie, while the client stores `token` in sessionStorage per tab.
    response.cookies.set({
      name: getRoleCookieName(user.role),
      value: token,
      ...cookieOptions,
    });
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      ...cookieOptions,
    });

    return response;
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
