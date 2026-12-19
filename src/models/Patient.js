import mongoose from "mongoose";

const PatientSchema = new mongoose.Schema(
  {
    mrn: {
      type: String,
      required: [true, "Medical Record Number (MRN) is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    cnic: {
      type: String,
      trim: true,
    },
    cnicNormalized: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    fullName: {
      type: String,
      required: [true, "Patient full name is required"],
      trim: true,
    },
    age: {
      type: Number,
      min: 0,
      max: 130,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "unspecified"],
      default: "unspecified",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Patient || mongoose.model("Patient", PatientSchema);
