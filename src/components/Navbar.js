"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authFetch, clearTabToken, getTabUser } from "@/lib/clientAuth";

function getRoleHintFromPath(pathname) {
  if (pathname.startsWith("/nurse")) return "nurse";
  if (pathname.startsWith("/doctor")) return "doctor";
  if (pathname.startsWith("/admin")) return "admin";
  return "";
}

export default function Navbar() {
  const pathname = usePathname();
  const menuRef = useRef(null);

  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwFeedback, setPwFeedback] = useState(null);

  useEffect(() => {
    let active = true;

    function syncUser() {
      const tabUser = getTabUser();
      if (tabUser && active) {
        setUser(tabUser);
        if (!pathname.startsWith("/login")) {
          return;
        }
      }

      const roleHint = getRoleHintFromPath(pathname);
      const url = roleHint ? `/api/auth/me?role=${roleHint}` : "/api/auth/me";
      authFetch(url)
        .then((res) => (res.ok ? res.json() : { user: null }))
        .then((data) => {
          if (active) {
            setUser(data.user || null);
            if (!data.user && tabUser) {
              clearTabToken();
            }
          }
        })
        .catch(() => {
          if (active) setUser(null);
        });
    }

    syncUser();
    setMenuOpen(false);
    window.addEventListener("clinical-auth-changed", syncUser);
    return () => {
      active = false;
      window.removeEventListener("clinical-auth-changed", syncUser);
    };
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleLogout() {
    setMenuOpen(false);
    const roleToClear = user?.role;
    clearTabToken();
    setUser(null);
    await authFetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: roleToClear }),
    });
    window.location.assign("/login");
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwFeedback(null);

    if (newPassword !== confirmPassword) {
      setPwFeedback({ type: "error", text: "New passwords do not match." });
      return;
    }

    setPwLoading(true);
    try {
      const res = await authFetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPwFeedback({ type: "error", text: data.error || "Could not update password." });
      } else {
        setPwFeedback({ type: "success", text: "Password updated successfully." });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setPwFeedback({ type: "error", text: err.message });
    } finally {
      setPwLoading(false);
    }
  }

  const roleLabel =
    user?.role === "doctor" ? "Doctor" : user?.role === "nurse" ? "Nurse" : "Admin";

  return (
    <>
      <header className="navbar">
        <div className="container nav-inner">
          <Link href="/" className="brand">
            <span className="brand-dot" />
            ClinicalPulse AI
          </Link>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <Link
              href="/nurse"
              prefetch={false}
              className={`nav-tab ${pathname.startsWith("/nurse") ? "nav-tab-active" : ""}`}
            >
              Nurse Counter
            </Link>
            <Link
              href="/doctor"
              prefetch={false}
              className={`nav-tab ${pathname.startsWith("/doctor") ? "nav-tab-active" : ""}`}
            >
              Doctor Queue
            </Link>
            <Link
              href="/admin"
              prefetch={false}
              className={`nav-tab ${pathname.startsWith("/admin") ? "nav-tab-active" : ""}`}
            >
              Admin
            </Link>
          </nav>

          {user ? (
            <div className="nav-user-area" ref={menuRef}>
              <span className="user-pill">
                {user.fullName} · {roleLabel}
              </span>

              <button
                type="button"
                className="icon-btn"
                aria-label="Account actions"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                &#8942;
              </button>

              {menuOpen && (
                <div className="dropdown-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setPwFeedback(null);
                      setPwOpen(true);
                    }}
                  >
                    Change Password
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item dropdown-item-danger"
                    onClick={handleLogout}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn btn-sm">
              Sign In
            </Link>
          )}
        </div>
      </header>

      {pwOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPwOpen(false);
          }}
        >
          <div className="modal-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                Change Password
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => setPwOpen(false)}
              >
                &times;
              </button>
            </div>
            <p className="card-muted" style={{ marginBottom: "16px" }}>
              Updating password for <strong>@{user?.username}</strong>.
            </p>

            <form onSubmit={handleChangePassword}>
              <div className="form-group">
                <label htmlFor="curr-pw">Current Password</label>
                <input
                  id="curr-pw"
                  className="input"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-pw">New Password (min 6 chars)</label>
                <input
                  id="new-pw"
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirm-pw">Confirm New Password</label>
                <input
                  id="confirm-pw"
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {pwFeedback && (
                <div
                  className={`alert ${
                    pwFeedback.type === "error" ? "alert-error" : "alert-success"
                  }`}
                >
                  {pwFeedback.text}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setPwOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm" disabled={pwLoading}>
                  {pwLoading ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
