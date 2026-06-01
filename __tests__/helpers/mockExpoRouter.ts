/**
 * Shared jest.fn() router used by the `expo-router` module mock in this file.
 *
 * @remarks Import in tests to assert `push`, `replace`, or `back` calls.
 */
export const mockExpoRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
};

/** Default pathname for {@link usePathname} in tests. */
export let mockPathname = "/(tabs)/settings";

/** Default segments for {@link useSegments} in tests. */
export let mockSegments: string[] = ["(tabs)", "settings"];

/** Updates mocked route context for title/navigation tests. */
export function setMockRoute(pathname: string, segments: string[]): void {
  mockPathname = pathname;
  mockSegments = segments;
}

jest.mock("expo-router", () => ({
  useRouter: jest.fn(() => mockExpoRouter),
  usePathname: jest.fn(() => mockPathname),
  useSegments: jest.fn(() => mockSegments),
  useNavigation: jest.fn(() => ({
    addListener: jest.fn(() => jest.fn()),
  })),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
