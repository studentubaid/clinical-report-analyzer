/**
 * Compares extracted biomarkers from the newest report against the patient's
 * previous reports to detect directional changes across visits.
 */
export function normalizeMarkerName(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function toNumeric(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

export function computeMarkerTrends(previousReports = [], currentMarkers = []) {
  // Build a map of the most recent historical value per normalized marker name
  const latestPreviousByMarker = new Map();

  // Reports are sorted newest-first or oldest-first; sort oldest -> newest so latest wins
  const orderedReports = [...previousReports].sort(
    (a, b) => new Date(a.reportDate || a.createdAt) - new Date(b.reportDate || b.createdAt)
  );

  for (const report of orderedReports) {
    for (const marker of report.extractedMarkers || []) {
      const key = normalizeMarkerName(marker.name);
      if (!key) continue;
      latestPreviousByMarker.set(key, {
        ...marker,
        reportDate: report.reportDate || report.createdAt,
      });
    }
  }

  return currentMarkers.map((marker) => {
    const key = normalizeMarkerName(marker.name);
    const prev = latestPreviousByMarker.get(key);

    if (!prev) {
      return {
        markerName: marker.name,
        previousValue: null,
        currentValue: marker.value,
        unit: marker.unit || "",
        direction: "new",
        clinicalSignificance:
          marker.status && marker.status !== "normal"
            ? `First recorded reading (${marker.status.toUpperCase()})`
            : "Baseline reading recorded",
      };
    }

    const prevNum = toNumeric(prev.value);
    const currNum = toNumeric(marker.value);
    let direction = "stable";
    let significance = "Unchanged from prior report";

    if (prevNum !== null && currNum !== null) {
      const diff = Number((currNum - prevNum).toFixed(2));
      const pct = prevNum !== 0 ? Math.abs(diff / prevNum) * 100 : 0;

      if (pct < 2 && diff === 0) {
        direction = "stable";
      } else if (diff > 0) {
        direction = "up";
        significance = `Increased by +${diff}${marker.unit ? ` ${marker.unit}` : ""} (${pct.toFixed(1)}%) since prior report`;
      } else if (diff < 0) {
        direction = "down";
        significance = `Decreased by ${diff}${marker.unit ? ` ${marker.unit}` : ""} (${pct.toFixed(1)}%) since prior report`;
      }
    } else if (String(prev.value) !== String(marker.value)) {
      direction = "up";
      significance = `Changed from "${prev.value}" to "${marker.value}"`;
    }

    if (marker.status && marker.status !== "normal") {
      significance = `${marker.status.toUpperCase()}: ${significance}`;
    }

    return {
      markerName: marker.name,
      previousValue: prev.value,
      currentValue: marker.value,
      unit: marker.unit || prev.unit || "",
      direction,
      clinicalSignificance: significance,
    };
  });
}
