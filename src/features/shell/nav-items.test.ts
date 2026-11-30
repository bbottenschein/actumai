import { describe, expect, it } from "vitest";
import { isActive } from "./nav-items";

describe("isActive", () => {
  it("Übersicht nur auf der Startseite", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/chancen")).toBe(false);
  });
  it("Bereiche inklusive Unterseiten, aber ohne Namensverwandte", () => {
    expect(isActive("/faelle", "/faelle/F-2611-048")).toBe(true);
    expect(isActive("/faelle", "/faelle")).toBe(true);
    expect(isActive("/faelle", "/faellexyz")).toBe(false);
  });
});
