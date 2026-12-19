/**
 * Normalizes a Pakistani CNIC (13 digits, with or without dashes).
 * Returns { digits, formatted, isValid }.
 */
export function normalizeCnic(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length !== 13) {
    return {
      digits,
      formatted: String(raw || "").trim(),
      isValid: false,
    };
  }

  const formatted = `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
  return {
    digits,
    formatted,
    isValid: true,
  };
}

/**
 * Formats partial or complete CNIC input as XXXXX-XXXXXXX-X for friendly form typing.
 */
export function formatCnicInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "").slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}
