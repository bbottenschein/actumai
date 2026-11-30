import { describe, expect, it } from "vitest";
import { isValidSession, safeEqual, safeNextPath, sessionToken } from "./token";

describe("sessionToken", () => {
  it("ist stabil und hängt vom Passwort ab", async () => {
    const a = await sessionToken("geheim");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await sessionToken("geheim")).toBe(a);
    expect(await sessionToken("anders")).not.toBe(a);
  });
});

describe("isValidSession", () => {
  it("akzeptiert nur das passende Token", async () => {
    const token = await sessionToken("geheim");
    expect(await isValidSession(token, "geheim")).toBe(true);
    expect(await isValidSession(token, "anders")).toBe(false);
    expect(await isValidSession(undefined, "geheim")).toBe(false);
    expect(await isValidSession(token, "")).toBe(false);
  });
});

describe("safeEqual", () => {
  it("vergleicht Länge und Inhalt", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "ab")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("lässt nur interne Pfade zu", () => {
    expect(safeNextPath("/chancen")).toBe("/chancen");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("/\\evil")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});
