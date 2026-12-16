import { GoogleGenAI } from "@google/genai";
import { computeMarkerTrends } from "@/lib/trendEngine";

function hasValidGeminiKey() {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function getActiveAiMode() {
  const mode = (process.env.AI_MODE || "auto").trim().toLowerCase();
  if (mode === "demo") {
    return "demo";
  }
  if (mode === "gemini") {
    return "gemini";
  }
  return hasValidGeminiKey() ? "gemini" : "demo";
}

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

function runDemoExtraction({ reportType, fileName, patient }) {
  const lower = (fileName || "").toLowerCase();

  if (reportType === "prescription" || lower.includes("rx") || lower.includes("presc")) {
    return {
      extractedMarkers: [
        {
          name: "Systolic Blood Pressure (Recorded)",
          value: 148,
          unit: "mmHg",
          referenceRange: "< 120",
          status: "high",
        },
      ],
      prescribedMedications: [
        { name: "Metformin", dosage: "500 mg", frequency: "Twice daily", duration: "30 days" },
        { name: "Amlodipine", dosage: "5 mg", frequency: "Once daily", duration: "30 days" },
        { name: "Ferrous Sulfate", dosage: "325 mg", frequency: "Once daily", duration: "60 days" },
      ],
      possibleConditions: [
        {
          condition: "Type 2 Diabetes Mellitus (management review)",
          confidence: "moderate",
          reasoning: "Prescription includes Metformin alongside elevated glycemic history.",
        },
        {
          condition: "Stage 2 Hypertension",
          confidence: "moderate",
          reasoning: "Amlodipine prescribed with recorded systolic BP 148 mmHg.",
        },
      ],
      recommendedFocusAreas: [
        "Verify current blood pressure readings & medication adherence.",
        "Check renal function (eGFR/Creatinine) alongside Metformin dosing.",
        "Confirm whether iron supplementation addresses dropping hemoglobin.",
      ],
      urgencyLevel: "attention",
      triageSummary: `Prescription uploaded for ${patient?.fullName || "patient"} (${fileName}). Lists Metformin, Amlodipine, and Ferrous Sulfate with recorded systolic BP 148 mmHg.`,
      rawAiNotes: "Analyzed in Demo AI Mode (simulated OCR & medication extraction).",
    };
  }

  if (reportType === "imaging_summary") {
    return {
      extractedMarkers: [
        {
          name: "Cardiothoracic Ratio",
          value: 0.54,
          unit: "ratio",
          referenceRange: "< 0.50",
          status: "high",
        },
      ],
      prescribedMedications: [],
      possibleConditions: [
        {
          condition: "Mild Cardiomegaly / Volume Overload",
          confidence: "low",
          reasoning: "Borderline enlarged cardiothoracic ratio noted in imaging summary.",
        },
      ],
      recommendedFocusAreas: [
        "Correlate imaging findings with physical exam (edema, lung auscultation).",
        "Consider echocardiogram or BNP if symptomatic.",
      ],
      urgencyLevel: "attention",
      triageSummary: `Imaging summary analyzed for ${patient?.fullName || "patient"} (${fileName}). Borderline cardiothoracic ratio (0.54) flagged for clinical correlation.`,
      rawAiNotes: "Analyzed in Demo AI Mode (simulated imaging report parsing).",
    };
  }

  return {
    extractedMarkers: [
      {
        name: "Hemoglobin",
        value: 10.4,
        unit: "g/dL",
        referenceRange: "12.0 - 15.5",
        status: "low",
      },
      {
        name: "HbA1c",
        value: 7.4,
        unit: "%",
        referenceRange: "< 5.7",
        status: "high",
      },
      {
        name: "Creatinine",
        value: 1.0,
        unit: "mg/dL",
        referenceRange: "0.6 - 1.1",
        status: "normal",
      },
      {
        name: "WBC Count",
        value: 12.8,
        unit: "x10^3/uL",
        referenceRange: "4.0 - 11.0",
        status: "high",
      },
    ],
    prescribedMedications: [],
    possibleConditions: [
      {
        condition: "Progressing Anemia (evaluate iron-deficiency vs. chronic disease)",
        confidence: "moderate",
        reasoning: "Hemoglobin is low (10.4 g/dL) and trending downward compared with prior visit.",
      },
      {
        condition: "Uncontrolled Diabetes Mellitus / Progression from Prediabetes",
        confidence: "high",
        reasoning: "HbA1c rose to 7.4%, crossing the 6.5% diagnostic threshold.",
      },
      {
        condition: "Possible Acute Infection or Inflammatory Response",
        confidence: "low",
        reasoning: "Mild leukocytosis (WBC 12.8 x10^3/uL) warrants symptom correlation.",
      },
    ],
    recommendedFocusAreas: [
      "Order iron studies (serum ferritin, TIBC) and reticulocyte count for Hemoglobin drop.",
      "Review glycemic control, diet, and initiate/adjust diabetes therapy (HbA1c 7.4%).",
      "Screen for fever or localized infection given mild WBC elevation.",
    ],
    urgencyLevel: "attention",
    triageSummary: `Lab report for ${patient?.fullName || "patient"} shows Hemoglobin low at 10.4 g/dL, HbA1c elevated at 7.4%, and WBC mildly high at 12.8 x10^3/uL.`,
    rawAiNotes: "Analyzed in Demo AI Mode (set AI_MODE=gemini and GEMINI_API_KEY in .env.local for live Vision AI).",
  };
}

async function runGeminiExtraction({ buffer, mimeType, reportType, patient, previousReports }) {
  if (!hasValidGeminiKey()) {
    const err = new Error(
      "AI_MODE is set to gemini, but GEMINI_API_KEY is missing or still a placeholder."
    );
    err.statusCode = 500;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });

  const historyDigest = previousReports.slice(0, 5).map((r) => ({
    reportDate: r.reportDate,
    reportType: r.reportType,
    markers: r.extractedMarkers,
    medications: r.prescribedMedications,
  }));

  const prompt = `You are a clinical decision support assistant helping a physician quickly review a patient's newly uploaded ${reportType}.
Extract ONLY the actual values, lab tests, findings, and medications visible in the attached document. Do NOT invent values that are not present in the document.
Never present a definitive diagnosis; frame conditions as possible considerations for a licensed physician.

Patient context:
- Name: ${patient?.fullName || "Unknown"}
- Age: ${patient?.age ?? "Unknown"}
- Gender: ${patient?.gender || "unspecified"}

Previous report history (JSON):
${JSON.stringify(historyDigest)}

Analyze the attached medical document (${mimeType}) and return ONLY valid JSON matching this exact structure:
{
  "extractedMarkers": [
    { "name": "string", "value": "number or string", "unit": "string", "referenceRange": "string", "status": "normal|low|high|critical" }
  ],
  "prescribedMedications": [
    { "name": "string", "dosage": "string", "frequency": "string", "duration": "string" }
  ],
  "urgencyLevel": "routine|attention|urgent",
  "triageSummary": "2-3 concise sentences summarizing actual findings from this document and any changes vs previous reports.",
  "possibleConditions": [
    { "condition": "string", "confidence": "low|moderate|high", "reasoning": "string" }
  ],
  "recommendedFocusAreas": ["string"],
  "rawAiNotes": "Brief notes on document date, lab name, legibility, or additional observations"
}`;

  const configuredModel = (process.env.GEMINI_MODEL || "").trim();
  const candidateModels = configuredModel
    ? [configuredModel]
    : ["gemini-3.5-flash", "gemini-3.5-flash-lite"];

  let lastError = null;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: buffer.toString("base64"),
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsed = parseJsonResponse(response.text);
      parsed.rawAiNotes = parsed.rawAiNotes
        ? `${parsed.rawAiNotes} (Model: ${model})`
        : `Analyzed with ${model}`;
      return parsed;
    } catch (error) {
      lastError = error;
      // Only try next fallback model if the current model ID was not found / unsupported
      const msg = String(error?.message || "");
      if (error?.status === 404 || msg.includes("NOT_FOUND") || msg.includes("no longer available")) {
        continue;
      }
      break;
    }
  }

  const err = new Error(`Gemini AI analysis failed: ${lastError?.message || "Unknown error"}`);
  err.statusCode = 502;
  throw err;
}

export async function analyzeClinicalDocument({
  buffer,
  mimeType,
  fileName,
  reportType,
  patient,
  previousReports,
}) {
  const aiMode = getActiveAiMode();

  const parsed =
    aiMode === "gemini"
      ? await runGeminiExtraction({
          buffer,
          mimeType,
          reportType,
          patient,
          previousReports,
        })
      : runDemoExtraction({ reportType, fileName, patient });

  const extractedMarkers = Array.isArray(parsed.extractedMarkers) ? parsed.extractedMarkers : [];
  const prescribedMedications = Array.isArray(parsed.prescribedMedications)
    ? parsed.prescribedMedications
    : [];

  const markerTrends = computeMarkerTrends(previousReports, extractedMarkers);

  const concerningMarkers = extractedMarkers
    .filter((m) => m.status && m.status !== "normal")
    .map((m) => `${m.name}: ${m.value}${m.unit ? ` ${m.unit}` : ""} (${m.status.toUpperCase()})`);

  const hasCritical = extractedMarkers.some((m) => m.status === "critical");
  const validUrgency = ["routine", "attention", "urgent"].includes(parsed.urgencyLevel)
    ? parsed.urgencyLevel
    : null;
  const urgencyLevel =
    validUrgency || (hasCritical ? "urgent" : concerningMarkers.length > 0 ? "attention" : "routine");

  return {
    aiMode,
    reportPayload: {
      reportType,
      originalFileName: fileName,
      extractedMarkers,
      prescribedMedications,
      rawAiNotes: parsed.rawAiNotes || "",
    },
    summaryPayload: {
      urgencyLevel,
      triageSummary: parsed.triageSummary || "Report analyzed.",
      concerningMarkers,
      markerTrends,
      possibleConditions: Array.isArray(parsed.possibleConditions) ? parsed.possibleConditions : [],
      recommendedFocusAreas: Array.isArray(parsed.recommendedFocusAreas)
        ? parsed.recommendedFocusAreas
        : [],
    },
  };
}
