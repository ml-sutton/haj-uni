import { TitleBar } from "@/components/TitleBar";
import { screen } from "@testing-library/react-native";
import { setMockRoute } from "../helpers/mockExpoRouter";
import { renderWithTheme } from "../helpers/renderWithTheme";

describe("E13 — TitleBar (ST / EP)", () => {
  afterEach(() => {
    setMockRoute("/(tabs)/settings", ["(tabs)", "settings"]);
  });

  it("renders a title override when provided", () => {
    renderWithTheme(<TitleBar title="HAJ | Registration" />);
    expect(screen.getByText("HAJ | Registration")).toBeOnTheScreen();
  });

  it("derives title from the current pathname", () => {
    setMockRoute("/(tabs)/settings/about", ["(tabs)", "settings", "about"]);
    renderWithTheme(<TitleBar />);
    expect(screen.getByText("HAJ | About")).toBeOnTheScreen();
  });
});
