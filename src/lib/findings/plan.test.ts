import { describe, expect, it } from "vitest";
import type { EngineResult } from "@/lib/engine/types";
import { planFinding } from "./plan";

const fund = (status: "neu" | "wartet" | "verworfen", extra: Partial<Extract<EngineResult, { kind: "fund" }>> = {}): EngineResult => ({
  kind: "fund",
  status,
  wartegrund: status === "wartet" ? "zeit_fehlt" : null,
  verwurfsgrund: status === "verworfen" ? "bereits berechnet (Rechnung R-1)" : null,
  positions: [],
  summeCent: 0,
  zeitOffen: status === "wartet",
  pruefschritte: [],
  freigabeMoeglich: false,
  ...extra,
});

describe("planFinding", () => {
  it("nichts zu tun ohne Ergebnis und ohne Funde", () => {
    expect(planFinding([], { kind: "nichts", grund: "x" })).toEqual({ type: "nichts" });
  });

  it("neuer Fund, wenn es noch keinen gibt", () => {
    expect(planFinding([], fund("neu", { summeCent: 43040 }))).toMatchObject({ type: "speichern", findingId: null, status: "neu", summeCent: 43040 });
  });

  it("offener Fund wird aktualisiert; „in Prüfung“ bleibt, „wartet“ setzt sich durch", () => {
    const inPruefung = [{ id: "CH-1", status: "in_pruefung" as const, positionen: 3, manuell: false }];
    expect(planFinding(inPruefung, fund("neu"))).toMatchObject({ findingId: "CH-1", status: "in_pruefung" });
    expect(planFinding(inPruefung, fund("wartet"))).toMatchObject({ findingId: "CH-1", status: "wartet", wartegrund: "zeit_fehlt" });
    expect(planFinding([{ id: "CH-1", status: "wartet", positionen: 2, manuell: false }], fund("neu"))).toMatchObject({ status: "neu" });
  });

  it("offener Fund verschwindet, wenn nichts mehr abzurechnen ist", () => {
    expect(planFinding([{ id: "CH-1", status: "neu", positionen: 1, manuell: false }], { kind: "nichts", grund: "x" })).toEqual({
      type: "loeschen",
      loeschen: ["CH-1"],
    });
  });

  it("eingefrorene Funde werden nie angefasst", () => {
    const frozen = [{ id: "CH-1", status: "exportiert" as const, positionen: 3, manuell: false }];
    expect(planFinding(frozen, { kind: "nichts", grund: "x" })).toEqual({ type: "nichts" });
    // Nachtrag nach Export: neuer Fund daneben
    expect(planFinding(frozen, fund("neu"))).toMatchObject({ type: "speichern", findingId: null, loeschen: [] });
    // alles schon exportiert: kein zusätzlicher „verworfen“-Fund
    expect(planFinding(frozen, fund("verworfen"))).toEqual({ type: "nichts" });
  });

  it("Lindenhof: verworfen nur, wenn der Vorgang noch keinen Fund hat – und nur einmal", () => {
    expect(planFinding([], fund("verworfen"))).toMatchObject({ type: "speichern", findingId: null, status: "verworfen" });
    const auto = [{ id: "CH-9", status: "verworfen" as const, positionen: 0, manuell: false }];
    expect(planFinding(auto, fund("verworfen"))).toMatchObject({ findingId: "CH-9", loeschen: [] });
  });

  it("offener Fund wird verworfen, sobald alles schon berechnet ist", () => {
    expect(planFinding([{ id: "CH-1", status: "neu", positionen: 1, manuell: false }], fund("verworfen"))).toMatchObject({
      findingId: "CH-1",
      status: "verworfen",
      positions: [],
    });
  });

  it("automatisch verworfener Fund fällt weg, wenn wieder etwas offen ist; doppelte offene werden bereinigt", () => {
    const existing = [
      { id: "CH-1", status: "neu" as const, positionen: 1, manuell: false },
      { id: "CH-2", status: "wartet" as const, positionen: 0, manuell: false },
      { id: "CH-9", status: "verworfen" as const, positionen: 0, manuell: false },
      { id: "CH-5", status: "verworfen" as const, positionen: 0, manuell: true }, // von Hand verworfen
    ];
    expect(planFinding(existing, fund("neu"))).toMatchObject({ findingId: "CH-1", loeschen: ["CH-2", "CH-9"] });
    expect(planFinding(existing, { kind: "nichts", grund: "x" })).toEqual({ type: "loeschen", loeschen: ["CH-1", "CH-2", "CH-9"] });
  });
});
