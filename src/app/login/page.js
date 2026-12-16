"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Sign in failed.");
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
    setUsername(u);
    setPassword(p);
    setError("");
  }

  return (
    <div style={{ maxWidth: "480px", margin: "24px auto" }}>
      <section className="card">
        <span className="badge">Staff Portal Authentication</span>
        <h2>Sign In to ClinicalPulse AI</h2>
        <p>
          Access is role-protected for <strong>Nurses</strong>, <strong>Doctors</strong>, and{" "}
          <strong>Clinic Admins</strong>.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Staff Username</label>
            <input
              id="username"
              className="input"
              type="text"
              required
              autoComplete="username"
              placeholder="e.g. nurse1, doctor1, or admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              required
              autoComplete="current-password"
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
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="placeholder-box" style={{ marginTop: "20px" }}>
          <strong>Starter Demo Accounts (Click to Autofill):</strong>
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
            <span className="code-pill">admin123</span> (change/manage anytime in Admin Panel)
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card">Loading sign-in form...</div>}>
      <LoginForm />
    </Suspense>
  );
}
