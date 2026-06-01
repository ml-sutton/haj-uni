import type { Dose } from "@/models/dose";
import {
  findActiveUntakenDose,
  findDoseById,
  flattenDosagesFromMedications,
  getDoseActiveWindow,
  isUntakenDoseInActiveWindow,
} from "@/utils/doseQueries";
import { createMedication } from "../helpers/mockUser";

function makeDose(
  id: string,
  scheduledTime: Date,
  takenTime: Date | null = null
): Dose {
  return { id, scheduledTime, takenTime };
}

describe("U12 — getDoseActiveWindow (BVA: 5 min before / 10 min after)", () => {
  it("returns a window from five minutes before to ten minutes after scheduled time", () => {
    const scheduled = new Date("2026-06-01T12:00:00.000Z");
    const { startMs, endMs } = getDoseActiveWindow(scheduled);

    expect(startMs).toBe(scheduled.getTime() - 5 * 60 * 1000);
    expect(endMs).toBe(scheduled.getTime() + 10 * 60 * 1000);
  });
});

describe("U13 — isUntakenDoseInActiveWindow (DTT: taken vs active window)", () => {
  const scheduled = new Date("2026-06-01T12:00:00.000Z");

  it("returns false for taken doses and true only inside the active window", () => {
    const untaken = makeDose("d1", scheduled, null);
    const taken = makeDose("d2", scheduled, scheduled);

    expect(isUntakenDoseInActiveWindow(untaken, new Date("2026-06-01T11:54:00.000Z"))).toBe(
      false
    );
    expect(isUntakenDoseInActiveWindow(untaken, new Date("2026-06-01T12:00:00.000Z"))).toBe(
      true
    );
    expect(isUntakenDoseInActiveWindow(untaken, new Date("2026-06-01T12:11:00.000Z"))).toBe(
      false
    );
    expect(isUntakenDoseInActiveWindow(taken, new Date("2026-06-01T12:00:00.000Z"))).toBe(
      false
    );
  });
});

describe("U14 — findActiveUntakenDose (ST: earliest active dose)", () => {
  it("returns the soonest untaken dose currently in the active window", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const med = createMedication({
      dosages: [
        {
          id: "dosage-a",
          timesOfDay: [{ hour: 9, minute: 0 }],
          amount: 1,
          unit: "mg",
          frequencyDays: 1,
          notes: null,
          doses: [
            makeDose("later", new Date("2026-06-01T12:05:00.000Z")),
            makeDose("earlier", new Date("2026-06-01T11:58:00.000Z")),
          ],
        },
      ],
    });

    const result = findActiveUntakenDose(med.dosages, now);

    expect(result?.dose.id).toBe("earlier");
  });
});

describe("U15 — findDoseById (EP: found vs missing)", () => {
  it("locates a dose by id or returns null when absent", () => {
    const med = createMedication();
    const doseId = med.dosages[0].doses[0].id;

    expect(findDoseById([med], doseId)?.dose.id).toBe(doseId);
    expect(findDoseById([med], "missing")).toBeNull();
  });
});

describe("U16 — flattenDosagesFromMedications (EP)", () => {
  it("returns all dosages across medications in order", () => {
    const med = createMedication();
    const flat = flattenDosagesFromMedications([med]);

    expect(flat).toHaveLength(1);
    expect(flat[0].id).toBe(med.dosages[0].id);
  });
});
