"use client";

import { useEffect, useRef, useState } from "react";
import { authFetch } from "@/lib/clientAuth";

const REPORT_TYPES = [
  { value: "lab_report", label: "Lab Report" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging_summary", label: "Imaging" },
];

export default function NurseWorkstation({ initialUser }) {
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(initialUser);
  const [aiMode, setAiMode] = useState("gemini");
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Collapsible "+ New Patient" form
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [fullName, setFullName] = useState("");
  const [mrn, setMrn] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [phone, setPhone] = useState("");
  const [savingPatient, setSavingPatient] = useState(false);
  const [patientFeedback, setPatientFeedback] = useState(null);

  // Analyze Document state
  const [reportType, setReportType] = useState("lab_report");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisFeedback, setAnalysisFeedback] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  async function loadInitial(query = "") {
    const [meRes, healthRes, patientsRes] = await Promise.all([
      authFetch("/api/auth/me?role=nurse"),
      fetch("/api/health"),
      authFetch(`/api/patients?q=${encodeURIComponent(query)}`),
    ]);

    if (meRes.ok) {
      const meData = await meRes.json();
      if (meData.user) setUser(meData.user);
    }

    if (healthRes.ok) {
      const h = await healthRes.json();
      setAiMode(h.aiMode || "demo");
    }

    if (patientsRes.ok) {
      const pData = await patientsRes.json();
      const list = pData.patients || [];
      setPatients(list);
      if (!selectedPatient && list.length > 0) {
        setSelectedPatient(list[0]);
      }
    }
  }

  useEffect(() => {
    loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleSearchChange(value) {
    setSearch(value);
    const res = await authFetch(`/api/patients?q=${encodeURIComponent(value)}`);
    if (res.ok) {
      const data = await res.json();
      setPatients(data.patients || []);
    }
  }

  async function handleCreatePatient(e) {
    e.preventDefault();
    setSavingPatient(true);
    setPatientFeedback(null);

    try {
      const res = await authFetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, mrn, age, gender, phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPatientFeedback({ type: "error", text: data.error || "Could not register patient." });
      } else {
        setPatientFeedback({
          type: "success",
          text: `Added ${data.patient.mrn} · ${data.patient.fullName}`,
        });
        setFullName("");
        setMrn("");
        setAge("");
        setGender("unspecified");
        setPhone("");
        setSelectedPatient(data.patient);
        setShowNewPatient(false);
        await handleSearchChange(search);
      }
    } catch (err) {
      setPatientFeedback({ type: "error", text: err.message });
    } finally {
      setSavingPatient(false);
    }
  }

  function pickFile(picked) {
    if (!picked) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(picked);
    setAnalysisFeedback(null);
    if (picked.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(picked));
    } else {
      setPreviewUrl("");
    }
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!selectedPatient) {
      setAnalysisFeedback({ type: "error", text: "Select or create a patient first." });
      return;
    }
    if (!file) {
      setAnalysisFeedback({ type: "error", text: "Choose a report image or PDF first." });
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

      const res = await authFetch("/api/reports/analyze", {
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
          text: `Sent to Doctor Queue (${data.aiMode === "gemini" ? "Gemini AI" : "Demo AI"}).`,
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
      <div className="page-header">
        <div>
          <h1 className="page-title">Nurse Counter</h1>
          <p className="page-subtitle">
            Signed in as {user?.fullName} ·{" "}
            {aiMode === "gemini" ? "Gemini Vision AI Active" : "Demo AI Mode"}
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Left Card: Patient */}
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: "14px" }}>
            Patient
          </h2>

          <div className="form-group">
            <input
              className="input"
              type="text"
              placeholder="Search patient by MRN or name..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              maxHeight: "230px",
              overflowY: "auto",
              marginBottom: "14px",
            }}
          >
            {patients.length === 0 ? (
              <div className="card-muted" style={{ padding: "12px 0" }}>
                No matching patients yet. Add one below.
              </div>
            ) : (
              patients.map((p) => {
                const isSelected = selectedPatient?._id === p._id;
                return (
                  <button
                    key={p._id}
                    type="button"
                    className={`patient-item ${isSelected ? "patient-item-active" : ""}`}
                    onClick={() => setSelectedPatient(p)}
                  >
                    <span>
                      <strong style={{ fontWeight: 600 }}>{p.mrn}</strong> · {p.fullName}
                      {p.age ? (
                        <span style={{ color: "var(--muted)", marginLeft: "6px", fontSize: "0.82rem" }}>
                          {p.age}y
                        </span>
                      ) : null}
                    </span>
                    {isSelected && (
                      <span style={{ color: "var(--primary-text)", fontWeight: 700 }}>&#10003;</span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {patientFeedback && (
            <div
              className={`alert ${
                patientFeedback.type === "error" ? "alert-error" : "alert-success"
              }`}
            >
              {patientFeedback.text}
            </div>
          )}

          <button
            type="button"
            className="btn btn-outline"
            style={{ width: "100%" }}
            onClick={() => setShowNewPatient((prev) => !prev)}
          >
            {showNewPatient ? "Close Form" : "+ New Patient"}
          </button>

          {showNewPatient && (
            <form
              onSubmit={handleCreatePatient}
              style={{
                marginTop: "16px",
                paddingTop: "16px",
                borderTop: "1px solid var(--border)",
              }}
            >
              <div className="form-group">
                <label htmlFor="new-fullname">Full Name *</label>
                <input
                  id="new-fullname"
                  className="input"
                  type="text"
                  required
                  placeholder="e.g. Ayesha Khan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="grid-2" style={{ gap: "10px" }}>
                <div className="form-group">
                  <label htmlFor="new-mrn">MRN (optional)</label>
                  <input
                    id="new-mrn"
                    className="input"
                    type="text"
                    placeholder="Auto-generated"
                    value={mrn}
                    onChange={(e) => setMrn(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-age">Age</label>
                  <input
                    id="new-age"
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

              <div className="grid-2" style={{ gap: "10px" }}>
                <div className="form-group">
                  <label htmlFor="new-gender">Gender</label>
                  <select
                    id="new-gender"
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
                  <label htmlFor="new-phone">Phone</label>
                  <input
                    id="new-phone"
                    className="input"
                    type="text"
                    placeholder="Optional"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-sm" disabled={savingPatient}>
                {savingPatient ? "Saving..." : "Save Patient"}
              </button>
            </form>
          )}
        </section>

        {/* Right Card: Analyze Document */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Analyze Document
            </h2>
            {selectedPatient && (
              <span className="badge">{selectedPatient.mrn}</span>
            )}
          </div>

          <form onSubmit={handleAnalyze}>
            <div className="segment-group" style={{ marginBottom: "16px", width: "100%" }}>
              {REPORT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  style={{ flex: 1 }}
                  className={`segment-btn ${
                    reportType === type.value ? "segment-btn-active" : ""
                  }`}
                  onClick={() => setReportType(type.value)}
                >
                  {type.label}
                </button>
              ))}
            </div>

            <div
              className={`dropzone ${dragActive ? "dropzone-active" : ""}`}
              style={{ marginBottom: "16px" }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) {
                  pickFile(e.dataTransfer.files[0]);
                }
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                style={{ display: "none" }}
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              <div style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "4px" }}>
                {file ? file.name : "Drop report image or PDF here"}
              </div>
              <div className="card-muted" style={{ fontSize: "0.82rem" }}>
                {file
                  ? `${(file.size / 1024).toFixed(0)} KB · Click to replace`
                  : "or click to browse PNG, JPG, WebP, or PDF (max 10 MB)"}
              </div>
            </div>

            {previewUrl && (
              <div style={{ marginBottom: "16px", textAlign: "center" }}>
                <img
                  src={previewUrl}
                  alt="Selected document preview"
                  style={{
                    maxHeight: "150px",
                    maxWidth: "100%",
                    borderRadius: "10px",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
            )}

            {analysisFeedback && (
              <div
                className={`alert ${
                  analysisFeedback.type === "error" ? "alert-error" : "alert-success"
                }`}
              >
                {analysisFeedback.text}
              </div>
            )}

            <button
              type="submit"
              className="btn"
              style={{ width: "100%" }}
              disabled={analyzing || !selectedPatient}
            >
              {analyzing ? "Analyzing Document..." : "Analyze & Send to Doctor"}
            </button>
          </form>

          {analysisResult && (
            <div
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid var(--border)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.92rem" }}>Summary Sent</strong>
                <span
                  className={`badge ${
                    analysisResult.summary.urgencyLevel === "urgent"
                      ? "badge-danger"
                      : analysisResult.summary.urgencyLevel === "attention"
                      ? "badge-amber"
                      : ""
                  }`}
                >
                  {analysisResult.summary.urgencyLevel.toUpperCase()}
                </span>
              </div>

              <p style={{ fontSize: "0.9rem", marginBottom: "10px" }}>
                {analysisResult.summary.triageSummary}
              </p>

              {analysisResult.report?.extractedMarkers?.length > 0 && (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {analysisResult.report.extractedMarkers.map((m, idx) => (
                    <span
                      key={`${m.name}-${idx}`}
                      className={`badge ${
                        m.status === "critical"
                          ? "badge-danger"
                          : m.status === "high" || m.status === "low"
                          ? "badge-amber"
                          : "badge-muted"
                      }`}
                    >
                      {m.name}: {m.value} {m.unit}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
