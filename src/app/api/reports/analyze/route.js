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

const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file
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

    const uploadedEntries = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((entry) => entry && typeof entry !== "string" && entry.size > 0);

    if (!patientId) {
      return NextResponse.json({ error: "Please select a patient first." }, { status: 400 });
    }

    if (uploadedEntries.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one medical report or prescription image/PDF." },
        { status: 400 }
      );
    }

    if (uploadedEntries.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Please upload at most ${MAX_FILES} files per analysis.` },
        { status: 400 }
      );
    }

    const attachments = [];
    for (const file of uploadedEntries) {
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `"${file.name}" exceeds the 10 MB per-file limit.` },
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
            error: `Unsupported file type for "${file.name}" (${mimeType || "unknown"}). Upload PNG, JPG, WebP, or PDF.`,
          },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      attachments.push({
        buffer: Buffer.from(arrayBuffer),
        mimeType,
        fileName: file.name || "uploaded_report",
      });
    }

    const patient = await findPatientById(patientId);
    if (!patient) {
      return NextResponse.json({ error: "Selected patient not found." }, { status: 404 });
    }

    const previousReports = await listReportsByPatient(patient._id);

    const analysis = await analyzeClinicalDocument({
      attachments,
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
        fileCount: attachments.length,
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
