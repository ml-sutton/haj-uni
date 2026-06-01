import { getIngestionGuidance } from "@/const/ingestionGuidance";
import type { IngestionMethod } from "@/models/dosage";

const METHODS: IngestionMethod[] = [
  "Oral",
  "Gel",
  "Patch",
  "Subcutaneous injection",
  "Intramuscular injection",
  "Other",
];

describe("U22 — getIngestionGuidance (EP; pairs with dose scheduling UI)", () => {
  it.each(METHODS)("returns a headline and steps for %s", (method) => {
    const guidance = getIngestionGuidance(method);

    expect(guidance.headline.length).toBeGreaterThan(0);
    expect(guidance.steps.length).toBeGreaterThan(0);
  });

  it("includes water and swallow guidance for oral medications", () => {
    const { headline, steps } = getIngestionGuidance("Oral");

    expect(headline).toBe("Taking it by mouth");
    expect(steps.join(" ")).toMatch(/water/i);
  });
});
