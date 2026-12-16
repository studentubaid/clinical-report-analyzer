import { GoogleGenAI } from "@google/genai";
import { computeMarkerTrends } from "@/lib/trendEngine";

export function getActiveAiMode() {
  const mode = (process.env.AI_MODE || "demo").toLowerCase();
  const hasKey =
    Boolean(process.env.GEMINI_API_KEY) &&
    process.env.GEMINI_API_KEY !== "your_gemini_api_key_here";

  if (mode === "gemini" && hasKey) {
    return "gemini";
  }
  return "demo";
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

  // Default: lab_report — intentionally shows worsening Hemoglobin + rising HbA1c + elevated WBC
  // so longitudinal comparison against the baseline report clearly demonstrates trend highlighting!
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
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const historyDigest = previousReports.slice(0, 5).map((r) => ({
    reportDate: r.reportDate,
    reportType: r.reportType,
    markers: r.extractedMarkers,
    medications: r.prescribedMedications,
  }));

  const prompt = `You are a clinical decision support assistant helping a physician quickly review a patient's newly uploaded ${reportType}.
Never present a definitive diagnosis; frame conditions as possible considerations for a licensed physician.

Patient context:
- Name: ${patient?.fullName || "Unknown"}
- Age: ${patient?.age ?? "Unknown"}
- Gender: ${patient?.gender || "unspecified"}

Previous report history (JSON):
${JSON.stringify(historyDigest)}

Analyze the attached medical document image/PDF and return ONLY valid JSON matching this exact structure:
{
  "extractedMarkers": [
    { "name": "string", "value": "number or string", "unit": "string", "referenceRange": "string", "status": "normal|low|high|critical" }
  ],
  "prescribedMedications": [
    { "name": "string", "dosage": "string", "frequency": "string", "duration": "string" }
  ],
  "urgencyLevel": "routine|attention|urgent",
  "triageSummary": "2-3 concise sentences summarizing key findings and changes vs previous reports for the doctor.",
  "possibleConditions": [
    { "condition": "string", "confidence": "low|moderate|high", "reasoning": "string" }
  ],
  "recommendedFocusAreas": ["string"],
  "rawAiNotes": "Brief notes on legibility or additional observations"
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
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

  const text = response.text;
  return JSON.parse(text);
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

  let parsed;
  let usedMode = aiMode;

  if (aiMode === "gemini") {
    try {
      parsed = await runGeminiExtraction({
        buffer,
        mimeType,
        reportType,
        patient,
        previousReports,
      });
    } catch (error) {
      // Fall back cleanly to Demo Mode with error note if Gemini call fails
      usedMode = "demo_fallback";
      parsed = runDemoExtraction({ reportType, fileName, patient });
      parsed.rawAiNotes = `Gemini API fallback triggered (${error.message}). Showing Demo Mode extraction.`;
    }
  } else {
    parsed = runDemoExtraction({ reportType, fileName, patient });
  }

  const extractedMarkers = Array.isArray(parsed.extractedMarkers) ? parsed.extractedMarkers : [];
  const prescribedMedications = Array.isArray(parsed.prescribedMedications)
    ? parsed.prescribedMedications
    : [];

  const markerTrends = computeMarkerTrends(previousReports, extractedMarkers);

  const concerningMarkers = extractedMarkers
    .filter((m) => m.status && m.status !== "normal")
    .map((m) => `${m.name}: ${m.value}${m.unit ? ` ${m.unit}` : ""} (${m.status.toUpperCase()})`);

  const hasCritical = extractedMarkers.some((m) => m.status === "critical");
  const urgencyLevel =
    parsed.urgencyLevel || (hasCritical ? "urgent" : concerningMarkers.length > 0 ? "attention" : "routine");

  return {
    aiMode: usedMode,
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
