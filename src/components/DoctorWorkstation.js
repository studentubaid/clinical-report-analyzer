"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function DoctorWorkstation({ user }) {
  const [summaries, setSummaries] = useState([]);
  const [storageMode, setStorageMode] = useState("demo_file");
  const [filter, setFilter] = useState("pending_review");
  const [mrnInput, setMrnInput] = useState("");
  const [activeMrn, setActiveMrn] = useState("");
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState({});
  const [updatingId, setUpdatingId] = useState("");

  async function fetchSummaries(statusFilter = filter, mrnFilter = activeMrn) {
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      if (mrnFilter.trim()) {
        params.set("mrn", mrnFilter.trim());
      }

      const res = await fetch(`/api/summaries?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setSummaries(data.summaries || []);
        setStorageMode(data.storageMode || "demo_file");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSummaries(filter, activeMrn);
    const interval = setInterval(() => fetchSummaries(filter, activeMrn), 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, activeMrn]);

  function handleMrnSearch(e) {
    e.preventDefault();
    setLoading(true);
    setActiveMrn(mrnInput.trim());
  }

  function handleClearMrn() {
    setMrnInput("");
    setActiveMrn("");
    setLoading(true);
  }

  async function handleReviewUpdate(id, nextStatus) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/summaries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorStatus: nextStatus,
          doctorNotes: notesById[id] ?? "",
        }),
      });
      if (res.ok) {
        await fetchSummaries(filter, activeMrn);
      }
    } finally {
      setUpdatingId("");
    }
  }

  function urgencyBadgeClass(level) {
    if (level === "urgent") return "badge badge-danger";
    if (level === "attention") return "badge badge-amber";
    return "badge";
  }

  return (
    <div>
      <section className="hero">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <span className="badge">
              Doctor Workstation · Signed in as {user.fullName} (Auto-Syncs 10s)
            </span>
            <h1>Incoming Patient Summaries</h1>
            <p>
              Search by patient MRN or filter review status to inspect abnormal biomarkers, changes
              across visits, possible conditions, and clinical focus areas.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
            <span className="badge badge-blue">
              Storage: {storageMode === "mongodb" ? "MongoDB Atlas" : "Local Demo Sandbox"}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fetchSummaries(filter, activeMrn)}
            >
              Refresh Now
            </button>
          </div>
        </div>

        <div
          style={{
            marginTop: "18px",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {[
              { key: "pending_review", label: "Pending Review" },
              { key: "reviewed", label: "Reviewed" },
              { key: "all", label: "All Cases" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`btn ${filter === tab.key ? "" : "btn-secondary"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleMrnSearch}
            style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}
          >
            <input
              className="input"
              type="text"
              placeholder="Search by Patient MRN (e.g. MRN-1001)"
              value={mrnInput}
              onChange={(e) => setMrnInput(e.target.value)}
              style={{ minWidth: "250px" }}
            />
            <button type="submit" className="btn">
              Find by MRN
            </button>
            {activeMrn && (
              <button type="button" className="btn btn-secondary" onClick={handleClearMrn}>
                Clear ({activeMrn})
              </button>
            )}
          </form>
        </div>
      </section>

      {loading && <div className="card">Loading clinical summaries...</div>}

      {!loading && summaries.length === 0 && (
        <div className="card">
          <h2>
            {activeMrn
              ? `No summaries found for MRN "${activeMrn}"`
              : "No summaries in this view yet"}
          </h2>
          <p>
            {activeMrn
              ? "Try switching the status tab to 'All Cases' or clearing the MRN filter."
              : "Reports uploaded by the nurse at the reception counter will appear here automatically."}
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {activeMrn && (
              <button type="button" className="btn" onClick={handleClearMrn}>
                Clear MRN Filter
              </button>
            )}
            {user.role === "admin" && (
              <Link href="/nurse" className="btn btn-secondary">
                Go to Nurse Counter
              </Link>
            )}
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {summaries.map((item) => {
          const patient = item.patientId;
          const latestReport = item.sourceReportIds?.[0];
          const markers = latestReport?.extractedMarkers || [];
          const meds = latestReport?.prescribedMedications || [];

          return (
            <article key={item._id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <h2>
                    {patient?.mrn || "MRN"} · {patient?.fullName || "Unknown Patient"}
                  </h2>
                  <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    {patient?.age ? `${patient.age}y · ` : ""}
                    {patient?.gender ? `${patient.gender} · ` : ""}
                    {latestReport?.uploadedBy ? `Uploaded by ${latestReport.uploadedBy} · ` : ""}
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span className={urgencyBadgeClass(item.urgencyLevel)} style={{ marginBottom: 0 }}>
                    {item.urgencyLevel.toUpperCase()}
                  </span>
                  <span className="badge badge-blue" style={{ marginBottom: 0 }}>
                    {item.doctorStatus === "reviewed" ? "REVIEWED" : "PENDING REVIEW"}
                  </span>
                </div>
              </div>

              <p style={{ marginTop: "14px", color: "var(--text)", fontWeight: 500 }}>
                {item.triageSummary}
              </p>

              {item.concerningMarkers?.length > 0 && (
                <div
                  style={{
                    marginTop: "12px",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "var(--danger-soft)",
                    color: "#7f1d1d",
                    fontSize: "0.9rem",
                  }}
                >
                  <strong>Concerning Markers Highlighted:</strong>
                  <ul style={{ marginTop: "4px", paddingLeft: "18px" }}>
                    {item.concerningMarkers.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {item.markerTrends?.length > 0 && (
                <div style={{ marginTop: "16px", overflowX: "auto" }}>
                  <strong style={{ fontSize: "0.92rem" }}>
                    Changes Over Different Reports (Longitudinal Trends)
                  </strong>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Marker</th>
                        <th>Prior Visit</th>
                        <th>Current</th>
                        <th>Trend</th>
                        <th>Clinical Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.markerTrends.map((t) => (
                        <tr key={t.markerName}>
                          <td>
                            <strong>{t.markerName}</strong>
                          </td>
                          <td>
                            {t.previousValue !== null && t.previousValue !== undefined
                              ? `${t.previousValue} ${t.unit}`.trim()
                              : "—"}
                          </td>
                          <td>{`${t.currentValue} ${t.unit}`.trim()}</td>
                          <td>
                            <span className={`pill pill-${t.direction}`}>
                              {t.direction === "up"
                                ? "↑ UP"
                                : t.direction === "down"
                                ? "↓ DOWN"
                                : t.direction.toUpperCase()}
                            </span>
                          </td>
                          <td>{t.clinicalSignificance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {markers.length > 0 && item.markerTrends?.length === 0 && (
                <div style={{ marginTop: "14px" }}>
                  <strong>Extracted Markers:</strong>{" "}
                  {markers.map((m) => (
                    <span
                      key={m.name}
                      className={`pill pill-${m.status}`}
                      style={{ marginRight: "6px", marginTop: "4px" }}
                    >
                      {m.name}: {m.value} {m.unit}
                    </span>
                  ))}
                </div>
              )}

              {meds.length > 0 && (
                <div style={{ marginTop: "14px" }}>
                  <strong style={{ fontSize: "0.92rem" }}>Prescribed Medications Detected:</strong>
                  <ul style={{ paddingLeft: "18px", marginTop: "4px", fontSize: "0.9rem" }}>
                    {meds.map((med, i) => (
                      <li key={`${med.name}-${i}`}>
                        <strong>{med.name}</strong> — {med.dosage} · {med.frequency} ({med.duration})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid-2" style={{ marginTop: "16px" }}>
                <div className="placeholder-box" style={{ color: "var(--text)" }}>
                  <strong>Possible Conditions (Decision Support):</strong>
                  <ul style={{ marginTop: "6px", paddingLeft: "18px" }}>
                    {(item.possibleConditions || []).map((c, idx) => (
                      <li key={`${c.condition}-${idx}`} style={{ marginBottom: "6px" }}>
                        <strong>{c.condition}</strong> ({c.confidence}) — {c.reasoning}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="placeholder-box" style={{ color: "var(--text)" }}>
                  <strong>Where to Focus Next:</strong>
                  <ul style={{ marginTop: "6px", paddingLeft: "18px" }}>
                    {(item.recommendedFocusAreas || []).map((area, idx) => (
                      <li key={idx} style={{ marginBottom: "6px" }}>
                        {area}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div style={{ marginTop: "16px", borderTop: "1px solid var(--border)", paddingTop: "14px" }}>
                <div className="form-group" style={{ marginBottom: "10px" }}>
                  <label htmlFor={`notes-${item._id}`}>Doctor Consultation Notes</label>
                  <textarea
                    id={`notes-${item._id}`}
                    className="input"
                    rows={2}
                    placeholder="Add clinical impression or treatment plan..."
                    value={notesById[item._id] ?? item.doctorNotes ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                  />
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  {item.doctorStatus !== "reviewed" ? (
                    <button
                      type="button"
                      className="btn"
                      disabled={updatingId === item._id}
                      onClick={() => handleReviewUpdate(item._id, "reviewed")}
                    >
                      {updatingId === item._id ? "Saving..." : "Save Notes & Mark Reviewed"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={updatingId === item._id}
                      onClick={() => handleReviewUpdate(item._id, "pending_review")}
                    >
                      Reopen as Pending
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
