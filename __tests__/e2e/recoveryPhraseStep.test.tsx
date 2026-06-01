import { RecoveryPhraseStep } from "@/components/registration/recoveryPhraseStep";
import * as Clipboard from "expo-clipboard";
import { fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { renderWithTheme } from "../helpers/renderWithTheme";

const TEST_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art";

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn().mockResolvedValue(undefined),
}));

function RecoveryHarness() {
  const [acknowledged, setAcknowledged] = useState(false);
  return (
    <RecoveryPhraseStep
      mnemonic={TEST_MNEMONIC}
      acknowledged={acknowledged}
      onAcknowledgedChange={setAcknowledged}
    />
  );
}

describe("E20 — RecoveryPhraseStep (ST)", () => {
  it("renders phrase, copies to clipboard, and toggles acknowledgment", () => {
    renderWithTheme(<RecoveryHarness />);

    expect(screen.getByText("Save your recovery phrase")).toBeOnTheScreen();
    expect(screen.getByText(/1\. abandon/)).toBeOnTheScreen();

    fireEvent.press(screen.getByText("Copy phrase"));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(TEST_MNEMONIC);

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAccessibilityState({ checked: false });
    fireEvent.press(checkbox);
    expect(checkbox).toHaveAccessibilityState({ checked: true });
  });
});
