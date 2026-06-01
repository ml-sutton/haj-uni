import { TimeSelector } from "@/components/doses/dateSelector";
import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithTheme } from "../helpers/renderWithTheme";

describe("E18 — TimeSelector visible (ST)", () => {
  it("shows schedule time UI when modal is open", () => {
    renderWithTheme(
      <TimeSelector visible value="09:00" onClose={jest.fn()} onSelect={jest.fn()} />
    );

    expect(screen.getByText("Schedule time")).toBeOnTheScreen();
    expect(screen.getByText("Cancel")).toBeOnTheScreen();
  });
});

describe("E19 — TimeSelector commit (ST)", () => {
  it("calls onSelect with 24-hour time when Done is pressed", () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    renderWithTheme(
      <TimeSelector visible value="09:00" onClose={onClose} onSelect={onSelect} />
    );

    fireEvent.press(screen.getByText("3"));
    fireEvent.press(screen.getByText("30"));
    fireEvent.press(screen.getByText("PM"));
    fireEvent.press(screen.getByText("Done"));

    expect(onSelect).toHaveBeenCalledWith("15:30");
    expect(onClose).toHaveBeenCalled();
  });
});
