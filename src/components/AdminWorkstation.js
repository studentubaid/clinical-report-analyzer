"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/clientAuth";

export default function AdminWorkstation({ initialUser }) {
  const [user, setUser] = useState(initialUser);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("nurse");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");

  async function loadAdminData() {
    try {
      const [meRes, res] = await Promise.all([
        authFetch("/api/auth/me?role=admin"),
        authFetch("/api/admin/users"),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user) setUser(me.user);
      }
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
        setStats(data.stats || null);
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
      const res = await authFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, fullName, role, department, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not create staff account." });
      } else {
        setFeedback({
          type: "success",
          text: `Added ${data.user.fullName} (@${data.user.username})`,
        });
        setUsername("");
        setFullName("");
        setRole("nurse");
        setDepartment("");
        setPassword("");
        setShowAddModal(false);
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
    const res = await authFetch(`/api/admin/users/${staff._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !staff.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "Update failed." });
    } else {
      await loadAdminData();
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!resetTarget) return;

    const res = await authFetch(`/api/admin/users/${resetTarget._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: resetPasswordVal }),
    });
    const data = await res.json();

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "Password reset failed." });
    } else {
      setFeedback({
        type: "success",
        text: `Updated password for @${data.user.username}.`,
      });
      setResetTarget(null);
      setResetPasswordVal("");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Staff Management</h1>
          <p className="page-subtitle">
            Only Admins can add Nurse and Doctor accounts · Signed in as {user?.fullName}
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFeedback(null);
            setShowAddModal(true);
          }}
        >
          + Add Staff User
        </button>
      </div>

      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "12px",
            marginBottom: "22px",
          }}
        >
          {[
            { label: "Active Nurses", value: stats.activeNurses },
            { label: "Active Doctors", value: stats.activeDoctors },
            { label: "Patients", value: stats.totalPatients },
            { label: "Reports", value: stats.totalReports },
            { label: "Pending", value: stats.pendingSummaries },
            { label: "Reviewed", value: stats.reviewedSummaries },
          ].map((stat) => (
            <div key={stat.label} className="card" style={{ padding: "14px 16px" }}>
              <div className="card-muted" style={{ fontSize: "0.78rem" }}>
                {stat.label}
              </div>
              <div style={{ fontSize: "1.35rem", fontWeight: 700, marginTop: "2px" }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
          {feedback.text}
        </div>
      )}

      <section className="card" style={{ overflowX: "auto" }}>
        {loading ? (
          <div className="card-muted">Loading staff directory...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Password</th>
              </tr>
            </thead>
            <tbody>
              {users.map((staff) => (
                <tr key={staff._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{staff.fullName}</div>
                    <div className="card-muted" style={{ fontSize: "0.8rem" }}>
                      @{staff.username}
                      {staff.department ? ` · ${staff.department}` : ""}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        staff.role === "doctor"
                          ? ""
                          : staff.role === "admin"
                          ? "badge-amber"
                          : "badge-muted"
                      }`}
                    >
                      {staff.role.charAt(0).toUpperCase() + staff.role.slice(1)}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="switch"
                      disabled={staff._id === user?._id}
                      onClick={() => handleToggleActive(staff)}
                      title={staff._id === user?._id ? "Cannot disable your own admin account" : ""}
                    >
                      <span className={`switch-track ${staff.isActive ? "switch-track-on" : ""}`}>
                        <span className="switch-thumb" />
                      </span>
                      <span>{staff.isActive ? "Active" : "Disabled"}</span>
                    </button>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setResetTarget(staff);
                        setResetPasswordVal("");
                      }}
                    >
                      Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Add Staff User Modal */}
      {showAddModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="modal-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                Add Staff User
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowAddModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label htmlFor="add-fullname">Full Name *</label>
                <input
                  id="add-fullname"
                  className="input"
                  type="text"
                  required
                  placeholder="e.g. Dr. Omar Raza or Nurse Hina"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="grid-2" style={{ gap: "10px" }}>
                <div className="form-group">
                  <label htmlFor="add-username">Username *</label>
                  <input
                    id="add-username"
                    className="input"
                    type="text"
                    required
                    placeholder="e.g. doctor2"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="add-role">Role *</label>
                  <select
                    id="add-role"
                    className="input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="nurse">Nurse</option>
                    <option value="doctor">Doctor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="add-dept">Department</label>
                <input
                  id="add-dept"
                  className="input"
                  type="text"
                  placeholder="e.g. Reception / Internal Medicine"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="add-password">Initial Password * (min 6 chars)</label>
                <input
                  id="add-password"
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm" disabled={creating}>
                  {creating ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetTarget(null);
          }}
        >
          <div className="modal-card">
            <h2 className="card-title" style={{ marginBottom: "6px" }}>
              Reset Password
            </h2>
            <p className="card-muted" style={{ marginBottom: "14px" }}>
              Set a new password for <strong>{resetTarget.fullName}</strong> (@{resetTarget.username}).
            </p>
            <form onSubmit={handleResetPassword}>
              <div className="form-group">
                <label htmlFor="reset-pw">New Password (min 6 chars)</label>
                <input
                  id="reset-pw"
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm">
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
