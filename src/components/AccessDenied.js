import Link from "next/link";

export default function AccessDenied({ user, requiredRole }) {
  const homeByRole =
    user?.role === "nurse" ? "/nurse" : user?.role === "doctor" ? "/doctor" : "/admin";

  return (
    <div className="card" style={{ maxWidth: "480px", margin: "48px auto" }}>
      <span className="badge badge-danger" style={{ marginBottom: "12px" }}>
        Access Restricted
      </span>
      <h2 className="card-title">Role Permission Required</h2>
      <p className="card-muted" style={{ marginBottom: "18px" }}>
        Signed in as <strong>{user?.fullName}</strong> ({user?.role}). This page requires{" "}
        <strong>{requiredRole}</strong> access.
      </p>
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <Link href={homeByRole} className="btn btn-sm">
          Open Your Workstation
        </Link>
        <Link href="/login" className="btn btn-outline btn-sm">
          Switch Account
        </Link>
      </div>
    </div>
  );
}
