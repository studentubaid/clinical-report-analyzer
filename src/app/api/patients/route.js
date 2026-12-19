import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createPatient, getStorageMode, listPatients } from "@/lib/clinicalStore";

/**
 * GET /api/patients?q=searchTerm
 * Lists recent patients or filters by MRN / fullName.
 */
export async function GET(request) {
  const { errorResponse } = await requireRole(["nurse", "doctor", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim();
    const patients = await listPatients(query);

    return NextResponse.json({
      patients,
      storageMode: getStorageMode(),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/patients
 * Registers a new patient record (MongoDB Atlas or Local Demo Sandbox).
 */
export async function POST(request) {
  const { errorResponse } = await requireRole(["nurse", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const fullName = (body.fullName || "").trim();

    if (!fullName) {
      return NextResponse.json({ error: "Patient fullName is required." }, { status: 400 });
    }

    const patient = await createPatient({
      mrn: body.mrn,
      cnic: body.cnic,
      fullName,
      age: body.age,
      gender: body.gender,
      phone: body.phone,
    });

    return NextResponse.json(
      { patient, storageMode: getStorageMode() },
      { status: 201 }
    );
  } catch (error) {
    const status = error.statusCode || 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
