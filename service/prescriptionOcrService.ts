import type { Unit } from "@/models/dosage";
import {
  parsePrescriptionLabel,
  type ParsedPrescriptionLabel,
} from "@/utils/prescriptionLabelParser";
import Constants from "expo-constants";
import { requireOptionalNativeModule } from "expo";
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
 * Whether on-device OCR can run in this build (dev client / release with native module).
 */
export function isPrescriptionOcrAvailable(): boolean {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  if (Constants.appOwnership === "expo") return false;
  return requireOptionalNativeModule("ExpoOcrKit") != null;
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
      Constants.appOwnership === "expo"
        ? "Prescription scanning needs a development build (Expo Go does not include the OCR module)."
        : "Prescription scanning is only available on iOS and Android with a native build."
    );
  }

  const ImagePicker = await import("expo-image-picker");
  const { recognizeText } = await import("expo-ocr-kit");

  const { status: existing } = await ImagePicker.getCameraPermissionsAsync();
  const hasPermission =
    existing === "granted" ||
    (await ImagePicker.requestCameraPermissionsAsync()).status === "granted";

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
