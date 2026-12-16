"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("nurse");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { fullName, username, role, department, password }
          : { username, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || (mode === "signup" ? "Sign up failed." : "Sign in failed."));
        return;
      }

      const defaultByRole =
        data.user.role === "admin"
          ? "/admin"
          : data.user.role === "doctor"
          ? "/doctor"
          : "/nurse";

      router.push(nextPath || defaultByRole);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillCredentials(u, p) {
    setMode("login");
    setUsername(u);
    setPassword(p);
    setError("");
  }

  return (
    <div style={{ maxWidth: "500px", margin: "24px auto" }}>
      <section className="card">
        <span className="badge">Staff Portal Authentication</span>
        <h2>{mode === "login" ? "Sign In to ClinicalPulse AI" : "Create Staff Account"}</h2>
        <p>
          {mode === "login"
            ? "Sign in with your Nurse, Doctor, or Admin credentials."
            : "Register a new Nurse or Doctor account to start using the clinical portal."}
        </p>

        <div style={{ display: "flex", gap: "10px", marginBottom: "18px" }}>
          <button
            type="button"
            className={`btn ${mode === "login" ? "" : "btn-secondary"}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === "signup" ? "" : "btn-secondary"}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Sign Up (New Staff)
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <>
              <div className="form-group">
                <label htmlFor="full-name">Full Name *</label>
                <input
                  id="full-name"
                  className="input"
                  type="text"
                  required
                  placeholder="e.g. Dr. Ali Hassan or Nurse Sana"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="grid-2" style={{ gap: "12px" }}>
                <div className="form-group">
                  <label htmlFor="role">Role *</label>
                  <select
                    id="role"
                    className="input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="nurse">Nurse (Counter)</option>
                    <option value="doctor">Doctor (Physician)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="department">Department (optional)</label>
                  <input
                    id="department"
                    className="input"
                    type="text"
                    placeholder="e.g. OPD / Medicine"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="username">Username *</label>
            <input
              id="username"
              className="input"
              type="text"
              required
              autoComplete="username"
              placeholder={mode === "signup" ? "e.g. dr_ali (letters/numbers)" : "e.g. nurse1, doctor1, or admin"}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              Password * {mode === "signup" ? "(min 6 characters)" : ""}
            </label>
            <input
              id="password"
              className="input"
              type="password"
              required
              minLength={mode === "signup" ? 6 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div
              style={{
                marginBottom: "14px",
                padding: "10px 12px",
                borderRadius: "8px",
                background: "var(--danger-soft)",
                color: "var(--danger)",
                fontSize: "0.9rem",
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn" style={{ width: "100%" }} disabled={loading}>
            {loading
              ? mode === "signup"
                ? "Creating Account..."
                : "Signing In..."
              : mode === "signup"
              ? "Create Account & Enter Portal"
              : "Sign In"}
          </button>
        </form>

        <div className="placeholder-box" style={{ marginTop: "20px" }}>
          <strong>Starter Demo Accounts (Click to Autofill Sign In):</strong>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: "0.82rem", padding: "6px 10px" }}
              onClick={() => fillCredentials("nurse1", "nurse123")}
            >
              Nurse (nurse1)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: "0.82rem", padding: "6px 10px" }}
              onClick={() => fillCredentials("doctor1", "doctor123")}
            >
              Doctor (doctor1)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: "0.82rem", padding: "6px 10px" }}
              onClick={() => fillCredentials("admin", "admin123")}
            >
              Admin (admin)
            </button>
          </div>
          <div style={{ marginTop: "8px", fontSize: "0.8rem" }}>
            Passwords: <span className="code-pill">nurse123</span> ·{" "}
            <span className="code-pill">doctor123</span> ·{" "}
            <span className="code-pill">admin123</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card">Loading authentication form...</div>}>
      <AuthForm />
    </Suspense>
  );
}
