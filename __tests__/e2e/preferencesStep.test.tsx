import { PreferencesStep } from "@/components/registration/preferencesStep";
import {
  DEFAULT_SAFE_PREFERENCES,
  DEFAULT_SECURE_PREFERENCES,
} from "@/components/registration/registrationTypes";
import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithTheme } from "../helpers/renderWithTheme";

describe("E21 — PreferencesStep (DTT / ST)", () => {
  it("updates safe and secure preferences via toggles and preset", () => {
    const onSafeChange = jest.fn();
    const onSecureChange = jest.fn();

    renderWithTheme(
      <PreferencesStep
        safePreferences={DEFAULT_SAFE_PREFERENCES}
        securePreferences={DEFAULT_SECURE_PREFERENCES}
        onSafeChange={onSafeChange}
        onSecureChange={onSecureChange}
      />
    );

    expect(screen.getByText("Appearance")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Light"));
    fireEvent.press(screen.getByText("Dark"));

    expect(onSafeChange).toHaveBeenCalledWith(
      expect.objectContaining({ theme: "dark" })
    );

    fireEvent(screen.getByLabelText("Discrete mode"), "valueChange", true);
    expect(onSafeChange).toHaveBeenCalledWith(
      expect.objectContaining({ discreteMode: true })
    );

    fireEvent.changeText(screen.getByLabelText("Doses to create per new dosage"), "14");
    expect(onSecureChange).toHaveBeenCalledWith(
      expect.objectContaining({ dosesPerDosage: 14 })
    );
  });
});
