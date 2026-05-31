import {
  extractDosageFromLabel,
  extractFrequencyDaysFromLabel,
  extractMedicationNameFromLines,
  parsePrescriptionLabel,
} from "@/utils/prescriptionLabelParser";

describe("extractDosageFromLabel", () => {
  it("parses strength with mg", () => {
    expect(extractDosageFromLabel("Estradiol 2 mg tablets")).toEqual({
      amount: 2,
      unit: "mg",
    });
  });

  it("parses mcg and normalizes ml to mL", () => {
    expect(extractDosageFromLabel("100 mcg daily")).toEqual({
      amount: 100,
      unit: "mcg",
    });
    expect(extractDosageFromLabel("1 ml gel")).toEqual({
      amount: 1,
      unit: "mL",
    });
  });
});

describe("extractFrequencyDaysFromLabel", () => {
  it("maps common schedule phrases to days", () => {
    expect(extractFrequencyDaysFromLabel("Take once daily")).toBe(1);
    expect(extractFrequencyDaysFromLabel("Apply weekly")).toBe(7);
    expect(extractFrequencyDaysFromLabel("Use every 3 days")).toBe(3);
  });
});

describe("extractMedicationNameFromLines", () => {
  it("skips instruction-heavy lines", () => {
    const name = extractMedicationNameFromLines([
      "Take one tablet daily",
      "ESTRADIOL VALERATE",
      "2 mg",
    ]);
    expect(name).toBe("ESTRADIOL VALERATE");
  });
});

describe("parsePrescriptionLabel", () => {
  it("combines name, dosage, and frequency from multi-line text", () => {
    const raw = `ESTRADIOL
2 mg tablets
Take once daily`;
    const parsed = parsePrescriptionLabel(raw);
    expect(parsed.medicationName).toBe("ESTRADIOL");
    expect(parsed.amount).toBe(2);
    expect(parsed.unit).toBe("mg");
    expect(parsed.frequencyDays).toBe(1);
  });
});
