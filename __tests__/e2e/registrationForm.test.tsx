import { RegistrationForm } from "@/components/registration/registrationForm";
import {
  registerWithMnemonic,
  writeEncryptedDBObject,
  writeSafeDBObject,
} from "@/database/database";
import { generate24WordMnemonic } from "@/service/mnemonicCrypto";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockExpoRouter } from "../helpers/mockExpoRouter";
import { renderWithTheme } from "../helpers/renderWithTheme";

const TEST_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art";

jest.mock("@/database/database", () => ({
  registerWithMnemonic: jest.fn().mockResolvedValue("test-master-key"),
  writeEncryptedDBObject: jest.fn().mockResolvedValue(undefined),
  writeSafeDBObject: jest.fn().mockResolvedValue(undefined),
  readSafeDBObject: jest.fn(),
  login: jest.fn(),
}));

jest.mock("@/service/mnemonicCrypto", () => ({
  generate24WordMnemonic: jest.fn(() => TEST_MNEMONIC),
  isValidMnemonicPhrase: jest.fn(() => true),
  normalizeMnemonicPhrase: jest.fn((phrase: string) =>
    phrase.trim().toLowerCase().replace(/\s+/g, " ")
  ),
}));

jest.mock("@/service/biometricKeyStore", () => ({
  isBiometricUnlockAvailable: jest.fn().mockResolvedValue(false),
  isNativeBiometricPlatform: jest.fn().mockReturnValue(false),
  saveEncryptionKeyForBiometrics: jest.fn(),
}));

jest.mock("@/service/authPolicyStore", () => ({
  setSelfDestructAfterFailedAttempts: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/stores/databaseStore", () => ({
  useDatabaseStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      setEncryptionKey: jest.fn(),
      setUser: jest.fn(),
      setIsAuthed: jest.fn(),
    }),
}));

jest.mock("@/stores/safePreferencesStore", () => ({
  useSafePreferencesStore: {
    getState: () => ({ setSafePreferences: jest.fn() }),
  },
  getSafePreferences: jest.fn(() => ({
    theme: "light",
    discreteMode: false,
    selfDestructEnabled: false,
    quickExitEnabled: false,
    silentMode: false,
    notificationsEnabled: true,
    biometricEnabled: false,
  })),
}));

describe("E22 — RegistrationForm username validation (BVA / ST)", () => {
  it("blocks Next when username is empty", () => {
    renderWithTheme(<RegistrationForm />);

    expect(screen.getByText("Step 1 of 7")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Next"));
    expect(screen.getByText("Username is required")).toBeOnTheScreen();
  });
});

describe("E23 — RegistrationForm multi-step flow (ST)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExpoRouter.push.mockClear();
    (generate24WordMnemonic as jest.Mock).mockReturnValue(TEST_MNEMONIC);
  });

  it("advances through steps to welcome after mocked save", async () => {
    renderWithTheme(<RegistrationForm />);

    fireEvent.changeText(screen.getByLabelText("Username"), "Sam");
    fireEvent.press(screen.getByText("Next"));

    expect(screen.getByText("Step 2 of 7")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Next"));

    expect(screen.getByText("Step 3 of 7")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Light"));
    fireEvent.press(screen.getByText("Dark"));
    fireEvent.press(screen.getByText("Next"));

    await waitFor(() => {
      expect(screen.getByText("Step 4 of 7")).toBeOnTheScreen();
    });
    expect(screen.getByText("Save your recovery phrase")).toBeOnTheScreen();

    fireEvent.press(
      screen.getByText("I have written down or securely saved my recovery phrase")
    );
    fireEvent.press(screen.getByText("Continue"));

    expect(screen.getByText("Step 5 of 7")).toBeOnTheScreen();
    fireEvent.changeText(screen.getByLabelText("6-digit PIN"), "123456");
    fireEvent.press(screen.getByText("Create account"));

    await waitFor(() => {
      expect(registerWithMnemonic).toHaveBeenCalledWith("123456", TEST_MNEMONIC);
    });
    expect(writeSafeDBObject).toHaveBeenCalled();
    expect(writeEncryptedDBObject).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.getByText(/Welcome Sam/)).toBeOnTheScreen();
    });

    fireEvent.press(screen.getByText("Sign in"));
    expect(mockExpoRouter.push).toHaveBeenCalledWith("/login");
  });
});
