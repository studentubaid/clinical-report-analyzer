import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getStorageMode, listClinicalSummaries } from "@/lib/clinicalStore";

export async function GET(request) {
  const { errorResponse } = await requireRole(["doctor", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "all").trim();
    const q = (searchParams.get("q") || searchParams.get("mrn") || "").trim();

    const summaries = await listClinicalSummaries({ status, query: q });
    return NextResponse.json({
      summaries,
      storageMode: getStorageMode(),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
