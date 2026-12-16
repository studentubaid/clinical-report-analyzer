import { NextResponse } from "next/server";
import { createStaffUser } from "@/lib/clinicalStore";
import { SESSION_COOKIE_NAME, sanitizeUser, signSessionToken } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const role = String(body.role || "nurse").trim().toLowerCase();
    const department = String(body.department || "").trim();
    const password = String(body.password || "");

    if (!fullName || !username || !password) {
      return NextResponse.json(
        { error: "Full name, username, and password are required." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3–30 characters using only letters, numbers, dots, underscores, or hyphens.",
        },
        { status: 400 }
      );
    }

    if (!["nurse", "doctor"].includes(role)) {
      return NextResponse.json(
        { error: "Self-registration is available for Nurse or Doctor accounts only." },
        { status: 400 }
      );
    }

    const user = await createStaffUser({
      username,
      fullName,
      role,
      department,
      password,
    });

    const token = signSessionToken(user);
    const safeUser = sanitizeUser(user);

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.nextUrl.protocol === "https:";

    const response = NextResponse.json({ user: safeUser }, { status: 201 });
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    const status = error.statusCode || 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
