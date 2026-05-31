import type { Unit } from "@/models/dosage";
import {
  parsePrescriptionLabel,
  type ParsedPrescriptionLabel,
} from "@/utils/prescriptionLabelParser";
import * as ImagePicker from "expo-image-picker";
import { recognizeText } from "expo-ocr-kit";
import { Platform } from "react-native";

export type { ParsedPrescriptionLabel };

/**
 * Result of a successful prescription label scan.
 */
export type PrescriptionOcrScanResult = ParsedPrescriptionLabel;

/**
 * Error codes returned by {@link scanPrescriptionLabel}.
 */
export type PrescriptionOcrErrorCode =
  | "unsupported_platform"
  | "permission_denied"
  | "cancelled"
  | "no_image"
  | "no_text"
  | "ocr_failed";

export class PrescriptionOcrError extends Error {
  readonly code: PrescriptionOcrErrorCode;

  constructor(code: PrescriptionOcrErrorCode, message: string) {
    super(message);
    this.name = "PrescriptionOcrError";
    this.code = code;
  }
}

/**
 * Whether on-device OCR is available on this runtime (native iOS/Android only).
 */
export function isPrescriptionOcrAvailable(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

/**
 * Requests camera permission for label capture.
 *
 * @returns `true` when the user granted camera access.
 */
export async function ensurePrescriptionCameraPermission(): Promise<boolean> {
  const { status: existing } = await ImagePicker.getCameraPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  return status === "granted";
}

/**
 * Captures a prescription label photo and runs on-device OCR (ML Kit / Vision).
 *
 * @returns Parsed label fields for the dose create form.
 * @throws {PrescriptionOcrError} When the platform, permissions, capture, or OCR fails.
 * @remarks Requires a development build or EAS build; not supported in Expo Go or web.
 */
export async function scanPrescriptionLabel(): Promise<PrescriptionOcrScanResult> {
  if (!isPrescriptionOcrAvailable()) {
    throw new PrescriptionOcrError(
      "unsupported_platform",
      "Prescription scanning is only available on iOS and Android."
    );
  }

  const hasPermission = await ensurePrescriptionCameraPermission();
  if (!hasPermission) {
    throw new PrescriptionOcrError(
      "permission_denied",
      "Camera permission is required to scan a prescription label."
    );
  }

  const pickResult = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.85,
    exif: true,
  });

  if (pickResult.canceled) {
    throw new PrescriptionOcrError("cancelled", "Scan cancelled.");
  }

  const uri = pickResult.assets?.[0]?.uri;
  if (!uri) {
    throw new PrescriptionOcrError("no_image", "No image was captured.");
  }

  let ocrText: string;
  try {
    const ocrResult = await recognizeText(uri);
    ocrText = ocrResult.text?.trim() ?? "";
  } catch {
    throw new PrescriptionOcrError(
      "ocr_failed",
      "Could not read text from the label. Try better lighting and a steady photo."
    );
  }

  if (!ocrText) {
    throw new PrescriptionOcrError(
      "no_text",
      "No text was detected on the label. Try a closer, well-lit photo."
    );
  }

  return parsePrescriptionLabel(ocrText);
}

/**
 * Applies parsed OCR fields to dose-create form setters.
 *
 * @param parsed - Output from {@link scanPrescriptionLabel}.
 * @param apply - Callbacks that update React state on the create screen.
 */
export function applyParsedPrescriptionToForm(
  parsed: ParsedPrescriptionLabel,
  apply: {
    setName: (v: string) => void;
    setDosageAmount: (v: string) => void;
    setUnit: (v: Unit | null) => void;
    setFrequencyDays: (v: string) => void;
    setSelectedMedicationId: (v: string) => void;
    createNewMedicationId: string;
  }
): { fieldsApplied: string[] } {
  const fieldsApplied: string[] = [];

  if (parsed.medicationName) {
    apply.setName(parsed.medicationName);
    apply.setSelectedMedicationId(apply.createNewMedicationId);
    fieldsApplied.push("medication name");
  }
  if (parsed.amount != null) {
    apply.setDosageAmount(String(parsed.amount));
    fieldsApplied.push("dosage amount");
  }
  if (parsed.unit) {
    apply.setUnit(parsed.unit);
    fieldsApplied.push("unit");
  }
  if (parsed.frequencyDays != null) {
    apply.setFrequencyDays(String(parsed.frequencyDays));
    fieldsApplied.push("frequency");
  }

  return { fieldsApplied };
}
