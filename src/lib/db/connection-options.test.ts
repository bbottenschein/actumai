import { describe, expect, it } from "vitest";
import { connectionOptions } from "./connection-options";

describe("connectionOptions", () => {
  it("lokal ohne SSL, Supabase mit SSL; nie Prepared Statements", () => {
    expect(connectionOptions("postgresql://postgres@127.0.0.1:5433/postgres")).toEqual({ prepare: false, ssl: false });
    expect(connectionOptions("postgresql://postgres.abc:pw@aws-0-eu-central-1.pooler.supabase.com:6543/postgres")).toEqual({
      prepare: false,
      ssl: "require",
    });
  });
});
