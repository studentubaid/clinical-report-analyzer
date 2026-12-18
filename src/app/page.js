import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      {/* Clinic Hero Header with Image + Actionable Buttons */}
      <section className="hero-banner">
        <img
          src="/images/clinic-hero.jpg"
          alt="Modern minimalist clinic reception and consultation space"
          className="hero-banner-img"
        />
        <div className="hero-banner-overlay" />

        <div className="hero-banner-content">
          <span
            className="badge"
            style={{ background: "rgba(204, 251, 241, 0.92)", color: "#0f766e" }}
          >
            Clinical Decision Support
          </span>
          <h1>Smarter Report Reviews Before the Doctor Even Opens the Chart</h1>
          <p>
            Nurses upload multi-page lab reports and prescriptions at reception. Gemini AI
            highlights concerning markers, tracks changes across visits, and sends a clear summary
            straight to the doctor.
          </p>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/nurse" prefetch={false} className="btn">
              Nurse Counter
            </Link>
            <Link href="/doctor" prefetch={false} className="btn btn-hero-glass">
              Doctor Queue
            </Link>
            <Link href="/admin" prefetch={false} className="btn btn-hero-glass">
              Admin Panel
            </Link>
            <Link href="/login" className="btn btn-hero-glass">
              Staff Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Introduction Section: How This Helps */}
      <section style={{ marginBottom: "36px", textAlign: "center" }}>
        <h2 className="page-title" style={{ marginBottom: "10px" }}>
          How ClinicalPulse AI Helps Your Clinic
        </h2>
        <p className="card-muted" style={{ maxWidth: "700px", margin: "0 auto", fontSize: "0.98rem" }}>
          Physicians spend valuable consultation minutes flipping through multi-page blood panels
          and handwritten prescriptions trying to spot what changed since the patient&apos;s last
          visit. ClinicalPulse AI turns raw scans and PDFs into a structured, longitudinal brief in
          seconds.
        </p>
      </section>

      {/* Workflow Visual Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginBottom: "36px" }}>
        <section className="card">
          <div className="feature-split">
            <img
              src="/images/workflow-nurse.jpg"
              alt="Nurse scanning and uploading patient lab reports at reception"
              className="feature-img"
            />
            <div>
              <span className="badge" style={{ marginBottom: "10px" }}>
                Step 1 · Reception Counter
              </span>
              <h3 className="card-title" style={{ fontSize: "1.25rem", marginBottom: "10px" }}>
                Multi-File Upload &amp; Instant AI Extraction
              </h3>
              <p className="card-muted" style={{ marginBottom: "16px" }}>
                Select or register a patient by MRN, drop multiple lab report images or PDFs at
                once, and let Gemini Vision AI extract biomarkers, prescribed medications, and
                urgency signals automatically.
              </p>
              <Link href="/nurse" prefetch={false} className="btn btn-sm">
                Open Nurse Counter
              </Link>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="feature-split">
            <div>
              <span className="badge badge-amber" style={{ marginBottom: "10px" }}>
                Step 2 · Doctor Consultation
              </span>
              <h3 className="card-title" style={{ fontSize: "1.25rem", marginBottom: "10px" }}>
                Cross-Report Trends &amp; MRN Search
              </h3>
              <p className="card-muted" style={{ marginBottom: "16px" }}>
                Search any patient by MRN or review the live incoming queue. Spot biomarkers moving
                up or down compared with prior visits, review suggested focus areas, and record
                consultation notes in one place.
              </p>
              <Link href="/doctor" prefetch={false} className="btn btn-sm">
                Open Doctor Queue
              </Link>
            </div>
            <img
              src="/images/workflow-doctor.jpg"
              alt="Physician reviewing longitudinal patient biomarker trends on desktop display"
              className="feature-img"
            />
          </div>
        </section>
      </div>

      {/* 3-Pillar Benefits */}
      <section className="grid-3">
        <div className="card">
          <h3 className="card-title">Save Consultation Time</h3>
          <p className="card-muted">
            Doctors read a 2-sentence clinical triage summary and flagged markers instead of scanning
            every raw lab page.
          </p>
        </div>

        <div className="card">
          <h3 className="card-title">Spot Changing Markers Early</h3>
          <p className="card-muted">
            Compares new results against stored patient history to highlight rising HbA1c or
            dropping Hemoglobin across visits.
          </p>
        </div>

        <div className="card">
          <h3 className="card-title">Role-Based Clinic Control</h3>
          <p className="card-muted">
            Only Admins create Nurse and Doctor accounts, while staff can run separate logins across
            browser tabs and update passwords anytime.
          </p>
        </div>
      </section>
    </div>
  );
}
