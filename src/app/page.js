import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="card" style={{ marginBottom: "24px", padding: "32px" }}>
        <span className="badge" style={{ marginBottom: "12px" }}>
          Clinical Decision Support
        </span>
        <h1 className="page-title" style={{ fontSize: "1.75rem", marginBottom: "10px" }}>
          Fast, Clear Report Summaries for Busy Clinics
        </h1>
        <p className="card-muted" style={{ maxWidth: "680px", marginBottom: "20px" }}>
          Nurses upload lab reports and prescriptions at reception. Gemini AI extracts key
          markers, highlights changes across visits, and routes concise action summaries straight to
          the doctor.
        </p>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link href="/login" className="btn">
            Staff Sign In
          </Link>
          <Link href="/nurse" className="btn btn-outline">
            Nurse Counter
          </Link>
          <Link href="/doctor" className="btn btn-outline">
            Doctor Queue
          </Link>
          <Link href="/admin" className="btn btn-outline">
            Admin
          </Link>
        </div>
      </section>

      <section className="grid-3">
        <div className="card">
          <span className="badge" style={{ marginBottom: "10px" }}>
            Nurse
          </span>
          <h2 className="card-title">Upload &amp; Analyze</h2>
          <p className="card-muted" style={{ marginBottom: "16px" }}>
            Select or register a patient, drop a report image or PDF, and send the AI summary.
          </p>
          <Link href="/nurse" className="btn btn-outline btn-sm">
            Open Nurse Counter
          </Link>
        </div>

        <div className="card">
          <span className="badge badge-amber" style={{ marginBottom: "10px" }}>
            Doctor
          </span>
          <h2 className="card-title">Review Trends &amp; MRN</h2>
          <p className="card-muted" style={{ marginBottom: "16px" }}>
            Search by patient MRN, inspect marker changes across visits, and mark cases reviewed.
          </p>
          <Link href="/doctor" className="btn btn-outline btn-sm">
            Open Doctor Queue
          </Link>
        </div>

        <div className="card">
          <span className="badge badge-muted" style={{ marginBottom: "10px" }}>
            Admin
          </span>
          <h2 className="card-title">Manage Staff Access</h2>
          <p className="card-muted" style={{ marginBottom: "16px" }}>
            Only Admins create Nurse and Doctor accounts, reset passwords, and toggle access.
          </p>
          <Link href="/admin" className="btn btn-outline btn-sm">
            Open Admin Panel
          </Link>
        </div>
      </section>
    </div>
  );
}
