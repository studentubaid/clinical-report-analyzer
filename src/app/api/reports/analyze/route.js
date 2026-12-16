import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  createClinicalSummary,
  createReport,
  findPatientById,
  getStorageMode,
  listReportsByPatient,
} from "@/lib/clinicalStore";
import { analyzeClinicalDocument } from "@/lib/aiAnalyzer";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_PREFIXES = ["image/"];
const ALLOWED_EXACT_MIMES = ["application/pdf"];

function detectMimeType(file) {
  const rawType = (file.type || "").trim().toLowerCase();
  if (rawType && rawType !== "application/octet-stream") {
    return rawType;
  }

  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".webp")) return "image/webp";
  return "";
}

export async function POST(request) {
  const { user, errorResponse } = await requireRole(["nurse", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();

    const patientId = String(formData.get("patientId") || "").trim();
    const reportType = String(formData.get("reportType") || "lab_report").trim();
    const file = formData.get("file");

    if (!patientId) {
      return NextResponse.json({ error: "Please select a patient first." }, { status: 400 });
    }

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Please attach a medical report or prescription image/PDF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10 MB limit. Please upload a smaller image or PDF." },
        { status: 400 }
      );
    }

    const mimeType = detectMimeType(file);
    const isAllowed =
      ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix)) ||
      ALLOWED_EXACT_MIMES.includes(mimeType);

    if (!isAllowed) {
      return NextResponse.json(
        {
          error: `Unsupported file type (${mimeType || "unknown"}). Upload PNG, JPG, WebP, or PDF.`,
        },
        { status: 400 }
      );
    }

    const patient = await findPatientById(patientId);
    if (!patient) {
      return NextResponse.json({ error: "Selected patient not found." }, { status: 404 });
    }

    const previousReports = await listReportsByPatient(patient._id);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const analysis = await analyzeClinicalDocument({
      buffer,
      mimeType,
      fileName: file.name || "uploaded_report",
      reportType,
      patient,
      previousReports,
    });

    const savedReport = await createReport({
      patientId: patient._id,
      uploadedBy: `${user.fullName} (${user.username})`,
      reportDate: new Date().toISOString(),
      ...analysis.reportPayload,
    });

    const savedSummary = await createClinicalSummary({
      patientId: patient._id,
      sourceReportIds: [savedReport._id],
      ...analysis.summaryPayload,
    });

    return NextResponse.json(
      {
        report: savedReport,
        summary: savedSummary,
        aiMode: analysis.aiMode,
        storageMode: getStorageMode(),
      },
      { status: 201 }
    );
  } catch (error) {
    const status = error.statusCode || 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
