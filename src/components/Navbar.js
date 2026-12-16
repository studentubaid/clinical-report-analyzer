"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-dot" />
          ClinicalPulse AI
        </Link>

        <nav className="nav-links" style={{ alignItems: "center" }}>
          <Link href="/" style={pathname === "/" ? { color: "var(--primary)", fontWeight: 700 } : {}}>
            Overview
          </Link>
          <Link
            href="/nurse"
            style={pathname.startsWith("/nurse") ? { color: "var(--primary)", fontWeight: 700 } : {}}
          >
            Nurse Counter
          </Link>
          <Link
            href="/doctor"
            style={pathname.startsWith("/doctor") ? { color: "var(--primary)", fontWeight: 700 } : {}}
          >
            Doctor Workstation
          </Link>
          <Link
            href="/admin"
            style={pathname.startsWith("/admin") ? { color: "var(--primary)", fontWeight: 700 } : {}}
          >
            Admin Panel
          </Link>

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginLeft: "8px" }}>
              <span className="code-pill" style={{ fontSize: "0.78rem" }}>
                {user.fullName} ({user.role.toUpperCase()})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ padding: "6px 12px", fontSize: "0.82rem" }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="btn"
              style={{ padding: "6px 14px", fontSize: "0.85rem", color: "#fff" }}
            >
              Sign In / Sign Up
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
