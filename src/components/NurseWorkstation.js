"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function NurseWorkstation({ user }) {
  const [health, setHealth] = useState({
    loading: true,
    storageMode: "demo_file",
    aiMode: "demo",
    dbConnected: false,
    hint: "",
  });
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [fullName, setFullName] = useState("");
  const [mrn, setMrn] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [phone, setPhone] = useState("");
  const [savingPatient, setSavingPatient] = useState(false);
  const [patientFeedback, setPatientFeedback] = useState(null);

  const [reportType, setReportType] = useState("lab_report");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisFeedback, setAnalysisFeedback] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  async function loadHealthAndPatients(query = "") {
    try {
      const [healthRes, patientsRes] = await Promise.all([
        fetch("/api/health"),
        fetch(`/api/patients?q=${encodeURIComponent(query)}`),
      ]);
      const healthData = await healthRes.json();
      const patientsData = await patientsRes.json();

      setHealth({
        loading: false,
        storageMode: healthData.storageMode || "demo_file",
        aiMode: healthData.aiMode || "demo",
        dbConnected: Boolean(healthData?.database?.connected),
        dbName: healthData?.database?.dbName || "",
        hint: healthData?.database?.hint || healthData?.database?.error || "",
      });

      if (patientsRes.ok) {
        const list = patientsData.patients || [];
        setPatients(list);
        if (!selectedPatient && list.length > 0) {
          setSelectedPatient(list[0]);
        }
      }
    } catch (err) {
      setHealth((prev) => ({ ...prev, loading: false, hint: err.message }));
    }
  }

  useEffect(() => {
    loadHealthAndPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleSearch(e) {
    e.preventDefault();
    await loadHealthAndPatients(search);
  }

  async function handleCreatePatient(e) {
    e.preventDefault();
    setSavingPatient(true);
    setPatientFeedback(null);

    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, mrn, age, gender, phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPatientFeedback({ type: "error", text: data.error || "Failed to register patient." });
      } else {
        setPatientFeedback({
          type: "success",
          text: `Registered ${data.patient.fullName} (${data.patient.mrn}).`,
        });
        setFullName("");
        setMrn("");
        setAge("");
        setGender("unspecified");
        setPhone("");
        setSelectedPatient(data.patient);
        await loadHealthAndPatients(search);
      }
    } catch (err) {
      setPatientFeedback({ type: "error", text: err.message });
    } finally {
      setSavingPatient(false);
    }
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setFile(picked);
    if (picked && picked.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(picked));
    } else {
      setPreviewUrl("");
    }
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!selectedPatient) {
      setAnalysisFeedback({ type: "error", text: "Please select or register a patient first." });
      return;
    }
    if (!file) {
      setAnalysisFeedback({
        type: "error",
        text: "Please select a lab report or prescription image/PDF to analyze.",
      });
      return;
    }

    setAnalyzing(true);
    setAnalysisFeedback(null);
    setAnalysisResult(null);

    try {
      const formData = new FormData();
      formData.append("patientId", selectedPatient._id);
      formData.append("reportType", reportType);
      formData.append("file", file);

      const res = await fetch("/api/reports/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setAnalysisFeedback({ type: "error", text: data.error || "Analysis failed." });
      } else {
        setAnalysisResult(data);
        setAnalysisFeedback({
          type: "success",
          text: `Report analyzed (${data.aiMode}) and sent to the Doctor Workstation!`,
        });
      }
    } catch (err) {
      setAnalysisFeedback({ type: "error", text: err.message });
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div>
      <section className="hero" style={{ padding: "20px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <span className="badge">Nurse Counter · Signed in as {user.fullName}</span>
            <h1>Upload Patient Reports &amp; Prescriptions</h1>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="badge badge-blue" style={{ marginBottom: 0 }}>
              Storage:{" "}
              {health.loading
                ? "Checking..."
                : health.storageMode === "mongodb"
                ? `MongoDB Atlas (${health.dbName})`
                : "Local Demo Sandbox"}
            </span>
            <span className="badge badge-amber" style={{ marginBottom: 0 }}>
              AI: {health.aiMode === "gemini" ? "Google Gemini Vision" : "Demo AI Mode"}
            </span>
          </div>
        </div>
        {!health.loading && health.storageMode !== "mongodb" && (
          <p style={{ marginTop: "8px", fontSize: "0.88rem" }}>
            {health.hint} Pre-seeded patient <strong>MRN-1001</strong> already has a 45-day-old
            baseline report so you can immediately test cross-report trend detection!
          </p>
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>1. Select or Register Patient</h2>

          <form onSubmit={handleSearch} style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
            <input
              className="input"
              style={{ flex: 1 }}
              type="text"
              placeholder="Search by Name or MRN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              Search
            </button>
          </form>

          {patients.length > 0 && (
            <div style={{ marginBottom: "18px" }}>
              <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginBottom: "6px" }}>
                Click a patient to select:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "170px", overflowY: "auto" }}>
                {patients.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSelectedPatient(p)}
                    className="input"
                    style={{
                      textAlign: "left",
                      cursor: "pointer",
                      borderColor: selectedPatient?._id === p._id ? "var(--primary)" : "var(--border)",
                      background: selectedPatient?._id === p._id ? "var(--primary-soft)" : "#fff",
                    }}
                  >
                    <strong>{p.mrn}</strong> — {p.fullName}
                    {p.age ? ` (${p.age}y, ${p.gender})` : ""}
                  </button>
                ))}
              </div>
            </div>
          )}

          <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "16px 0" }} />

          <h3 style={{ fontSize: "1rem", marginBottom: "12px" }}>Register New Patient</h3>
          <form onSubmit={handleCreatePatient}>
            <div className="form-group">
              <label htmlFor="full-name">Full Name *</label>
              <input
                id="full-name"
                className="input"
                type="text"
                required
                placeholder="e.g. Bilal Ahmed"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label htmlFor="mrn">MRN (optional)</label>
                <input
                  id="mrn"
                  className="input"
                  type="text"
                  placeholder="Auto if blank"
                  value={mrn}
                  onChange={(e) => setMrn(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="age">Age</label>
                <input
                  id="age"
                  className="input"
                  type="number"
                  min="0"
                  max="130"
                  placeholder="e.g. 42"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select
                  id="gender"
                  className="input"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="unspecified">Unspecified</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  className="input"
                  type="text"
                  placeholder="Optional"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            {patientFeedback && (
              <div
                style={{
                  marginBottom: "12px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "0.9rem",
                  background:
                    patientFeedback.type === "error" ? "var(--danger-soft)" : "var(--primary-soft)",
                  color: patientFeedback.type === "error" ? "var(--danger)" : "var(--primary)",
                }}
              >
                {patientFeedback.text}
              </div>
            )}

            <button type="submit" className="btn" disabled={savingPatient}>
              {savingPatient ? "Saving..." : "Register Patient"}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>2. Upload &amp; Analyze Report</h2>
          <p>
            {selectedPatient ? (
              <>
                Selected:{" "}
                <strong>
                  {selectedPatient.mrn} — {selectedPatient.fullName}
                </strong>
              </>
            ) : (
              "Select or register a patient on the left first."
            )}
          </p>

          <form onSubmit={handleAnalyze}>
            <div className="form-group">
              <label htmlFor="report-type">Document Type</label>
              <select
                id="report-type"
                className="input"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="lab_report">Lab Report (CBC, HbA1c, Lipid, LFT, KFT)</option>
                <option value="prescription">Prescription Image</option>
                <option value="imaging_summary">Imaging / Radiology Summary</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="report-file">Report or Prescription Image / PDF</label>
              <input
                id="report-file"
                className="input"
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
              />
            </div>

            {previewUrl && (
              <div style={{ marginBottom: "16px" }}>
                <img
                  src={previewUrl}
                  alt="Uploaded document preview"
                  style={{
                    maxHeight: "180px",
                    maxWidth: "100%",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
            )}

            {analysisFeedback && (
              <div
                style={{
                  marginBottom: "14px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "0.9rem",
                  background:
                    analysisFeedback.type === "error"
                      ? "var(--danger-soft)"
                      : "var(--primary-soft)",
                  color: analysisFeedback.type === "error" ? "var(--danger)" : "var(--primary)",
                }}
              >
                {analysisFeedback.text}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button type="submit" className="btn" disabled={analyzing || !selectedPatient}>
                {analyzing ? "Analyzing with AI..." : "Analyze & Send to Doctor"}
              </button>
              {analysisResult && user.role === "admin" && (
                <Link href="/doctor" className="btn btn-secondary">
                  Open Doctor Workstation →
                </Link>
              )}
            </div>
          </form>

          {analysisResult && (
            <div className="placeholder-box" style={{ marginTop: "20px", color: "var(--text)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Summary Sent to Doctor ({analysisResult.aiMode})</strong>
                <span
                  className={`badge ${
                    analysisResult.summary.urgencyLevel === "urgent"
                      ? "badge-danger"
                      : analysisResult.summary.urgencyLevel === "attention"
                      ? "badge-amber"
                      : ""
                  }`}
                  style={{ marginBottom: 0 }}
                >
                  {analysisResult.summary.urgencyLevel.toUpperCase()}
                </span>
              </div>
              <p style={{ marginTop: "8px", color: "var(--text)" }}>
                {analysisResult.summary.triageSummary}
              </p>

              {analysisResult.report?.extractedMarkers?.length > 0 && (
                <div style={{ marginTop: "10px", fontSize: "0.86rem" }}>
                  <strong>Extracted Markers from Document:</strong>
                  <ul style={{ paddingLeft: "18px", marginTop: "4px" }}>
                    {analysisResult.report.extractedMarkers.map((m, idx) => (
                      <li key={`${m.name}-${idx}`}>
                        <strong>{m.name}:</strong> {m.value} {m.unit} ({m.status.toUpperCase()})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analysisResult.report?.rawAiNotes && (
                <div style={{ marginTop: "8px", fontSize: "0.8rem", color: "var(--muted)" }}>
                  {analysisResult.report.rawAiNotes}
                </div>
              )}

              {analysisResult.summary.markerTrends?.length > 0 && (
                <div style={{ marginTop: "10px", fontSize: "0.86rem" }}>
                  <strong>Detected Changes Across Reports:</strong>
                  <ul style={{ paddingLeft: "18px", marginTop: "4px" }}>
                    {analysisResult.summary.markerTrends.map((t) => (
                      <li key={t.markerName}>
                        <strong>{t.markerName}:</strong>{" "}
                        {t.previousValue !== null && t.previousValue !== undefined
                          ? `${t.previousValue} → ${t.currentValue}`
                          : t.currentValue}{" "}
                        {t.unit} ({t.clinicalSignificance})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
