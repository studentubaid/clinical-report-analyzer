"use client";

import { useEffect, useRef, useState } from "react";
import { authFetch, getTabUser } from "@/lib/clientAuth";
import { formatCnicInput } from "@/lib/cnic";

const REPORT_TYPES = [
  { value: "lab_report", label: "Lab Report" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging_summary", label: "Imaging" },
  { value: "mixed", label: "Mixed Docs" },
];

export default function NurseWorkstation({ initialUser }) {
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(() => getTabUser() || initialUser);
  const [aiMode, setAiMode] = useState("gemini");
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [showNewPatient, setShowNewPatient] = useState(false);
  const [fullName, setFullName] = useState("");
  const [cnic, setCnic] = useState("");
  const [mrn, setMrn] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("unspecified");
  const [phone, setPhone] = useState("");
  const [savingPatient, setSavingPatient] = useState(false);
  const [patientFeedback, setPatientFeedback] = useState(null);

  // Multi-file upload state
  const [reportType, setReportType] = useState("lab_report");
  const [attachments, setAttachments] = useState([]); // [{ id, file, previewUrl }]
  const [dragActive, setDragActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisFeedback, setAnalysisFeedback] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    const tabUser = getTabUser();
    if (tabUser) setUser(tabUser);

    Promise.all([fetch("/api/health"), authFetch("/api/patients")])
      .then(async ([healthRes, patientsRes]) => {
        if (healthRes.ok) {
          const h = await healthRes.json();
          setAiMode(h.aiMode || "demo");
        }
        if (patientsRes.ok) {
          const pData = await patientsRes.json();
          const list = pData.patients || [];
          setPatients(list);
          if (list.length > 0) {
            setSelectedPatient((prev) => prev || list[0]);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      attachments.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        body: JSON.stringify({ fullName, cnic, mrn, age, gender, phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPatientFeedback({ type: "error", text: data.error || "Could not register patient." });
      } else {
        setPatientFeedback({
          type: "success",
          text: `Added ${data.patient.mrn} · ${data.patient.fullName} (${data.patient.cnic})`,
        });
        setFullName("");
        setCnic("");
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

  function addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    setAnalysisFeedback(null);
    setAttachments((prev) => {
      const existingKeys = new Set(prev.map((x) => `${x.file.name}:${x.file.size}`));
      const next = [...prev];

      for (const f of incoming) {
        const key = `${f.name}:${f.size}`;
        if (existingKeys.has(key) || next.length >= 10) continue;
        existingKeys.add(key);
        next.push({
          id: `${key}:${Math.random().toString(36).slice(2)}`,
          file: f,
          previewUrl: f.type.startsWith("image/") ? URL.createObjectURL(f) : "",
        });
      }
      return next;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeAttachment(id) {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearAttachments() {
    attachments.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setAttachments([]);
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!selectedPatient) {
      setAnalysisFeedback({ type: "error", text: "Select or create a patient first." });
      return;
    }
    if (attachments.length === 0) {
      setAnalysisFeedback({
        type: "error",
        text: "Attach at least one report image or PDF first.",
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
      for (const item of attachments) {
        formData.append("files", item.file);
      }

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
          text: `Analyzed ${data.fileCount || attachments.length} file(s) with ${
            data.aiMode === "gemini" ? "Gemini AI" : "Demo AI"
          } and sent to Doctor Queue.`,
        });
        clearAttachments();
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
              placeholder="Search by CNIC, MRN, or name..."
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
                      <div>
                        <strong style={{ fontWeight: 600 }}>{p.mrn}</strong> · {p.fullName}
                        {p.age ? (
                          <span style={{ color: "var(--muted)", marginLeft: "6px", fontSize: "0.82rem" }}>
                            {p.age}y
                          </span>
                        ) : null}
                      </div>
                      {p.cnic && (
                        <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: "2px" }}>
                          CNIC: {p.cnic}
                        </div>
                      )}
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

              <div className="form-group">
                <label htmlFor="new-cnic">CNIC / National ID * (13 digits)</label>
                <input
                  id="new-cnic"
                  className="input"
                  type="text"
                  required
                  inputMode="numeric"
                  placeholder="35202-1234567-1"
                  value={cnic}
                  onChange={(e) => setCnic(formatCnicInput(e.target.value))}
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

        {/* Right Card: Analyze Documents (Multi-File) */}
        <section className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Analyze Documents
            </h2>
            {selectedPatient && (
              <span className="badge">
                {selectedPatient.mrn}
                {selectedPatient.cnic ? ` · ${selectedPatient.cnic}` : ""}
              </span>
            )}
          </div>

          <form onSubmit={handleAnalyze}>
            <div className="segment-group" style={{ marginBottom: "16px", width: "100%" }}>
              {REPORT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  style={{ flex: 1, minWidth: "90px" }}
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
              style={{ marginBottom: "14px" }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                addFiles(e.dataTransfer.files);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf"
                style={{ display: "none" }}
                onChange={(e) => addFiles(e.target.files)}
              />
              <div style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "4px" }}>
                Drop report images or PDFs here
              </div>
              <div className="card-muted" style={{ fontSize: "0.82rem" }}>
                Select multiple files at once or add more (PNG, JPG, WebP, PDF · up to 10 files)
              </div>
            </div>

            {attachments.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                    fontSize: "0.82rem",
                    color: "var(--muted)",
                  }}
                >
                  <span>{attachments.length} file(s) attached</span>
                  <button
                    type="button"
                    onClick={clearAttachments}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--danger)",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 500,
                    }}
                  >
                    Clear all
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {attachments.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "8px 10px",
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        background: "var(--bg)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            style={{
                              width: "36px",
                              height: "36px",
                              objectFit: "cover",
                              borderRadius: "6px",
                              border: "1px solid var(--border)",
                            }}
                          />
                        ) : (
                          <span className="badge badge-muted">PDF</span>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: "0.86rem",
                              fontWeight: 500,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {item.file.name}
                          </div>
                          <div className="card-muted" style={{ fontSize: "0.75rem" }}>
                            {(item.file.size / 1024).toFixed(0)} KB
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Remove ${item.file.name}`}
                        style={{ width: "28px", height: "28px", fontSize: "0.95rem" }}
                        onClick={() => removeAttachment(item.id)}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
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
              {analyzing
                ? `Analyzing ${attachments.length} file(s)...`
                : `Analyze ${attachments.length > 1 ? `${attachments.length} Files ` : ""}& Send to Doctor`}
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
