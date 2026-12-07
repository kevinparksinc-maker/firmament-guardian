import { describe, expect, it } from "vitest";
import {
  CHALDEAN_FACES,
  ELEMENTAL_DECANS,
  elementalDecanAtLongitude,
  formatLongitude,
  overlay,
  normalizeLongitude,
} from "../shared/hybrid";
import { equatorialMeridianAngles } from "./meridianAngles";
import { ascendantFromSunrise } from "./sunriseAscendant";
import { buildDivisionalCharts } from "./astrologyKnowledge/vedic/divisionalCharts";
import { elementalDecanTeaching, getDecanCanonByLongitude } from "./astrologyKnowledge/canon/decans36";

describe("Structural repair: angles and deterministic layers", () => {
  it("keeps all 36 primary decans consistent with the Canon and separate faces", () => {
    const expected =
      "Mars Sun Jupiter Venus Mercury Saturn Mercury Venus Saturn Moon Mars Jupiter Sun Jupiter Mars Mercury Saturn Venus Venus Saturn Mercury Mars Jupiter Moon Jupiter Mars Sun Saturn Venus Mercury Saturn Mercury Venus Jupiter Moon Mars".split(
        " "
      );
    expect(ELEMENTAL_DECANS).toHaveLength(36);
    for (let i = 0; i < 36; i++) {
      const d = elementalDecanAtLongitude(i * 10);
      expect(d.ruler).toBe(expected[i]);
      expect(overlay(i * 10 + 9.999).decan).toBe(d.label);
      expect(overlay(i * 10).chaldeanFace).toBe(CHALDEAN_FACES[i]);
      expect(elementalDecanTeaching(getDecanCanonByLongitude(i * 10)).label).toBe(d.label);
    }
    expect(elementalDecanAtLongitude(-0.1).index).toBe(36);
    expect(elementalDecanAtLongitude(360).index).toBe(1);
  });

  it("carries rounded arcminutes across degree and sign boundaries", () => {
    expect(formatLongitude(19 + 59.8 / 60)).toBe("Aries 20°00′");
    expect(formatLongitude(29 + 59.8 / 60)).toBe("Taurus 00°00′");
    expect(formatLongitude(359 + 59.8 / 60)).toBe("Aries 00°00′");
  });

  it("computes an independent mean meridian while preserving sunrise ASC", () => {
    expect(equatorialMeridianAngles(2451545, 0).midheaven).toBeCloseTo(280.46061837, 8);
    for (let i = 0; i < 360; i++) {
      const angles = equatorialMeridianAngles(2451545 + i * 100, i - 180);
      expect(normalizeLongitude(angles.imumCoeli - angles.midheaven)).toBeCloseTo(180, 8);
    }
    expect(
      ascendantFromSunrise({
        sunriseUtc: "2026-12-06T12:00:00Z",
        eventUtc: "2026-12-06T15:00:00Z",
        sunriseSunXYZ: { x: 1, y: 0, z: 0 },
        latitude: 32,
      }).ascendant
    ).toBe(45);
  });

  it("preserves valid houses and placements for 7200 divisional projections", () => {
    for (let i = 0; i < 360; i++)
      for (let j = 0; j < 4; j++) {
        const charts = buildDivisionalCharts({
          ascendantLongitude: i + j / 4,
          planets: [
            { name: "Sun", longitude: (i * 7 + j / 4) % 360 },
            { name: "Moon", longitude: (i * 13 + j / 2) % 360 },
          ],
        });
        expect(charts.map(c => c.division)).toEqual(["D1", "D2", "D3", "D9", "D10"]);
        for (const chart of charts) {
          expect(chart.houses).toHaveLength(12);
          expect(chart.placements).toHaveLength(2);
          expect(chart.placements.every(p => p.house >= 1 && p.house <= 12)).toBe(true);
        }
      }
  });
});
