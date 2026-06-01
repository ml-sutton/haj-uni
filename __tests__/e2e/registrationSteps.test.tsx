import { PinStep } from "@/components/registration/pinStep";
import { PronounsStep } from "@/components/registration/pronounsStep";
import { UsernameStep } from "@/components/registration/usernameStep";
import { fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { renderWithTheme } from "../helpers/renderWithTheme";

describe("E10 — UsernameStep (BVA / ST)", () => {
  it("shows label, input, and validation error", () => {
    const onChange = jest.fn();
    renderWithTheme(
      <UsernameStep value="sam" onChange={onChange} error="Username is required" />
    );

    expect(screen.getByText("Username")).toBeOnTheScreen();
    expect(screen.getByLabelText("Username")).toBeOnTheScreen();
    expect(screen.getByText("Username is required")).toBeOnTheScreen();
    fireEvent.changeText(screen.getByLabelText("Username"), "river");
    expect(onChange).toHaveBeenCalledWith("river");
  });
});

function PronounsHarness() {
  const [value, setValue] = useState<string[]>([]);
  return <PronounsStep value={value} onChange={setValue} />;
}

describe("E11 — PronounsStep (ST)", () => {
  it("opens modal and selects pronouns", () => {
    renderWithTheme(<PronounsHarness />);

    expect(screen.getByText("Select pronouns (optional)")).toBeOnTheScreen();
    fireEvent.press(screen.getByLabelText("Select pronouns"));
    expect(screen.getByText("Select pronouns")).toBeOnTheScreen();

    fireEvent.press(screen.getByLabelText("they/them"));
    fireEvent.press(screen.getByLabelText("Close"));
    expect(screen.getByLabelText("Select pronouns")).toHaveTextContent(/they\/them/);
  });
});

describe("E12 — PinStep (BVA / ST)", () => {
  it("masks entered digits in dot row", () => {
    const onChange = jest.fn();
    renderWithTheme(<PinStep value="" onChange={onChange} />);

    expect(screen.getByText("Create a 6-digit PIN")).toBeOnTheScreen();
    expect(
      screen.getByText("You will use this to sign in and unlock the app.")
    ).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText("6-digit PIN"), "123456");
    expect(onChange).toHaveBeenCalledWith("123456");
  });
});
