import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const roleHint = searchParams.get("role");
  const user = await getSessionUser(roleHint ? [roleHint] : []);

  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user });
}
