import {
  extractDosageFromLabel,
  extractFrequencyDaysFromLabel,
  extractMedicationNameFromLines,
  normalizeOcrUnit,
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

  it("parses decimal amounts", () => {
    expect(extractDosageFromLabel("0.5 mg tablet")).toEqual({
      amount: 0.5,
      unit: "mg",
    });
    expect(extractDosageFromLabel("2.5 mg daily")).toEqual({
      amount: 2.5,
      unit: "mg",
    });
  });

  it("parses IU (case-insensitive)", () => {
    expect(extractDosageFromLabel("1000 IU vitamin D")).toEqual({
      amount: 1000,
      unit: "IU",
    });
    expect(extractDosageFromLabel("500 iu supplement")).toEqual({
      amount: 500,
      unit: "IU",
    });
  });

  it("parses patch and patches", () => {
    expect(extractDosageFromLabel("1 patch weekly")).toEqual({
      amount: 1,
      unit: "patch",
    });
    expect(extractDosageFromLabel("2 patches applied")).toEqual({
      amount: 2,
      unit: "patch",
    });
  });

  it("parses grams", () => {
    expect(extractDosageFromLabel("1 g powder")).toEqual({
      amount: 1,
      unit: "g",
    });
  });

  it("parses µg (unicode mu) and ug as mcg", () => {
    expect(extractDosageFromLabel("50 µg levothyroxine")).toEqual({
      amount: 50,
      unit: "mcg",
    });
    expect(extractDosageFromLabel("75 ug tablet")).toEqual({
      amount: 75,
      unit: "mcg",
    });
  });

  it("parses mL (uppercase L) preserving case", () => {
    expect(extractDosageFromLabel("5 mL solution")).toEqual({
      amount: 5,
      unit: "mL",
    });
  });

  it("returns nulls when no dosage pattern found", () => {
    expect(extractDosageFromLabel("Take as directed")).toEqual({
      amount: null,
      unit: null,
    });
    expect(extractDosageFromLabel("")).toEqual({ amount: null, unit: null });
  });

  it("picks the first dosage when multiple appear", () => {
    expect(extractDosageFromLabel("2 mg in the morning, 4 mg at night")).toEqual({
      amount: 2,
      unit: "mg",
    });
  });
});

describe("extractFrequencyDaysFromLabel", () => {
  it("maps common schedule phrases to days", () => {
    expect(extractFrequencyDaysFromLabel("Take once daily")).toBe(1);
    expect(extractFrequencyDaysFromLabel("Apply weekly")).toBe(7);
    expect(extractFrequencyDaysFromLabel("Use every 3 days")).toBe(3);
  });

  it("returns 1 for 'once a day' and 'once per day'", () => {
    expect(extractFrequencyDaysFromLabel("Take once a day")).toBe(1);
    expect(extractFrequencyDaysFromLabel("Take once per day")).toBe(1);
  });

  it("returns 1 for 'one a day' and 'one per day'", () => {
    expect(extractFrequencyDaysFromLabel("Take one a day")).toBe(1);
    expect(extractFrequencyDaysFromLabel("Take one per day")).toBe(1);
  });

  it("returns 7 for 'once a week' and 'once per week'", () => {
    expect(extractFrequencyDaysFromLabel("Apply once a week")).toBe(7);
    expect(extractFrequencyDaysFromLabel("Apply once per week")).toBe(7);
  });

  it("returns 14 for fortnightly / every two weeks", () => {
    expect(extractFrequencyDaysFromLabel("Inject fortnight")).toBe(14);
    expect(extractFrequencyDaysFromLabel("Inject every two weeks")).toBe(14);
  });

  it("returns numeric value from 'every N days' pattern", () => {
    expect(extractFrequencyDaysFromLabel("Inject every 14 days")).toBe(14);
    expect(extractFrequencyDaysFromLabel("Apply every 1 day")).toBe(1);
  });

  it("returns null when frequency is unrecognised", () => {
    expect(extractFrequencyDaysFromLabel("Take as needed")).toBeNull();
    expect(extractFrequencyDaysFromLabel("")).toBeNull();
    expect(extractFrequencyDaysFromLabel("2 mg tablets")).toBeNull();
  });

  it("is case-insensitive", () => {
    expect(extractFrequencyDaysFromLabel("TAKE ONCE DAILY")).toBe(1);
    expect(extractFrequencyDaysFromLabel("APPLY WEEKLY")).toBe(7);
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

  it("returns null for empty array", () => {
    expect(extractMedicationNameFromLines([])).toBeNull();
  });

  it("returns null when all lines are instruction-heavy", () => {
    const name = extractMedicationNameFromLines([
      "Take once daily",
      "Apply weekly use directions",
      "Dispense quantity pharmacy",
    ]);
    expect(name).toBeNull();
  });

  it("skips lines that start with a dosage number", () => {
    const name = extractMedicationNameFromLines([
      "2 mg tablets",
      "SPIRONOLACTONE",
    ]);
    expect(name).toBe("SPIRONOLACTONE");
  });

  it("skips lines shorter than 3 characters", () => {
    const name = extractMedicationNameFromLines(["AB", "BICALUTAMIDE"]);
    expect(name).toBe("BICALUTAMIDE");
  });

  it("skips lines with no letter sequences of length 3+", () => {
    const name = extractMedicationNameFromLines(["12 - 34", "PROGESTERONE"]);
    expect(name).toBe("PROGESTERONE");
  });

  it("strips inline dosage tokens from returned name", () => {
    const name = extractMedicationNameFromLines(["ESTRADIOL 2 mg"]);
    expect(name).toBe("ESTRADIOL");
  });

  it("returns first qualifying line when multiple candidates exist", () => {
    const name = extractMedicationNameFromLines([
      "ESTRADIOL VALERATE",
      "PROGESTERONE",
    ]);
    expect(name).toBe("ESTRADIOL VALERATE");
  });
});

describe("normalizeOcrUnit", () => {
  it("maps mg to mg", () => expect(normalizeOcrUnit("mg")).toBe("mg"));
  it("maps mL to mL", () => expect(normalizeOcrUnit("mL")).toBe("mL"));
  it("maps ml (lowercase) to mL", () => expect(normalizeOcrUnit("ml")).toBe("mL"));
  it("maps mcg to mcg", () => expect(normalizeOcrUnit("mcg")).toBe("mcg"));
  it("maps µg to mcg", () => expect(normalizeOcrUnit("µg")).toBe("mcg"));
  it("maps ug to mcg", () => expect(normalizeOcrUnit("ug")).toBe("mcg"));
  it("maps g to g", () => expect(normalizeOcrUnit("g")).toBe("g"));
  it("maps iu to IU", () => expect(normalizeOcrUnit("iu")).toBe("IU"));
  it("maps IU to IU", () => expect(normalizeOcrUnit("IU")).toBe("IU"));
  it("maps patch to patch", () => expect(normalizeOcrUnit("patch")).toBe("patch"));
  it("maps patches to patch", () => expect(normalizeOcrUnit("patches")).toBe("patch"));
  it("returns null for unrecognised token", () => expect(normalizeOcrUnit("oz")).toBeNull());
  it("trims surrounding whitespace before matching", () =>
    expect(normalizeOcrUnit("  mg  ")).toBe("mg"));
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

  it("preserves rawText (normalised CRLF → LF)", () => {
    const raw = "ESTRADIOL\r\n2 mg\r\nTake once daily";
    const parsed = parsePrescriptionLabel(raw);
    expect(parsed.rawText).toBe("ESTRADIOL\n2 mg\nTake once daily");
  });

  it("returns null fields when label has no parseable content", () => {
    const parsed = parsePrescriptionLabel("Take as directed by your doctor");
    expect(parsed.medicationName).toBeNull();
    expect(parsed.amount).toBeNull();
    expect(parsed.unit).toBeNull();
    expect(parsed.frequencyDays).toBeNull();
  });

  it("returns all nulls for empty string", () => {
    const parsed = parsePrescriptionLabel("");
    expect(parsed.medicationName).toBeNull();
    expect(parsed.amount).toBeNull();
    expect(parsed.unit).toBeNull();
    expect(parsed.frequencyDays).toBeNull();
    expect(parsed.rawText).toBe("");
  });

  it("parses a realistic label with weekly patch dosing", () => {
    const raw = `ESTRADIOL
0.1 mg/24hr patch
Apply 1 patch weekly`;
    const parsed = parsePrescriptionLabel(raw);
    expect(parsed.medicationName).toBe("ESTRADIOL");
    expect(parsed.unit).toBe("patch");
    expect(parsed.frequencyDays).toBe(7);
  });

  it("handles whitespace-only input gracefully", () => {
    const parsed = parsePrescriptionLabel("   \n   \n   ");
    expect(parsed.medicationName).toBeNull();
    expect(parsed.rawText).toBe("");
  });

  it("parses fortnightly injection label", () => {
    const raw = `PROGESTERONE
200 mg
Inject every two weeks`;
    const parsed = parsePrescriptionLabel(raw);
    expect(parsed.medicationName).toBe("PROGESTERONE");
    expect(parsed.amount).toBe(200);
    expect(parsed.unit).toBe("mg");
    expect(parsed.frequencyDays).toBe(14);
  });
});
