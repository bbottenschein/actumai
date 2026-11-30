import { describe, expect, it } from "vitest";
import { parseHoursToMinutes } from "./hours";

describe("parseHoursToMinutes", () => {
  it.each([
    ["3,8", 228],
    ["3.8", 228],
    ["0,5", 30],
    ["1", 60],
    ["2 h", 120],
    ["3,82", 229],
    ["1:45", 105],
    ["0,25", 15],
  ])("%s → %i", (input, min) => expect(parseHoursToMinutes(input)).toBe(min));

  it.each(["", "abc", "-1", "1:75", "3,8,1", "1000"])("%s → ungültig", (input) =>
    expect(parseHoursToMinutes(input)).toBeNull(),
  );
});
