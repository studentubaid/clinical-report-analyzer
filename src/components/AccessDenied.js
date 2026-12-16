import Link from "next/link";

export default function AccessDenied({ user, requiredRole }) {
  const homeByRole =
    user?.role === "nurse" ? "/nurse" : user?.role === "doctor" ? "/doctor" : "/admin";

  return (
    <div className="card" style={{ maxWidth: "560px", margin: "40px auto" }}>
      <span className="badge badge-danger">Access Restricted</span>
      <h2>Role Permission Required</h2>
      <p>
        You are currently signed in as <strong>{user?.fullName}</strong> (role:{" "}
        <span className="code-pill">{user?.role}</span>), but this workstation requires{" "}
        <strong>{requiredRole}</strong> access.
      </p>
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <Link href={homeByRole} className="btn">
          Go to Your Workstation
        </Link>
        <Link href="/login" className="btn btn-secondary">
          Switch Account
        </Link>
      </div>
    </div>
  );
}
