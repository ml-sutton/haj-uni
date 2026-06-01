import {
  DEFAULT_REGISTRATION_FORM_DATA,
  DEFAULT_SAFE_PREFERENCES,
  DEFAULT_SECURE_PREFERENCES,
  PIN_LENGTH,
} from "@/components/registration/registrationTypes";

describe("U24 — registration defaults (EP; pairs with E22–E23)", () => {
  it("defines a six-digit PIN and empty wizard state", () => {
    expect(PIN_LENGTH).toBe(6);
    expect(DEFAULT_REGISTRATION_FORM_DATA).toMatchObject({
      username: "",
      pronouns: [],
      mnemonic: "",
      pin: "",
      recoveryPhraseAcknowledged: false,
    });
  });

  it("ships conservative safe and secure preference defaults", () => {
    expect(DEFAULT_SAFE_PREFERENCES).toMatchObject({
      theme: "system",
      discreteMode: false,
      selfDestructEnabled: false,
      quickExitEnabled: false,
      notificationsEnabled: true,
      biometricEnabled: false,
    });
    expect(DEFAULT_SECURE_PREFERENCES).toMatchObject({
      selfDestructAfterFailedAttempts: 5,
      dosesPerDosage: 7,
      lastRecoveryVerifiedAt: null,
    });
  });
});
