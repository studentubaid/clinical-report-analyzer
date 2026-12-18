import { NextResponse } from "next/server";
import { getRoleCookieName, getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(request) {
  const user = await getSessionUser();
  const body = await request.json().catch(() => ({}));
  const roleToClear = body.role || user?.role;

  const response = NextResponse.json({ ok: true });
  if (roleToClear) {
    response.cookies.set({
      name: getRoleCookieName(roleToClear),
      value: "",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
