import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import { hashPassword } from "@/lib/password";
import Patient from "@/models/Patient";
import Report from "@/models/Report";
import ClinicalSummary from "@/models/ClinicalSummary";
import StaffUser from "@/models/StaffUser";

const DEMO_DB_PATH = path.join(process.cwd(), ".local-demo-db.json");

function createStarterUsers() {
  const now = new Date().toISOString();
  return [
    {
      _id: "demo-user-admin",
      username: "admin",
      fullName: "Clinic Administrator",
      role: "admin",
      department: "Administration",
      passwordHash: hashPassword("admin123"),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: "demo-user-nurse1",
      username: "nurse1",
      fullName: "Sara Malik (Reception Nurse)",
      role: "nurse",
      department: "Reception Counter",
      passwordHash: hashPassword("nurse123"),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: "demo-user-doctor1",
      username: "doctor1",
      fullName: "Dr. Tariq Mahmood",
      role: "doctor",
      department: "Internal Medicine",
      passwordHash: hashPassword("doctor123"),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function createInitialDemoDb() {
  const samplePatientId = "demo-patient-1001";
  const priorDate = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString();

  return {
    users: createStarterUsers(),
    patients: [
      {
        _id: samplePatientId,
        mrn: "MRN-1001",
        fullName: "Ayesha Khan (Demo Patient)",
        age: 46,
        gender: "female",
        phone: "555-0142",
        createdAt: priorDate,
        updatedAt: priorDate,
      },
    ],
    reports: [
      {
        _id: "demo-report-prior-1",
        patientId: samplePatientId,
        reportType: "lab_report",
        reportDate: priorDate,
        uploadedBy: "Sara Malik (nurse1)",
        originalFileName: "baseline_cbc_hba1c.png",
        extractedMarkers: [
          {
            name: "Hemoglobin",
            value: 12.6,
            unit: "g/dL",
            referenceRange: "12.0 - 15.5",
            status: "normal",
          },
          {
            name: "HbA1c",
            value: 6.2,
            unit: "%",
            referenceRange: "< 5.7 (Prediabetes 5.7 - 6.4)",
            status: "high",
          },
          {
            name: "Creatinine",
            value: 0.9,
            unit: "mg/dL",
            referenceRange: "0.6 - 1.1",
            status: "normal",
          },
          {
            name: "WBC Count",
            value: 7.4,
            unit: "x10^3/uL",
            referenceRange: "4.0 - 11.0",
            status: "normal",
          },
        ],
        prescribedMedications: [],
        rawAiNotes: "Baseline outpatient panel from 45 days ago.",
        createdAt: priorDate,
        updatedAt: priorDate,
      },
    ],
    summaries: [],
  };
}

function readDemoDb() {
  if (!fs.existsSync(DEMO_DB_PATH)) {
    const seed = createInitialDemoDb();
    fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
  const db = JSON.parse(fs.readFileSync(DEMO_DB_PATH, "utf-8"));
  // Upgrade older demo DB files created before Step 6 added staff users
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = createStarterUsers();
    writeDemoDb(db);
  }
  return db;
}

function writeDemoDb(db) {
  fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let starterUsersEnsured = false;
const userByIdCache = new Map(); // userId -> { user, expiresAt }
const USER_CACHE_TTL_MS = 15000;

function invalidateUserCache(userId) {
  if (userId) {
    userByIdCache.delete(String(userId));
  }
}

async function ensureStarterMongoUsers() {
  if (starterUsersEnsured) return;
  const count = await StaffUser.countDocuments();
  if (count === 0) {
    await StaffUser.insertMany(
      createStarterUsers().map(({ _id, createdAt, updatedAt, ...doc }) => doc)
    );
  }
  starterUsersEnsured = true;
}

export function getStorageMode() {
  return isMongoConfigured() ? "mongodb" : "demo_file";
}

// ============================================================
// Staff Users & Admin Operations
// ============================================================

export async function findStaffUserByUsername(username) {
  const normalized = String(username || "").trim().toLowerCase();
  if (!normalized) return null;

  if (isMongoConfigured()) {
    await connectDB();
    await ensureStarterMongoUsers();
    return StaffUser.findOne({ username: normalized }).lean();
  }

  const db = readDemoDb();
  return db.users.find((u) => u.username === normalized) || null;
}

export async function findStaffUserById(userId) {
  if (!userId) return null;
  const key = String(userId);
  const cached = userByIdCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  let user = null;
  if (isMongoConfigured()) {
    await connectDB();
    user = await StaffUser.findById(userId).lean();
  } else {
    const db = readDemoDb();
    user = db.users.find((u) => u._id === userId) || null;
  }

  if (user) {
    userByIdCache.set(key, { user, expiresAt: Date.now() + USER_CACHE_TTL_MS });
  }
  return user;
}

export async function listStaffUsers() {
  if (isMongoConfigured()) {
    await connectDB();
    await ensureStarterMongoUsers();
    return StaffUser.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
  }

  const db = readDemoDb();
  return [...db.users]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(({ passwordHash, ...safe }) => safe);
}

export async function createStaffUser({ username, fullName, role, department, password }) {
  const normalizedUsername = String(username || "").trim().toLowerCase();
  if (!normalizedUsername || !fullName || !password) {
    const err = new Error("Username, full name, and password are required.");
    err.statusCode = 400;
    throw err;
  }
  if (!["nurse", "doctor", "admin"].includes(role)) {
    const err = new Error("Role must be nurse, doctor, or admin.");
    err.statusCode = 400;
    throw err;
  }
  if (String(password).length < 6) {
    const err = new Error("Password must be at least 6 characters.");
    err.statusCode = 400;
    throw err;
  }

  const passwordHash = hashPassword(password);

  if (isMongoConfigured()) {
    await connectDB();
    const existing = await StaffUser.findOne({ username: normalizedUsername }).lean();
    if (existing) {
      const err = new Error(`Username "${normalizedUsername}" is already taken.`);
      err.statusCode = 409;
      throw err;
    }
    const created = await StaffUser.create({
      username: normalizedUsername,
      fullName: String(fullName).trim(),
      role,
      department: String(department || "").trim(),
      passwordHash,
      isActive: true,
    });
    const obj = created.toObject();
    delete obj.passwordHash;
    return obj;
  }

  const db = readDemoDb();
  if (db.users.some((u) => u.username === normalizedUsername)) {
    const err = new Error(`Username "${normalizedUsername}" is already taken.`);
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const user = {
    _id: crypto.randomUUID(),
    username: normalizedUsername,
    fullName: String(fullName).trim(),
    role,
    department: String(department || "").trim(),
    passwordHash,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(user);
  writeDemoDb(db);

  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export async function updateStaffUser(id, { role, department, isActive, password }) {
  invalidateUserCache(id);

  if (isMongoConfigured()) {
    await connectDB();
    const update = {};
    if (role && ["nurse", "doctor", "admin"].includes(role)) update.role = role;
    if (typeof department === "string") update.department = department.trim();
    if (typeof isActive === "boolean") update.isActive = isActive;
    if (password && String(password).length >= 6) update.passwordHash = hashPassword(password);

    return StaffUser.findByIdAndUpdate(id, update, {
      returnDocument: "after",
      projection: { passwordHash: 0 },
    }).lean();
  }

  const db = readDemoDb();
  const idx = db.users.findIndex((u) => u._id === id);
  if (idx === -1) return null;

  if (role && ["nurse", "doctor", "admin"].includes(role)) db.users[idx].role = role;
  if (typeof department === "string") db.users[idx].department = department.trim();
  if (typeof isActive === "boolean") db.users[idx].isActive = isActive;
  if (password && String(password).length >= 6) {
    db.users[idx].passwordHash = hashPassword(password);
  }
  db.users[idx].updatedAt = new Date().toISOString();
  writeDemoDb(db);

  const { passwordHash: _removed, ...safe } = db.users[idx];
  return safe;
}

export async function getClinicStats() {
  if (isMongoConfigured()) {
    await connectDB();
    await ensureStarterMongoUsers();
    const [
      totalPatients,
      totalReports,
      pendingSummaries,
      reviewedSummaries,
      activeNurses,
      activeDoctors,
    ] = await Promise.all([
      Patient.countDocuments(),
      Report.countDocuments(),
      ClinicalSummary.countDocuments({ doctorStatus: "pending_review" }),
      ClinicalSummary.countDocuments({ doctorStatus: "reviewed" }),
      StaffUser.countDocuments({ role: "nurse", isActive: true }),
      StaffUser.countDocuments({ role: "doctor", isActive: true }),
    ]);

    return {
      totalPatients,
      totalReports,
      pendingSummaries,
      reviewedSummaries,
      activeNurses,
      activeDoctors,
    };
  }

  const db = readDemoDb();
  return {
    totalPatients: db.patients.length,
    totalReports: db.reports.length,
    pendingSummaries: db.summaries.filter((s) => s.doctorStatus === "pending_review").length,
    reviewedSummaries: db.summaries.filter((s) => s.doctorStatus === "reviewed").length,
    activeNurses: db.users.filter((u) => u.role === "nurse" && u.isActive).length,
    activeDoctors: db.users.filter((u) => u.role === "doctor" && u.isActive).length,
  };
}

// ============================================================
// Patient, Report & ClinicalSummary Operations
// ============================================================

export async function listPatients(query = "") {
  if (isMongoConfigured()) {
    await connectDB();
    const escaped = escapeRegex(query);
    const filter = query
      ? {
          $or: [
            { fullName: { $regex: escaped, $options: "i" } },
            { mrn: { $regex: escaped, $options: "i" } },
          ],
        }
      : {};
    return Patient.find(filter).sort({ createdAt: -1 }).limit(50).lean();
  }

  const db = readDemoDb();
  const q = query.trim().toLowerCase();
  const filtered = q
    ? db.patients.filter(
        (p) => p.fullName.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q)
      )
    : db.patients;
  return [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function findPatientById(patientId) {
  if (isMongoConfigured()) {
    await connectDB();
    return Patient.findById(patientId).lean();
  }

  const db = readDemoDb();
  return db.patients.find((p) => p._id === patientId) || null;
}

export async function createPatient({ mrn, fullName, age, gender, phone }) {
  const normalizedMrn =
    (mrn || "").trim().toUpperCase() || `MRN-${Math.floor(1000 + Math.random() * 9000)}`;

  if (isMongoConfigured()) {
    await connectDB();
    const existing = await Patient.findOne({ mrn: normalizedMrn }).lean();
    if (existing) {
      const err = new Error(`A patient with MRN ${normalizedMrn} already exists.`);
      err.statusCode = 409;
      throw err;
    }
    const created = await Patient.create({
      mrn: normalizedMrn,
      fullName,
      age: age !== undefined && age !== "" ? Number(age) : undefined,
      gender: gender || "unspecified",
      phone: phone || "",
    });
    return created.toObject();
  }

  const db = readDemoDb();
  if (db.patients.some((p) => p.mrn === normalizedMrn)) {
    const err = new Error(`A patient with MRN ${normalizedMrn} already exists.`);
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const patient = {
    _id: crypto.randomUUID(),
    mrn: normalizedMrn,
    fullName,
    age: age !== undefined && age !== "" ? Number(age) : undefined,
    gender: gender || "unspecified",
    phone: phone || "",
    createdAt: now,
    updatedAt: now,
  };
  db.patients.push(patient);
  writeDemoDb(db);
  return patient;
}

export async function listReportsByPatient(patientId) {
  if (isMongoConfigured()) {
    await connectDB();
    return Report.find({ patientId }).sort({ reportDate: -1, createdAt: -1 }).limit(20).lean();
  }

  const db = readDemoDb();
  return db.reports
    .filter((r) => r.patientId === patientId)
    .sort((a, b) => new Date(b.reportDate || b.createdAt) - new Date(a.reportDate || a.createdAt));
}

export async function createReport(reportData) {
  if (isMongoConfigured()) {
    await connectDB();
    const created = await Report.create(reportData);
    return created.toObject();
  }

  const db = readDemoDb();
  const now = new Date().toISOString();
  const report = {
    _id: crypto.randomUUID(),
    ...reportData,
    reportDate: reportData.reportDate || now,
    createdAt: now,
    updatedAt: now,
  };
  db.reports.push(report);
  writeDemoDb(db);
  return report;
}

export async function createClinicalSummary(summaryData) {
  if (isMongoConfigured()) {
    await connectDB();
    const created = await ClinicalSummary.create(summaryData);
    return ClinicalSummary.findById(created._id)
      .populate("patientId", "mrn fullName age gender")
      .populate(
        "sourceReportIds",
        "reportType reportDate uploadedBy originalFileName extractedMarkers prescribedMedications"
      )
      .lean();
  }

  const db = readDemoDb();
  const now = new Date().toISOString();
  const summary = {
    _id: crypto.randomUUID(),
    doctorStatus: "pending_review",
    doctorNotes: "",
    ...summaryData,
    createdAt: now,
    updatedAt: now,
  };
  db.summaries.push(summary);
  writeDemoDb(db);

  const patient = db.patients.find((p) => p._id === summary.patientId) || null;
  const sourceReports = db.reports.filter((r) => summary.sourceReportIds.includes(r._id));
  return {
    ...summary,
    patientId: patient,
    sourceReportIds: sourceReports,
  };
}

/**
 * Lists clinical summaries filtered by review status AND/OR patient MRN.
 */
export async function listClinicalSummaries({ status = "all", mrn = "" } = {}) {
  const mrnQuery = String(mrn || "").trim();

  if (isMongoConfigured()) {
    await connectDB();
    const filter = {};
    if (status === "pending_review" || status === "reviewed") {
      filter.doctorStatus = status;
    }

    if (mrnQuery) {
      const matchingPatients = await Patient.find(
        { mrn: { $regex: escapeRegex(mrnQuery), $options: "i" } },
        { _id: 1 }
      ).lean();
      if (matchingPatients.length === 0) {
        return [];
      }
      filter.patientId = { $in: matchingPatients.map((p) => p._id) };
    }

    return ClinicalSummary.find(filter)
      .populate("patientId", "mrn fullName age gender")
      .populate(
        "sourceReportIds",
        "reportType reportDate uploadedBy originalFileName extractedMarkers prescribedMedications"
      )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
  }

  const db = readDemoDb();
  const normalizedMrn = mrnQuery.toLowerCase();

  let filtered =
    status === "pending_review" || status === "reviewed"
      ? db.summaries.filter((s) => s.doctorStatus === status)
      : db.summaries;

  if (normalizedMrn) {
    const matchingPatientIds = new Set(
      db.patients
        .filter((p) => p.mrn.toLowerCase().includes(normalizedMrn))
        .map((p) => p._id)
    );
    filtered = filtered.filter((s) => matchingPatientIds.has(s.patientId));
  }

  return [...filtered]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((s) => ({
      ...s,
      patientId: db.patients.find((p) => p._id === s.patientId) || null,
      sourceReportIds: db.reports.filter((r) => (s.sourceReportIds || []).includes(r._id)),
    }));
}

export async function updateClinicalSummaryReview(id, { doctorStatus, doctorNotes }) {
  if (isMongoConfigured()) {
    await connectDB();
    const update = {};
    if (doctorStatus) update.doctorStatus = doctorStatus;
    if (typeof doctorNotes === "string") update.doctorNotes = doctorNotes;

    return ClinicalSummary.findByIdAndUpdate(id, update, { new: true })
      .populate("patientId", "mrn fullName age gender")
      .populate(
        "sourceReportIds",
        "reportType reportDate uploadedBy originalFileName extractedMarkers prescribedMedications"
      )
      .lean();
  }

  const db = readDemoDb();
  const idx = db.summaries.findIndex((s) => s._id === id);
  if (idx === -1) return null;

  if (doctorStatus) db.summaries[idx].doctorStatus = doctorStatus;
  if (typeof doctorNotes === "string") db.summaries[idx].doctorNotes = doctorNotes;
  db.summaries[idx].updatedAt = new Date().toISOString();
  writeDemoDb(db);

  const s = db.summaries[idx];
  return {
    ...s,
    patientId: db.patients.find((p) => p._id === s.patientId) || null,
    sourceReportIds: db.reports.filter((r) => (s.sourceReportIds || []).includes(r._id)),
  };
}
