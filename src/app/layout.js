import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "ClinicalPulse AI | Report Analyzer & Doctor Summary",
  description:
    "Clinical decision support system for uploading patient reports and delivering longitudinal AI summaries to physicians.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navbar />

        <div className="disclaimer-bar">
          <div className="container">
            Clinical Decision Support Prototype — AI highlights &amp; suggested focus areas assist
            licensed clinicians and do not replace medical judgment.
          </div>
        </div>

        <main className="container main-content">{children}</main>
      </body>
    </html>
  );
}
