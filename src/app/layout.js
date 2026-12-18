import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "ClinicalPulse AI | Report Analyzer & Doctor Summary",
  description:
    "Minimalist clinical decision support system for uploading patient reports and delivering longitudinal AI summaries to physicians.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <Navbar />
        <main className="container main-content" style={{ flex: 1, width: "100%" }}>
          {children}
        </main>
        <footer className="footer-disclaimer">
          Clinical Decision Support Prototype — AI highlights &amp; suggested focus areas assist
          licensed clinicians and do not replace medical judgment.
        </footer>
      </body>
    </html>
  );
}
