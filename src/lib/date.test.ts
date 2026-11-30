import { describe, expect, it } from "vitest";
import { berlinDate, formatDate } from "./date";

describe("berlinDate", () => {
  it("nutzt die Berliner Tagesgrenze, nicht UTC", () => {
    // 23:30 UTC am 28.11. ist in Berlin schon der 29.11.
    expect(berlinDate(new Date("2026-11-28T23:30:00Z"))).toBe("2026-11-29");
    expect(berlinDate(new Date("2026-11-29T12:00:00Z"))).toBe("2026-11-29");
  });
  it("berücksichtigt die Sommerzeit", () => {
    expect(berlinDate(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02");
  });
});

describe("formatDate", () => {
  it("deutsches Format", () => {
    expect(formatDate("2026-11-03")).toBe("03.11.2026");
  });
});

describe("Berliner Ortszeit", () => {
  it("Winterzeit (UTC+1) und Sommerzeit (UTC+2)", async () => {
    const { berlinLocalToDate, dateToBerlinLocal, formatDateTimeShort } = await import("./date");
    expect(berlinLocalToDate("2026-11-03T08:42")!.toISOString()).toBe("2026-11-03T07:42:00.000Z");
    expect(berlinLocalToDate("2026-07-01T08:42")!.toISOString()).toBe("2026-07-01T06:42:00.000Z");
    expect(dateToBerlinLocal(new Date("2026-11-03T07:42:00Z"))).toBe("2026-11-03T08:42");
    expect(formatDateTimeShort(new Date("2026-11-03T07:42:00Z"))).toBe("03.11. 08:42");
  });
  it("Tag der Zeitumstellung und ungültige Eingaben", async () => {
    const { berlinLocalToDate } = await import("./date");
    expect(berlinLocalToDate("2026-10-25T12:00")!.toISOString()).toBe("2026-10-25T11:00:00.000Z");
    expect(berlinLocalToDate("2026-03-29T12:00")!.toISOString()).toBe("2026-03-29T10:00:00.000Z");
    expect(berlinLocalToDate("03.11.2026 08:42")).toBeNull();
  });
  it("addDays über Monats- und Jahresgrenzen", async () => {
    const { addDays } = await import("./date");
    expect(addDays("2026-11-03", 14)).toBe("2026-11-17");
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
  });
});
