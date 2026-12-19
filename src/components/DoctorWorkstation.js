"use client";

import { useEffect, useState } from "react";
import { authFetch, getTabUser } from "@/lib/clientAuth";

export default function DoctorWorkstation({ initialUser }) {
  const [user, setUser] = useState(() => getTabUser() || initialUser);
  const [summaries, setSummaries] = useState([]);
  const [filter, setFilter] = useState("pending_review");
  const [mrnInput, setMrnInput] = useState("");
  const [activeMrn, setActiveMrn] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState({});
  const [notesById, setNotesById] = useState({});
  const [updatingId, setUpdatingId] = useState("");

  async function fetchSummaries(statusFilter = filter, searchFilter = activeMrn) {
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      if (searchFilter.trim()) {
        params.set("q", searchFilter.trim());
      }

      const res = await authFetch(`/api/summaries?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setSummaries(data.summaries || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const tabUser = getTabUser();
    if (tabUser) setUser(tabUser);
  }, []);

  useEffect(() => {
    fetchSummaries(filter, activeMrn);
    const interval = setInterval(() => fetchSummaries(filter, activeMrn), 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, activeMrn]);

  function toggleExpand(id) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleTabChange(nextFilter) {
    setFilter(nextFilter);
    setExpandedIds({});
  }

  function handleMrnSearch(e) {
    e.preventDefault();
    setLoading(true);
    setExpandedIds({});
    setActiveMrn(mrnInput.trim());
  }

  function handleClearMrn() {
    setMrnInput("");
    setActiveMrn("");
    setExpandedIds({});
    setLoading(true);
  }

  async function handleReviewUpdate(id, nextStatus) {
    setUpdatingId(id);
    try {
      const res = await authFetch(`/api/summaries/${id}`, {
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
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Queue</h1>
          <p className="page-subtitle">
            {user?.fullName} · Click any patient row to expand full clinical details
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => fetchSummaries(filter, activeMrn)}
        >
          Refresh
        </button>
      </div>

      {/* Minimalist Filter + MRN Search Row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div className="segment-group">
          {[
            { key: "pending_review", label: "Pending" },
            { key: "reviewed", label: "Reviewed" },
            { key: "all", label: "All" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`segment-btn ${filter === tab.key ? "segment-btn-active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleMrnSearch} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <input
            className="input"
            type="text"
            placeholder="Search MRN or CNIC..."
            style={{ width: "240px" }}
            value={mrnInput}
            onChange={(e) => setMrnInput(e.target.value)}
          />
          <button type="submit" className="btn btn-outline btn-sm">
            Search
          </button>
          {activeMrn && (
            <button type="button" className="btn btn-outline btn-sm" onClick={handleClearMrn}>
              Clear
            </button>
          )}
        </form>
      </div>

      {loading && <div className="card card-muted">Loading patient summaries...</div>}

      {!loading && summaries.length === 0 && (
        <div className="card">
          <h2 className="card-title">
            {activeMrn ? `No summaries found for "${activeMrn}"` : "No cases in this queue"}
          </h2>
          <p className="card-muted">
            {activeMrn
              ? "Try clearing the MRN / CNIC filter or switching to All."
              : "Analyzed reports uploaded by nurses will appear here automatically."}
          </p>
        </div>
      )}

      {!loading && summaries.length > 0 && (
        <div className="queue-list">
          {summaries.map((item) => {
            const patient = item.patientId;
            const latestReport = item.sourceReportIds?.[0];
            const meds = latestReport?.prescribedMedications || [];
            const isOpen = Boolean(expandedIds[item._id]);
            const markerCount = item.concerningMarkers?.length || 0;

            return (
              <article key={item._id} className="queue-item">
                {/* Compact List Row — Click Anywhere to Expand/Collapse */}
                <button
                  type="button"
                  className={`queue-row ${isOpen ? "queue-row-open" : ""}`}
                  aria-expanded={isOpen}
                  onClick={() => toggleExpand(item._id)}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "0.98rem", color: "var(--text)" }}>
                        {patient?.mrn || "MRN"} · {patient?.fullName || "Unknown Patient"}
                      </strong>
                      {patient?.cnic && (
                        <span className="code-pill" style={{ fontSize: "0.76rem" }}>
                          CNIC: {patient.cnic}
                        </span>
                      )}
                      {latestReport?.externalMrn && (
                        <span className="code-pill" style={{ fontSize: "0.76rem" }}>
                          Lab MRN: {latestReport.externalMrn}
                        </span>
                      )}
                      {patient?.age ? (
                        <span className="card-muted" style={{ fontSize: "0.82rem" }}>
                          ({patient.age}y)
                        </span>
                      ) : null}
                    </div>
                    <div
                      className="card-muted"
                      style={{
                        fontSize: "0.82rem",
                        marginTop: "3px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {new Date(item.createdAt).toLocaleString()}
                      {latestReport?.uploadedBy ? ` · ${latestReport.uploadedBy}` : ""}
                      {markerCount > 0 ? ` · ${markerCount} flagged marker(s)` : " · No abnormal markers"}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                    <span className={urgencyBadgeClass(item.urgencyLevel)}>
                      {item.urgencyLevel.charAt(0).toUpperCase() + item.urgencyLevel.slice(1)}
                    </span>
                    <span
                      className={`badge ${
                        item.doctorStatus === "reviewed" ? "badge-muted" : ""
                      }`}
                    >
                      {item.doctorStatus === "reviewed" ? "Reviewed" : "Pending"}
                    </span>
                    <span className="queue-chevron" aria-hidden="true">
                      &#9662;
                    </span>
                  </div>
                </button>

                {/* Expandable Clinical Details */}
                {isOpen && (
                  <div className="queue-details">
                    <p style={{ fontSize: "0.95rem", marginBottom: "14px" }}>{item.triageSummary}</p>

                    {item.concerningMarkers?.length > 0 && (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "16px" }}>
                        {item.concerningMarkers.map((m) => (
                          <span key={m} className="badge badge-danger">
                            {m}
                          </span>
                        ))}
                      </div>
                    )}

                    {(item.possibleConditions?.length > 0 || item.recommendedFocusAreas?.length > 0) && (
                      <div
                        className="grid-2"
                        style={{
                          gap: "16px",
                          marginBottom: "18px",
                          padding: "14px 16px",
                          borderRadius: "12px",
                          background: "var(--bg)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        {item.possibleConditions?.length > 0 && (
                          <div>
                            <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: "6px" }}>
                              Possible Considerations
                            </div>
                            <ul style={{ paddingLeft: "18px", fontSize: "0.88rem", color: "var(--muted)" }}>
                              {item.possibleConditions.map((c, idx) => (
                                <li key={`${c.condition}-${idx}`} style={{ marginBottom: "4px" }}>
                                  <strong style={{ color: "var(--text)" }}>{c.condition}</strong> —{" "}
                                  {c.reasoning}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {item.recommendedFocusAreas?.length > 0 && (
                          <div>
                            <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: "6px" }}>
                              Focus Areas
                            </div>
                            <ul style={{ paddingLeft: "18px", fontSize: "0.88rem", color: "var(--muted)" }}>
                              {item.recommendedFocusAreas.map((area, idx) => (
                                <li key={idx} style={{ marginBottom: "4px" }}>
                                  {area}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {item.markerTrends?.length > 0 && (
                      <div style={{ marginBottom: "16px", overflowX: "auto" }}>
                        <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: "6px" }}>
                          Biomarker Trend
                        </div>
                        <table className="table">
                          <tbody>
                            {item.markerTrends.map((t) => (
                              <tr key={t.markerName}>
                                <td style={{ fontWeight: 500 }}>{t.markerName}</td>
                                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                  {t.previousValue !== null && t.previousValue !== undefined
                                    ? `${t.previousValue} → ${t.currentValue} ${t.unit}`.trim()
                                    : `${t.currentValue} ${t.unit}`.trim()}
                                </td>
                                <td style={{ width: "44px", textAlign: "right" }}>
                                  <span className={`trend-chip trend-${t.direction}`}>
                                    {t.direction === "up"
                                      ? "↑"
                                      : t.direction === "down"
                                      ? "↓"
                                      : t.direction === "new"
                                      ? "NEW"
                                      : "—"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {meds.length > 0 && (
                      <div style={{ marginBottom: "16px" }}>
                        <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: "4px" }}>
                          Medications
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          {meds.map((med, i) => (
                            <span key={`${med.name}-${i}`} className="badge badge-muted">
                              {med.name} {med.dosage} {med.frequency}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        alignItems: "center",
                        flexWrap: "wrap",
                        paddingTop: "14px",
                        borderTop: "1px solid var(--border)",
                      }}
                    >
                      <input
                        className="input"
                        style={{ flex: 1, minWidth: "220px" }}
                        type="text"
                        placeholder="Add consultation note..."
                        value={notesById[item._id] ?? item.doctorNotes ?? ""}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [item._id]: e.target.value }))
                        }
                      />
                      {item.doctorStatus !== "reviewed" ? (
                        <button
                          type="button"
                          className="btn"
                          disabled={updatingId === item._id}
                          onClick={() => handleReviewUpdate(item._id, "reviewed")}
                        >
                          {updatingId === item._id ? "Saving..." : "Mark Reviewed"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={updatingId === item._id}
                          onClick={() => handleReviewUpdate(item._id, "pending_review")}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
