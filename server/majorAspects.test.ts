import { describe, expect, it } from "vitest";
import { aspectBetween, minorAspectBetween } from "./astronomy";

describe("canonical major aspect scoring contract", () => {
  it.each([
    [0, "conjunction"],
    [60, "sextile"],
    [90, "square"],
    [120, "trine"],
    [180, "opposition"],
  ] as const)("recognizes %s° as %s", (angle, aspect) => {
    expect(aspectBetween(0, angle)).toEqual({ aspect, orb: 0 });
  });

  it("honors the five degree inclusive orb and zodiac wraparound", () => {
    expect(aspectBetween(359, 1)).toEqual({ aspect: "conjunction", orb: 2 });
    expect(aspectBetween(0, 125)?.aspect).toBe("trine");
    expect(aspectBetween(0, 125.01)).toBeNull();
  });

  it.each([30, 45, 72, 135, 150])("does not count %s° as a major aspect", angle => {
    expect(aspectBetween(0, angle)).toBeNull();
  });

  it("scores sextile as major once and keeps minor contacts half-weight", () => {
    expect(aspectBetween(0, 60)).toEqual({ aspect: "sextile", orb: 0 });
    expect(minorAspectBetween(0, 60)).toBeNull();
    expect(minorAspectBetween(0, 30)).toMatchObject({ aspect: "semisextile", weightMultiplier: 0.5 });
  });
});
