import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updateClinicalSummaryReview } from "@/lib/clinicalStore";

export async function PATCH(request, context) {
  const { errorResponse } = await requireRole(["doctor", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();

    const doctorStatus = body.doctorStatus;
    if (doctorStatus && !["pending_review", "reviewed"].includes(doctorStatus)) {
      return NextResponse.json({ error: "Invalid doctorStatus value." }, { status: 400 });
    }

    const updated = await updateClinicalSummaryReview(id, {
      doctorStatus,
      doctorNotes: body.doctorNotes,
    });

    if (!updated) {
      return NextResponse.json({ error: "Clinical summary not found." }, { status: 404 });
    }

    return NextResponse.json({ summary: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
