import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/features/settings/queries", () => ({ listStaff: async () => [] }));

const { compareRuleKeys } = await import("./queries");

describe("compareRuleKeys", () => {
  it("sortiert Klausel-Nummern numerisch", () => {
    expect(["5.10", "5.9", "4.2", "6.1", "5.3"].sort(compareRuleKeys)).toEqual(["4.2", "5.3", "5.9", "5.10", "6.1"]);
  });
  it("kommt mit Buchstaben zurecht", () => {
    expect(["5.3a", "5.3"].sort(compareRuleKeys)).toEqual(["5.3", "5.3a"]);
  });
});
