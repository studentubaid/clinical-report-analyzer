import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updateStaffUser } from "@/lib/clinicalStore";

export async function PATCH(request, context) {
  const { user: currentAdmin, errorResponse } = await requireRole(["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();

    if (id === currentAdmin._id && body.isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active admin account." },
        { status: 400 }
      );
    }

    if (id === currentAdmin._id && body.role && body.role !== "admin") {
      return NextResponse.json(
        { error: "You cannot remove your own admin role." },
        { status: 400 }
      );
    }

    if (body.password && String(body.password).length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const updated = await updateStaffUser(id, {
      role: body.role,
      department: body.department,
      isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
      password: body.password,
    });

    if (!updated) {
      return NextResponse.json({ error: "Staff user not found." }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
