import { describe, expect, it } from "vitest";
import { type Counts, firstSteps, nextStep } from "./steps";

const empty: Counts = {
  verwaltungName: "",
  staff: 0,
  mandate: 0,
  bestaetigteRegeln: 0,
  aktivitaeten: 0,
  zugeordnet: 0,
  zeiteintraege: 0,
  freigegeben: 0,
  exporte: 0,
};

describe("firstSteps", () => {
  it("leere App: nichts erledigt, Schritt 1 ist der nächste", () => {
    const steps = firstSteps(empty);
    expect(steps).toHaveLength(8);
    expect(steps.every((s) => !s.done)).toBe(true);
    expect(nextStep(steps)?.nr).toBe(1);
  });

  it("Schritt 1 braucht Namen und mindestens eine Person", () => {
    expect(firstSteps({ ...empty, verwaltungName: "DonauHaus" })[0].done).toBe(false);
    expect(firstSteps({ ...empty, staff: 2 })[0].done).toBe(false);
    expect(firstSteps({ ...empty, verwaltungName: "DonauHaus", staff: 2 })[0].done).toBe(true);
  });

  it("alles erledigt: kein nächster Schritt", () => {
    const all: Counts = {
      verwaltungName: "X",
      staff: 1,
      mandate: 1,
      bestaetigteRegeln: 3,
      aktivitaeten: 14,
      zugeordnet: 13,
      zeiteintraege: 1,
      freigegeben: 1,
      exporte: 1,
    };
    expect(nextStep(firstSteps(all))).toBeNull();
  });
});
