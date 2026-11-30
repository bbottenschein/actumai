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
