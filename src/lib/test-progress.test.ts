import { describe, expect, it } from "vitest";
import { readProgressAnswers, shouldWarnGuest } from "./test-progress";

describe("guest exit rules", () => {
  it("warns throughout an unfinished guest test, even before the first answer", () => {
    expect(shouldWarnGuest(undefined, "test", {})).toBe(true);
    expect(shouldWarnGuest(undefined, "test", { "1": "acuerdo" })).toBe(true);
  });
  it("does not warn on normal completion or before starting", () => {
    expect(shouldWarnGuest(undefined, "result", { "1": "acuerdo" })).toBe(false);
    expect(shouldWarnGuest(undefined, "welcome", {})).toBe(false);
  });
  it("does not discard a signed-in account's progress", () => {
    expect(shouldWarnGuest("account-a", "test", { "1": "acuerdo" })).toBe(false);
  });
  it("restores only valid answer-shaped values", () => {
    expect(readProgressAnswers({ "1": "acuerdo", "2_0": true, "2_1": false, user_id: "other", "3": { bad: true } })).toEqual({ "1": "acuerdo", "2_0": true, "2_1": false });
    expect(readProgressAnswers(null)).toEqual({});
  });
});
