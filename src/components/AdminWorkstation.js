"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function AdminWorkstation({ user }) {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [storageMode, setStorageMode] = useState("demo_file");
  const [loading, setLoading] = useState(true);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("nurse");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [resetPasswords, setResetPasswords] = useState({});

  async function loadAdminData() {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
        setStats(data.stats || null);
        setStorageMode(data.storageMode || "demo_file");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, fullName, role, department, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not create staff user." });
      } else {
        setFeedback({
          type: "success",
          text: `Created ${data.user.role} account "${data.user.username}".`,
        });
        setUsername("");
        setFullName("");
        setRole("nurse");
        setDepartment("");
        setPassword("");
        await loadAdminData();
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(staff) {
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${staff._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !staff.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "Failed to update account status." });
    } else {
      await loadAdminData();
    }
  }

  async function handleResetPassword(staffId) {
    const newPassword = resetPasswords[staffId] || "";
    if (newPassword.length < 6) {
      setFeedback({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }

    const res = await fetch(`/api/admin/users/${staffId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    const data = await res.json();

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "Password reset failed." });
    } else {
      setResetPasswords((prev) => ({ ...prev, [staffId]: "" }));
      setFeedback({ type: "success", text: `Updated password for ${data.user.username}.` });
    }
  }

  return (
    <div>
      <section className="hero">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <span className="badge badge-blue">Admin Panel · Signed in as {user.fullName}</span>
            <h1>Clinic Staff &amp; Operations Management</h1>
            <p>
              Create and manage login accounts for Nurses and Doctors, control access status, and
              monitor clinic activity.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "flex-start", flexWrap: "wrap" }}>
            <span className="badge badge-blue">
              Storage: {storageMode === "mongodb" ? "MongoDB Atlas" : "Local Demo Sandbox"}
            </span>
            <Link href="/nurse" className="btn btn-secondary">
              Open Nurse View
            </Link>
            <Link href="/doctor" className="btn btn-secondary">
              Open Doctor View
            </Link>
          </div>
        </div>

        {stats && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "12px",
              marginTop: "20px",
            }}
          >
            {[
              { label: "Active Nurses", value: stats.activeNurses },
              { label: "Active Doctors", value: stats.activeDoctors },
              { label: "Total Patients", value: stats.totalPatients },
              { label: "Reports Uploaded", value: stats.totalReports },
              { label: "Pending Summaries", value: stats.pendingSummaries },
              { label: "Reviewed Summaries", value: stats.reviewedSummaries },
            ].map((item) => (
              <div key={item.label} className="placeholder-box" style={{ padding: "12px 14px" }}>
                <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{item.label}</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--text)" }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="card">
          <h2>Add Nurse / Doctor Account</h2>
          <p>New staff can sign in immediately at /login using these credentials.</p>

          <form onSubmit={handleCreateUser}>
            <div className="form-group">
              <label htmlFor="staff-fullname">Full Name *</label>
              <input
                id="staff-fullname"
                className="input"
                type="text"
                required
                placeholder="e.g. Dr. Nadia Hussain or Nurse Zara"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label htmlFor="staff-username">Username *</label>
                <input
                  id="staff-username"
                  className="input"
                  type="text"
                  required
                  placeholder="e.g. nurse2 or doctor2"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="staff-role">Role *</label>
                <select
                  id="staff-role"
                  className="input"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="nurse">Nurse (Counter)</option>
                  <option value="doctor">Doctor (Physician)</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label htmlFor="staff-dept">Department</label>
                <input
                  id="staff-dept"
                  className="input"
                  type="text"
                  placeholder="e.g. Reception / Cardiology"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="staff-password">Initial Password * (min 6)</label>
                <input
                  id="staff-password"
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {feedback && (
              <div
                style={{
                  marginBottom: "12px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "0.9rem",
                  background:
                    feedback.type === "error" ? "var(--danger-soft)" : "var(--primary-soft)",
                  color: feedback.type === "error" ? "var(--danger)" : "var(--primary)",
                }}
              >
                {feedback.text}
              </div>
            )}

            <button type="submit" className="btn" disabled={creating}>
              {creating ? "Creating..." : "Create Staff Account"}
            </button>
          </form>
        </section>

        <section className="card" style={{ overflowX: "auto" }}>
          <h2>Staff Directory ({users.length})</h2>
          {loading ? (
            <p>Loading staff accounts...</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Reset Password</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((staff) => (
                  <tr key={staff._id}>
                    <td>
                      <strong>{staff.fullName}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                        @{staff.username}
                        {staff.department ? ` · ${staff.department}` : ""}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          staff.role === "admin"
                            ? "pill-new"
                            : staff.role === "doctor"
                            ? "pill-high"
                            : "pill-normal"
                        }`}
                      >
                        {staff.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${staff.isActive ? "pill-normal" : "pill-critical"}`}>
                        {staff.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <input
                          className="input"
                          type="password"
                          placeholder="New pass"
                          style={{ padding: "5px 8px", fontSize: "0.8rem", width: "100px" }}
                          value={resetPasswords[staff._id] || ""}
                          onChange={(e) =>
                            setResetPasswords((prev) => ({
                              ...prev,
                              [staff._id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: "5px 8px", fontSize: "0.78rem" }}
                          onClick={() => handleResetPassword(staff._id)}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "0.8rem" }}
                        disabled={staff._id === user._id}
                        onClick={() => handleToggleActive(staff)}
                      >
                        {staff.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
