import mongoose from "mongoose";

const MarkerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    unit: { type: String, trim: true, default: "" },
    referenceRange: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["normal", "low", "high", "critical"],
      default: "normal",
    },
  },
  { _id: false }
);

const MedicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, trim: true, default: "" },
    frequency: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const ReportSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    reportType: {
      type: String,
      enum: ["lab_report", "prescription", "imaging_summary", "mixed"],
      default: "lab_report",
    },
    reportDate: {
      type: Date,
      default: Date.now,
    },
    uploadedBy: {
      type: String,
      trim: true,
      default: "Nurse Counter",
    },
    originalFileName: {
      type: String,
      trim: true,
      default: "",
    },
    externalMrn: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    extractedMarkers: {
      type: [MarkerSchema],
      default: [],
    },
    prescribedMedications: {
      type: [MedicationSchema],
      default: [],
    },
    rawAiNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Report || mongoose.model("Report", ReportSchema);
