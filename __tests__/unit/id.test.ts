import { generateId } from "@/utils/id";

describe("U19 — generateId (EP; pairs with entity creation flows)", () => {
  it("returns a hyphenated base-36 id with timestamp and random suffix", () => {
    const id = generateId();

    expect(id).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
    expect(id.split("-")).toHaveLength(2);
  });

  it("generates distinct ids on successive calls", () => {
    const a = generateId();
    const b = generateId();

    expect(a).not.toBe(b);
  });
});
