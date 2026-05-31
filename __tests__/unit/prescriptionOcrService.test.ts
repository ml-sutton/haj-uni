import {
  applyParsedPrescriptionToForm,
  isPrescriptionOcrAvailable,
  PrescriptionOcrError,
  scanPrescriptionLabel,
} from "@/service/prescriptionOcrService";
import Constants from "expo-constants";
import { Platform } from "react-native";

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

jest.mock("expo", () => ({
  requireOptionalNativeModule: jest.fn(),
}));

jest.mock("expo-image-picker", () => ({
  getCameraPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

jest.mock("expo-ocr-kit", () => ({
  recognizeText: jest.fn(),
}));

// Bring in the mocked modules so we can configure return values per-test.
// Dynamic-import mocking requires us to reference the same module handles
// that jest has already intercepted at the top of the file.
const ImagePickerMock = require("expo-image-picker") as {
  getCameraPermissionsAsync: jest.Mock;
  requestCameraPermissionsAsync: jest.Mock;
  launchCameraAsync: jest.Mock;
};
const OcrKitMock = require("expo-ocr-kit") as {
  recognizeText: jest.Mock;
};
const ExpoMock = require("expo") as {
  requireOptionalNativeModule: jest.Mock;
};

// ---------------------------------------------------------------------------
// PrescriptionOcrError
// ---------------------------------------------------------------------------

describe("PrescriptionOcrError", () => {
  it("sets code and message", () => {
    const err = new PrescriptionOcrError("cancelled", "Scan cancelled.");
    expect(err.code).toBe("cancelled");
    expect(err.message).toBe("Scan cancelled.");
    expect(err.name).toBe("PrescriptionOcrError");
  });

  it("is an instance of Error", () => {
    const err = new PrescriptionOcrError("ocr_failed", "OCR failed");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(PrescriptionOcrError);
  });

  it("supports all defined error codes", () => {
    const codes = [
      "unsupported_platform",
      "permission_denied",
      "cancelled",
      "no_image",
      "no_text",
      "ocr_failed",
    ] as const;
    for (const code of codes) {
      expect(new PrescriptionOcrError(code, "msg").code).toBe(code);
    }
  });
});

// ---------------------------------------------------------------------------
// isPrescriptionOcrAvailable
// ---------------------------------------------------------------------------

describe("isPrescriptionOcrAvailable", () => {
  const originalOs = Platform.OS;
  const originalOwnership = Constants.appOwnership;

  afterEach(() => {
    Object.defineProperty(Platform, "OS", { value: originalOs, configurable: true });
    Object.defineProperty(Constants, "appOwnership", {
      value: originalOwnership,
      configurable: true,
    });
    ExpoMock.requireOptionalNativeModule.mockReset();
  });

  it("returns false on web regardless of ownership", () => {
    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});
    expect(isPrescriptionOcrAvailable()).toBe(false);
  });

  it("returns false in Expo Go (appOwnership === 'expo') on ios", () => {
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    Object.defineProperty(Constants, "appOwnership", {
      value: "expo",
      configurable: true,
    });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});
    expect(isPrescriptionOcrAvailable()).toBe(false);
  });

  it("returns false in Expo Go (appOwnership === 'expo') on android", () => {
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
    Object.defineProperty(Constants, "appOwnership", {
      value: "expo",
      configurable: true,
    });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});
    expect(isPrescriptionOcrAvailable()).toBe(false);
  });

  it("returns false when native module is absent (null) on ios", () => {
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue(null);
    expect(isPrescriptionOcrAvailable()).toBe(false);
  });

  it("returns true on ios with a native module present", () => {
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({ recognizeText: jest.fn() });
    expect(isPrescriptionOcrAvailable()).toBe(true);
  });

  it("returns true on android with a native module present", () => {
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({ recognizeText: jest.fn() });
    expect(isPrescriptionOcrAvailable()).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// applyParsedPrescriptionToForm
// ---------------------------------------------------------------------------

describe("applyParsedPrescriptionToForm", () => {
  const makeApply = () => ({
    setName: jest.fn(),
    setDosageAmount: jest.fn(),
    setUnit: jest.fn(),
    setFrequencyDays: jest.fn(),
    setSelectedMedicationId: jest.fn(),
    createNewMedicationId: "NEW",
  });

  it("applies all fields when parsed has complete data", () => {
    const apply = makeApply();
    const { fieldsApplied } = applyParsedPrescriptionToForm(
      {
        medicationName: "ESTRADIOL",
        amount: 2,
        unit: "mg",
        frequencyDays: 1,
        rawText: "ESTRADIOL\n2 mg\nTake once daily",
      },
      apply
    );
    expect(apply.setName).toHaveBeenCalledWith("ESTRADIOL");
    expect(apply.setSelectedMedicationId).toHaveBeenCalledWith("NEW");
    expect(apply.setDosageAmount).toHaveBeenCalledWith("2");
    expect(apply.setUnit).toHaveBeenCalledWith("mg");
    expect(apply.setFrequencyDays).toHaveBeenCalledWith("1");
    expect(fieldsApplied).toEqual([
      "medication name",
      "dosage amount",
      "unit",
      "frequency",
    ]);
  });

  it("returns empty fieldsApplied when all parsed fields are null", () => {
    const apply = makeApply();
    const { fieldsApplied } = applyParsedPrescriptionToForm(
      { medicationName: null, amount: null, unit: null, frequencyDays: null, rawText: "" },
      apply
    );
    expect(apply.setName).not.toHaveBeenCalled();
    expect(apply.setDosageAmount).not.toHaveBeenCalled();
    expect(apply.setUnit).not.toHaveBeenCalled();
    expect(apply.setFrequencyDays).not.toHaveBeenCalled();
    expect(apply.setSelectedMedicationId).not.toHaveBeenCalled();
    expect(fieldsApplied).toHaveLength(0);
  });

  it("applies only dosage fields when name is absent", () => {
    const apply = makeApply();
    const { fieldsApplied } = applyParsedPrescriptionToForm(
      { medicationName: null, amount: 100, unit: "mcg", frequencyDays: 7, rawText: "" },
      apply
    );
    expect(apply.setName).not.toHaveBeenCalled();
    expect(apply.setSelectedMedicationId).not.toHaveBeenCalled();
    expect(apply.setDosageAmount).toHaveBeenCalledWith("100");
    expect(apply.setUnit).toHaveBeenCalledWith("mcg");
    expect(apply.setFrequencyDays).toHaveBeenCalledWith("7");
    expect(fieldsApplied).toEqual(["dosage amount", "unit", "frequency"]);
  });

  it("applies only name when dosage/frequency are absent", () => {
    const apply = makeApply();
    const { fieldsApplied } = applyParsedPrescriptionToForm(
      { medicationName: "PROGESTERONE", amount: null, unit: null, frequencyDays: null, rawText: "" },
      apply
    );
    expect(apply.setName).toHaveBeenCalledWith("PROGESTERONE");
    expect(apply.setSelectedMedicationId).toHaveBeenCalledWith("NEW");
    expect(apply.setDosageAmount).not.toHaveBeenCalled();
    expect(apply.setUnit).not.toHaveBeenCalled();
    expect(apply.setFrequencyDays).not.toHaveBeenCalled();
    expect(fieldsApplied).toEqual(["medication name"]);
  });

  it("converts amount 0.5 to the string '0.5'", () => {
    const apply = makeApply();
    applyParsedPrescriptionToForm(
      { medicationName: null, amount: 0.5, unit: "mg", frequencyDays: null, rawText: "" },
      apply
    );
    expect(apply.setDosageAmount).toHaveBeenCalledWith("0.5");
  });

  it("converts frequencyDays 14 to the string '14'", () => {
    const apply = makeApply();
    applyParsedPrescriptionToForm(
      { medicationName: null, amount: null, unit: null, frequencyDays: 14, rawText: "" },
      apply
    );
    expect(apply.setFrequencyDays).toHaveBeenCalledWith("14");
  });

  it("uses the caller-supplied createNewMedicationId when setting name", () => {
    const apply = { ...makeApply(), createNewMedicationId: "CREATE_NEW" };
    applyParsedPrescriptionToForm(
      { medicationName: "BICALUTAMIDE", amount: null, unit: null, frequencyDays: null, rawText: "" },
      apply
    );
    expect(apply.setSelectedMedicationId).toHaveBeenCalledWith("CREATE_NEW");
  });
});

// ---------------------------------------------------------------------------
// scanPrescriptionLabel — error paths
// ---------------------------------------------------------------------------

describe("scanPrescriptionLabel", () => {
  const originalOs = Platform.OS;
  const originalOwnership = Constants.appOwnership;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(Platform, "OS", { value: originalOs, configurable: true });
    Object.defineProperty(Constants, "appOwnership", {
      value: originalOwnership,
      configurable: true,
    });
  });

  /** Helper: make isPrescriptionOcrAvailable() return true. */
  function makeOcrAvailable() {
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});
  }

  it("throws PrescriptionOcrError('unsupported_platform') on web", async () => {
    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    Object.defineProperty(Constants, "appOwnership", { value: null, configurable: true });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "unsupported_platform",
    });
  });

  it("throws PrescriptionOcrError('unsupported_platform') in Expo Go", async () => {
    Object.defineProperty(Platform, "OS", { value: "ios", configurable: true });
    Object.defineProperty(Constants, "appOwnership", {
      value: "expo",
      configurable: true,
    });
    ExpoMock.requireOptionalNativeModule.mockReturnValue({});

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "unsupported_platform",
    });
  });

  it("throws PrescriptionOcrError('permission_denied') when camera permission is refused", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "denied" });
    ImagePickerMock.requestCameraPermissionsAsync.mockResolvedValue({ status: "denied" });

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "permission_denied",
    });
  });

  it("succeeds when permission was already granted (no request prompt)", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://photo.jpg" }],
    });
    OcrKitMock.recognizeText.mockResolvedValue({ text: "ESTRADIOL\n2 mg\nTake once daily" });

    const result = await scanPrescriptionLabel();
    expect(ImagePickerMock.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(result.medicationName).toBe("ESTRADIOL");
    expect(result.amount).toBe(2);
  });

  it("throws PrescriptionOcrError('cancelled') when user cancels the camera", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({ canceled: true, assets: [] });

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "cancelled",
    });
  });

  it("throws PrescriptionOcrError('no_image') when assets array is empty", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [],
    });

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "no_image",
    });
  });

  it("throws PrescriptionOcrError('ocr_failed') when recognizeText rejects", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://photo.jpg" }],
    });
    OcrKitMock.recognizeText.mockRejectedValue(new Error("native error"));

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "ocr_failed",
    });
  });

  it("throws PrescriptionOcrError('no_text') when OCR returns empty text", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://photo.jpg" }],
    });
    OcrKitMock.recognizeText.mockResolvedValue({ text: "   " });

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "no_text",
    });
  });

  it("throws PrescriptionOcrError('no_text') when OCR returns null text", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://photo.jpg" }],
    });
    OcrKitMock.recognizeText.mockResolvedValue({ text: null });

    await expect(scanPrescriptionLabel()).rejects.toMatchObject({
      code: "no_text",
    });
  });

  it("returns parsed label on success and passes uri to recognizeText", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://label.jpg" }],
    });
    OcrKitMock.recognizeText.mockResolvedValue({
      text: "PROGESTERONE\n200 mg\nInject every two weeks",
    });

    const result = await scanPrescriptionLabel();
    expect(OcrKitMock.recognizeText).toHaveBeenCalledWith("file://label.jpg");
    expect(result.medicationName).toBe("PROGESTERONE");
    expect(result.amount).toBe(200);
    expect(result.unit).toBe("mg");
    expect(result.frequencyDays).toBe(14);
  });

  it("requests camera permission when not yet granted", async () => {
    makeOcrAvailable();
    ImagePickerMock.getCameraPermissionsAsync.mockResolvedValue({ status: "undetermined" });
    ImagePickerMock.requestCameraPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePickerMock.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://photo.jpg" }],
    });
    OcrKitMock.recognizeText.mockResolvedValue({ text: "ESTRADIOL\n2 mg\nonce daily" });

    const result = await scanPrescriptionLabel();
    expect(ImagePickerMock.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(result.amount).toBe(2);
  });
});
