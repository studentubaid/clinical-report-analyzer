import mongoose from "mongoose";

const MarkerTrendSchema = new mongoose.Schema(
  {
    markerName: { type: String, required: true, trim: true },
    previousValue: { type: mongoose.Schema.Types.Mixed },
    currentValue: { type: mongoose.Schema.Types.Mixed },
    unit: { type: String, trim: true, default: "" },
    direction: {
      type: String,
      enum: ["up", "down", "stable", "new"],
      default: "new",
    },
    clinicalSignificance: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const PossibleConditionSchema = new mongoose.Schema(
  {
    condition: { type: String, required: true, trim: true },
    confidence: {
      type: String,
      enum: ["low", "moderate", "high"],
      default: "low",
    },
    reasoning: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const ClinicalSummarySchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    sourceReportIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Report",
      },
    ],
    urgencyLevel: {
      type: String,
      enum: ["routine", "attention", "urgent"],
      default: "routine",
      index: true,
    },
    triageSummary: {
      type: String,
      required: true,
      trim: true,
    },
    concerningMarkers: {
      type: [String],
      default: [],
    },
    markerTrends: {
      type: [MarkerTrendSchema],
      default: [],
    },
    possibleConditions: {
      type: [PossibleConditionSchema],
      default: [],
    },
    recommendedFocusAreas: {
      type: [String],
      default: [],
    },
    doctorStatus: {
      type: String,
      enum: ["pending_review", "reviewed"],
      default: "pending_review",
      index: true,
    },
    doctorNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.ClinicalSummary ||
  mongoose.model("ClinicalSummary", ClinicalSummarySchema);
