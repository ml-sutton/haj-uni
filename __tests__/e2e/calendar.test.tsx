import { Calendar } from "@/components/index/Calendar";
import { fireEvent, screen } from "@testing-library/react-native";
import { createUser } from "../helpers/mockUser";
import { renderWithTheme } from "../helpers/renderWithTheme";

describe("E14 — Calendar seven-day row (ST)", () => {
  it("shows Next 7 days and Today chip", () => {
    renderWithTheme(<Calendar user={createUser()} />);

    expect(screen.getByText("Next 7 days")).toBeOnTheScreen();
    expect(screen.getByText("Today")).toBeOnTheScreen();
  });
});

describe("E15 — Calendar day modal (ST)", () => {
  it("opens modal with dose details for Today", () => {
    renderWithTheme(<Calendar user={createUser()} />);

    fireEvent.press(screen.getByText("Today"));
    expect(screen.getByText(/Doses for Today/)).toBeOnTheScreen();
    expect(screen.getAllByText("Estradiol").length).toBeGreaterThan(0);
  });
});
