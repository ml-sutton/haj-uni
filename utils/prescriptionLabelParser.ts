import type { Unit } from "@/models/dosage";

/**
 * Fields extracted from prescription label OCR text for the dose create form.
 */
export type ParsedPrescriptionLabel = {
  medicationName: string | null;
  amount: number | null;
  unit: Unit | null;
  frequencyDays: number | null;
  rawText: string;
};

const DOSAGE_PATTERN =
  /(\d+(?:\.\d+)?)\s*(mg|mcg|µg|ug|g|ml|mL|iu|IU|patch(?:es)?)\b/gi;

const UNIT_MAP: Record<string, Unit> = {
  mg: "mg",
  mcg: "mcg",
  µg: "mcg",
  ug: "mcg",
  g: "g",
  ml: "mL",
  iu: "IU",
  patch: "patch",
  patches: "patch",
};

const INSTRUCTION_WORDS = new Set([
  "take",
  "tablet",
  "tablets",
  "capsule",
  "capsules",
  "daily",
  "weekly",
  "once",
  "twice",
  "every",
  "hours",
  "hour",
  "oral",
  "apply",
  "use",
  "directions",
  "dispense",
  "quantity",
  "qty",
  "rx",
  "ref",
  "pharmacy",
  "patient",
  "prescriber",
  "warning",
  "store",
  "keep",
]);

/**
 * Maps OCR unit tokens to app {@link Unit} values.
 *
 * @param token - Raw unit substring from the label.
 * @returns Normalized unit, or `null` if unrecognized.
 */
export function normalizeOcrUnit(token: string): Unit | null {
  const key = token.trim().toLowerCase();
  if (key === "patch" || key === "patches") return "patch";
  return UNIT_MAP[key] ?? null;
}

/**
 * Finds the first dosage strength on the label (e.g. `2 mg`, `100 mcg`).
 *
 * @param text - Full OCR text.
 * @returns Amount and unit, or nulls when no match.
 */
export function extractDosageFromLabel(text: string): { amount: number | null; unit: Unit | null } {
  DOSAGE_PATTERN.lastIndex = 0;
  const match = DOSAGE_PATTERN.exec(text);
  if (!match) return { amount: null, unit: null };
  const amount = parseFloat(match[1]);
  const unit = normalizeOcrUnit(match[2]);
  if (Number.isNaN(amount) || amount <= 0 || !unit) return { amount: null, unit: null };
  return { amount, unit };
}

/**
 * Infers days between doses from common instruction phrases.
 *
 * @param text - Full OCR text (case-insensitive matching).
 * @returns Interval in days, or `null` if unclear.
 */
export function extractFrequencyDaysFromLabel(text: string): number | null {
  const lower = text.toLowerCase();
  const everyDays = lower.match(/every\s+(\d+)\s+days?/);
  if (everyDays) {
    const n = parseInt(everyDays[1], 10);
    return Number.isNaN(n) || n < 1 ? null : n;
  }
  if (/\b(once|one)\s+(a|per)\s+day\b/.test(lower) || /\bdaily\b/.test(lower)) return 1;
  if (/\bweekly\b/.test(lower) || /\bonce\s+(a|per)\s+week\b/.test(lower)) return 7;
  if (/\bfortnight\b/.test(lower) || /\bevery\s+two\s+weeks\b/.test(lower)) return 14;
  return null;
}

/**
 * Picks a medication name line from OCR blocks (first substantive non-instruction line).
 *
 * @param lines - Non-empty trimmed lines from the label.
 * @returns Best-guess drug name, or `null`.
 */
export function extractMedicationNameFromLines(lines: string[]): string | null {
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length < 3) continue;
    if (!/[a-zA-Z]{3,}/.test(trimmed)) continue;
    const words = trimmed.toLowerCase().split(/\s+/);
    const instructionHits = words.filter((w) => INSTRUCTION_WORDS.has(w.replace(/[^a-z]/g, ""))).length;
    if (instructionHits >= Math.max(2, Math.floor(words.length / 2))) continue;
    if (/^\d+(\.\d+)?\s*(mg|mcg|g|ml|iu)\b/i.test(trimmed)) continue;
    const cleaned = trimmed
      .replace(/\b\d+(\.\d+)?\s*(mg|mcg|µg|ug|g|ml|mL|iu|IU)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length >= 3) return cleaned;
    return trimmed;
  }
  return null;
}

/**
 * Parses raw on-device OCR text into form-friendly prescription fields.
 *
 * @param rawText - Full text from {@link recognizeText} or similar.
 * @returns Parsed name, dosage, frequency, and original text.
 * @remarks Heuristic only; user should verify before saving.
 */
export function parsePrescriptionLabel(rawText: string): ParsedPrescriptionLabel {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  const lines = normalized
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const { amount, unit } = extractDosageFromLabel(normalized);
  const medicationName = extractMedicationNameFromLines(lines);
  const frequencyDays = extractFrequencyDaysFromLabel(normalized);

  return {
    medicationName,
    amount,
    unit,
    frequencyDays,
    rawText: normalized,
  };
}
