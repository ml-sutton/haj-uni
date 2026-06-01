import { QuickExitGyroscopeListener } from "@/components/QuickExitGyroscopeListener";
import { useQuickExitGyroscope } from "@/hooks/useQuickExitGyroscope";
import { render } from "@testing-library/react-native";

jest.mock("@/hooks/useQuickExitGyroscope");

const mockedUseQuickExitGyroscope = useQuickExitGyroscope as jest.MockedFunction<
  typeof useQuickExitGyroscope
>;

describe("E24 — QuickExitGyroscopeListener (integration)", () => {
  it("mounts without UI and registers the gyroscope hook", () => {
    const { toJSON } = render(<QuickExitGyroscopeListener />);

    expect(toJSON()).toBeNull();
    expect(mockedUseQuickExitGyroscope).toHaveBeenCalled();
  });
});
