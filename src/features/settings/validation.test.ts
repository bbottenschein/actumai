import { describe, expect, it } from "vitest";
import { staffSchema, verwaltungSchema } from "./validation";

describe("verwaltungSchema", () => {
  it("trimmt und verlangt mindestens 2 Zeichen", () => {
    expect(verwaltungSchema.parse({ name: "  DonauHaus GmbH " }).name).toBe("DonauHaus GmbH");
    expect(verwaltungSchema.safeParse({ name: " a " }).success).toBe(false);
  });
});

describe("staffSchema", () => {
  it("Rolle ist optional", () => {
    expect(staffSchema.parse({ name: "M. Huber", rolle: "" })).toEqual({ name: "M. Huber", rolle: "" });
    expect(staffSchema.parse({ name: "S. Kraus", rolle: " Buchhaltung " }).rolle).toBe("Buchhaltung");
  });
  it("lehnt leere Namen ab", () => {
    expect(staffSchema.safeParse({ name: "", rolle: "" }).success).toBe(false);
  });
});
