import { describe, expect, it } from "vitest";
import { CLASSICAL_BHAVA_RULES, classicalBhavaRule } from "./classicalBhavaPhala";

describe("local classical life-result canon", () => {
  it("contains 54 unique planet and house rules", () => {
    expect(CLASSICAL_BHAVA_RULES).toHaveLength(54);
    expect(new Set(CLASSICAL_BHAVA_RULES.map(r => r.id)).size).toBe(54);
    expect(new Set(CLASSICAL_BHAVA_RULES.map(r => r.planet + ":" + r.house)).size).toBe(54);
  });
  it("follows the explicit Venus-to-Jupiter cross-reference in chapter XX", () => {
    const r = classicalBhavaRule("Venus", 10);
    expect(r?.verse).toBe("XX.8, referring to XX.7");
    expect(r?.teaching).toContain("wealth");
    expect(r?.valence).toBe("supportive");
  });
  it("preserves adverse and mixed teachings instead of replacing them", () => {
    expect(classicalBhavaRule("Jupiter", 3)?.valence).toBe("challenging");
    expect(classicalBhavaRule("Venus", 7)?.valence).toBe("mixed");
    expect(classicalBhavaRule("Saturn", 2)?.teaching).toContain("seizure");
  });
  it("does not invent missing rules, invalid houses or unsupported bodies", () => {
    expect(classicalBhavaRule("Saturn", 1)).toBeUndefined();
    expect(classicalBhavaRule("Venus", 13)).toBeUndefined();
    expect(classicalBhavaRule("Venus", NaN)).toBeUndefined();
    expect(classicalBhavaRule("Venus", 1.5)).toBeUndefined();
    expect(classicalBhavaRule("Rahu", 10)).toBeUndefined();
  });
});
