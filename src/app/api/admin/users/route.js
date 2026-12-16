import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  createStaffUser,
  getClinicStats,
  getStorageMode,
  listStaffUsers,
} from "@/lib/clinicalStore";

export async function GET() {
  const { errorResponse } = await requireRole(["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const [users, stats] = await Promise.all([listStaffUsers(), getClinicStats()]);
    return NextResponse.json({
      users,
      stats,
      storageMode: getStorageMode(),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { errorResponse } = await requireRole(["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const user = await createStaffUser({
      username: body.username,
      fullName: body.fullName,
      role: body.role,
      department: body.department,
      password: body.password,
    });

    return NextResponse.json(
      { user, storageMode: getStorageMode() },
      { status: 201 }
    );
  } catch (error) {
    const status = error.statusCode || 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
