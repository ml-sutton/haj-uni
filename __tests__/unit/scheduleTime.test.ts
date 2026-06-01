import { parse24h, roundToStep, to24h } from "@/components/doses/dateSelector";

describe("U23 — schedule time helpers (BVA / EP; pairs with E18–E19)", () => {
  it("parse24h defaults invalid input to 9:00 AM", () => {
    expect(parse24h("")).toEqual({ hour12: 9, minute: 0, isPM: false });
    expect(parse24h("bad")).toEqual({ hour12: 9, minute: 0, isPM: false });
  });

  it("parse24h converts afternoon 24-hour times to 12-hour picker state", () => {
    expect(parse24h("15:30")).toEqual({ hour12: 3, minute: 30, isPM: true });
    expect(parse24h("00:15")).toEqual({ hour12: 12, minute: 15, isPM: false });
  });

  it("roundToStep snaps minutes to the nearest five-minute increment", () => {
    expect(roundToStep(7, 5)).toBe(5);
    expect(roundToStep(8, 5)).toBe(10);
  });

  it("to24h formats 12-hour picker state as zero-padded 24-hour strings", () => {
    expect(to24h(3, 30, true)).toBe("15:30");
    expect(to24h(12, 0, false)).toBe("00:00");
    expect(to24h(12, 0, true)).toBe("12:00");
  });
});
