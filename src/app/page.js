import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="hero">
        <span className="badge">Role-Based Clinical Decision Support</span>
        <h1>Clinical Report Analyzer &amp; Doctor Summary System</h1>
        <p>
          Nurses at the reception counter upload medical reports and prescription images. The AI
          backend extracts biomarkers, compares them against the patient&apos;s past reports, flags
          concerning trends, and routes summaries straight to the doctor&apos;s workstation.
        </p>

        <div className="status-row">
          <Link href="/login" className="btn">
            Staff Sign In
          </Link>
          <Link href="/nurse" className="btn btn-secondary">
            Nurse Counter
          </Link>
          <Link href="/doctor" className="btn btn-secondary">
            Doctor Workstation
          </Link>
          <Link href="/admin" className="btn btn-secondary">
            Admin Panel
          </Link>
          <a href="/api/health" target="_blank" rel="noreferrer" className="code-pill">
            GET /api/health
          </a>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <span className="badge">Reception Role</span>
          <h2>Nurse Counter Portal</h2>
          <p>
            Search or register patients by MRN, upload lab reports or prescription images, and run
            AI trend analysis to send summaries to the doctor.
          </p>
          <Link href="/nurse" className="btn">
            Open /nurse
          </Link>
        </div>

        <div className="card">
          <span className="badge badge-amber">Physician Role</span>
          <h2>Doctor Workstation Queue</h2>
          <p>
            Search patient summaries by MRN, review abnormal markers and longitudinal changes across
            visits, inspect suggested focus areas, and record clinical notes.
          </p>
          <Link href="/doctor" className="btn">
            Open /doctor
          </Link>
        </div>

        <div className="card">
          <span className="badge badge-blue">Administrator Role</span>
          <h2>Clinic Admin Panel</h2>
          <p>
            Create and manage Nurse and Doctor accounts, activate or deactivate staff access, reset
            passwords, and monitor clinic summary volume.
          </p>
          <Link href="/admin" className="btn">
            Open /admin
          </Link>
        </div>
      </section>
    </div>
  );
}
