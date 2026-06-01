import { openMapsDirections } from "@/utils/openMapsDirections";
import { Linking, Platform } from "react-native";

describe("U20 — openMapsDirections (ST; pairs with E3 pharmacy map)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(Platform, "select")
      .mockImplementation((options) => (options as { ios?: string }).ios);
    jest.spyOn(Linking, "canOpenURL").mockResolvedValue(true);
    jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens the native maps URL when the platform can handle it", async () => {
    await openMapsDirections(51.5, -0.12, "Pharmacy");

    expect(Linking.canOpenURL).toHaveBeenCalledWith(
      "maps://?daddr=51.5,-0.12&dirflg=w"
    );
    expect(Linking.openURL).toHaveBeenCalledWith(
      "maps://?daddr=51.5,-0.12&dirflg=w"
    );
  });

  it("falls back to Google Maps web when native URL cannot be opened", async () => {
    jest.spyOn(Linking, "canOpenURL").mockResolvedValue(false);

    await openMapsDirections(51.5, -0.12);

    expect(Linking.openURL).toHaveBeenCalledWith(
      "https://www.google.com/maps/dir/?api=1&destination=51.5,-0.12&travelmode=walking"
    );
  });
});
