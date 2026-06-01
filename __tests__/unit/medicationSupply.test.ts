import type { Medication } from "@/models/medication";
import {
  getDepletedMedications,
  isMedicationSupplyDepleted,
  medicationsAfterDoseTaken,
  medicationsAfterDoseUntaken,
} from "@/utils/medicationSupply";
import { createMedication } from "../helpers/mockUser";

describe("U5 — isMedicationSupplyDepleted (BVA: quantity 0 and 1)", () => {
  it("treats zero or negative quantity as depleted and positive quantity as in stock", () => {
    const inStock = createMedication({ quantity: 1 });
    const empty = createMedication({ quantity: 0 });
    const negative = createMedication({ quantity: -1 });

    expect(isMedicationSupplyDepleted(inStock)).toBe(false);
    expect(isMedicationSupplyDepleted(empty)).toBe(true);
    expect(isMedicationSupplyDepleted(negative)).toBe(true);
  });
});

describe("U6 — medicationsAfterDoseTaken (DTT: dose taken state)", () => {
  it("decrements quantity and records takenTime for the matching dose", () => {
    const med = createMedication({ quantity: 3 });
    const doseId = med.dosages[0].doses[0].id;
    const beforeTaken = med.dosages[0].doses[0].takenTime;

    const updated = medicationsAfterDoseTaken(
      [med],
      med.id,
      med.dosages[0].id,
      doseId
    );

    const updatedMed = updated[0] as Medication;
    const updatedDose = updatedMed.dosages[0].doses.find((d) => d.id === doseId);

    expect(updatedMed.quantity).toBe(2);
    expect(beforeTaken).toBeNull();
    expect(updatedDose?.takenTime).toBeInstanceOf(Date);
  });
});

describe("U17 — getDepletedMedications (EP; pairs with E3–E4)", () => {
  it("returns only medications at or below zero quantity", () => {
    const inStock = createMedication({ id: "in-stock", quantity: 5 });
    const empty = createMedication({ id: "empty", quantity: 0 });

    expect(getDepletedMedications([inStock, empty]).map((m) => m.id)).toEqual([
      "empty",
    ]);
  });
});

describe("U18 — medicationsAfterDoseUntaken (ST; undo taken dose)", () => {
  it("clears takenTime and restores supply by one", () => {
    const med = createMedication({ quantity: 2 });
    const dosageId = med.dosages[0].id;
    const doseId = med.dosages[0].doses[0].id;
    const taken = medicationsAfterDoseTaken([med], med.id, dosageId, doseId)[0];

    expect(taken.quantity).toBe(1);

    const restored = medicationsAfterDoseUntaken([taken], med.id, dosageId, doseId)[0];
    const dose = restored.dosages[0].doses.find((d) => d.id === doseId);

    expect(restored.quantity).toBe(2);
    expect(dose?.takenTime).toBeNull();
  });
});
