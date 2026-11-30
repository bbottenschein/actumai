import { describe, expect, it } from "vitest";
import { centToInput, parseEuroToCent } from "./money-input";

describe("parseEuroToCent", () => {
  it.each([
    ["78", 7800],
    ["78,5", 7850],
    ["78,00", 7800],
    ["78.00", 7800],
    ["1.234,56", 123456],
    ["1234,56", 123456],
    [" 85,00 € ", 8500],
    ["0,05", 5],
  ])("%s → %i", (input, cent) => expect(parseEuroToCent(input)).toBe(cent));

  it.each(["", "abc", "1,234", "12,345", "-5", "1.23.4"])("%s → ungültig", (input) =>
    expect(parseEuroToCent(input)).toBeNull(),
  );
});

describe("centToInput", () => {
  it("formatiert für Formulare", () => {
    expect(centToInput(7800)).toBe("78,00");
    expect(centToInput(5)).toBe("0,05");
    expect(centToInput(null)).toBe("");
  });
});
