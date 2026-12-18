import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { findStaffUserById, updateStaffUser } from "@/lib/clinicalStore";
import { verifyPassword } from "@/lib/password";

export async function POST(request) {
  const { user, errorResponse } = await requireRole(["nurse", "doctor", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const dbUser = await findStaffUserById(user._id);
    if (!dbUser || !verifyPassword(currentPassword, dbUser.passwordHash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    await updateStaffUser(user._id, { password: newPassword });
    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
