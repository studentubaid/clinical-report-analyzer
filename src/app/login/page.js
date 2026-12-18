"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { setTabSession } from "@/lib/clientAuth";

function LoginForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/login")
      ? rawNext
      : "";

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
        setLoading(false);
        return;
      }

      // Store token + user in this tab's sessionStorage for multi-tab isolation
      setTabSession(data.token, data.user);

      const defaultByRole =
        data.user.role === "admin"
          ? "/admin"
          : data.user.role === "doctor"
          ? "/doctor"
          : "/nurse";

      // Hard navigation bypasses any stale Next.js prefetch redirect cached before login
      window.location.assign(safeNext || defaultByRole);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function fillCredentials(u, p) {
    setUsername(u);
    setPassword(p);
    setError("");
  }

  return (
    <div style={{ maxWidth: "420px", margin: "40px auto" }}>
      <section className="card">
        <span className="badge" style={{ marginBottom: "12px" }}>
          Staff Sign In
        </span>
        <h1 className="page-title" style={{ fontSize: "1.35rem" }}>
          ClinicalPulse AI
        </h1>
        <p className="card-muted" style={{ marginBottom: "20px" }}>
          New Nurse and Doctor accounts are created by your Clinic Admin.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="input"
              type="text"
              required
              autoComplete="username"
              placeholder="nurse1, doctor1, or admin"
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

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn" style={{ width: "100%" }} disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div
          style={{
            marginTop: "20px",
            paddingTop: "16px",
            borderTop: "1px solid var(--border)",
          }}
        >
          <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: "8px" }}>
            Quick-fill starter accounts:
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillCredentials("nurse1", "nurse123")}
            >
              Nurse
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillCredentials("doctor1", "doctor123")}
            >
              Doctor
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillCredentials("admin", "admin123")}
            >
              Admin
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
