import {
  GetNotificationMessage,
  getNotificationHeader,
} from "@/const/notificationMessages";

describe("U21 — notification messages (DTT / EP; pairs with E6 login reminders)", () => {
  beforeEach(() => {
    jest.spyOn(Math, "random").mockReturnValue(0);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses discrete copy when discrete mode is enabled", () => {
    expect(getNotificationHeader(true)).toBe("Haj, shark facts");
    expect(GetNotificationMessage(true)).toMatch(/cool shark fact 1$/);
  });

  it("uses standard branding and a default reminder when discrete mode is off", () => {
    expect(getNotificationHeader(false)).toBe("Haj app");
    expect(GetNotificationMessage(false)).toBe(
      "I get messages from the shark, dodo dodo do, To take my HRT"
    );
  });
});
