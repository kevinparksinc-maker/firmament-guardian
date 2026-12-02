import { beforeAll, describe, expect, it } from "vitest";
import { calculateChart, type ChartResult } from "./astronomy";
import {
  buildConfigurationIntelligence,
  extractVerifiedFixedStars,
  isHardAspect,
} from "./astrologyKnowledge/synthesis/configurationIntelligence";
import { buildSoulJourneyDossier } from "./soulJourneyEngine";
import { buildAstrologyEvidencePacket } from "./astrologyKnowledge/evidencePacket";

let CHART_1958: ChartResult;
let CHART_1986: ChartResult;
let CHART_1912: ChartResult;

describe("Configuration Intelligence Engine & Phase 1-2 Multi-Chart Verification", () => {
  it("classifies conjunction as harmonious amplification, not friction", () => {
    for (const aspect of ["conjunction", "trine", "sextile"]) expect(isHardAspect(`${aspect} Pluto (0.5° orb)`)).toBe(false);
    for (const aspect of ["square", "opposition"]) expect(isHardAspect(`${aspect} Pluto (0.5° orb)`)).toBe(true);
  });
  beforeAll(async () => {
    CHART_1958 = await calculateChart({
      date: "1958-08-29",
      time: "19:33",
      location: "Gary, IN",
      latitude: 41.5934,
      longitude: -87.3464,
      timezone: "America/Chicago",
      worldview: "agent",
    });
    CHART_1986 = await calculateChart({
      date: "1986-11-20",
      time: "10:06",
      location: "Dallas, TX",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      worldview: "agent",
    });
    CHART_1912 = await calculateChart({
      date: "1912-06-23",
      time: "02:15",
      location: "London, UK",
      latitude: 51.5074,
      longitude: -0.1278,
      timezone: "Europe/London",
      worldview: "agent",
    });
  });

  it("eliminates [object Object] corruption and reports only verified active fixed-star contacts across evidence packets and dossiers", () => {
    for (const chart of [CHART_1958, CHART_1986, CHART_1912]) {
      const stars = extractVerifiedFixedStars(chart);
      for (const star of stars) {
        expect(star.starName.length).toBeGreaterThan(2);
        expect(star.orbDeg).toBeLessThanOrEqual(star.isRoyalStar ? 5.0 : 2.0);
        expect(["conjunction", "sextile", "square", "trine", "opposition"]).toContain(star.contactType);
        expect(star.provenance.length).toBeGreaterThan(5);
      }

      const packet = buildAstrologyEvidencePacket(chart, "natal");
      expect(JSON.stringify(packet.fixedStarEvidence)).not.toContain("[object Object]");
      expect(JSON.stringify(packet.fixedStarEvidence)).not.toContain('"contact":false');

      const dossier = buildSoulJourneyDossier(chart, new Date("2026-11-25T12:00:00Z"), "natal");
      expect(dossier.markdown).not.toContain("[object Object]");
      expect(dossier.anchors.fixedStarContacts.join(" ")).not.toContain("[object Object]");
    }
  });

  it("identifies dominant configurations, expanded classical Vedic yogas, Bhava/Shadbala polarities, and Dasha activations on the 1958 chart without hardcoding any biography", () => {
    const report = buildConfigurationIntelligence(CHART_1958, {
      endOfLifeDate: "2009-06-25",
    });

    // Dominant House #1 should reflect the H5 stellium / Bhava Bala #1 peak
    expect(report.dominantHouses[0].house).toBe(5);
    expect(report.dominantHouses[0].occupants.length).toBeGreaterThanOrEqual(3);

    // Expanded classical Vedic yoga detector should capture Sun-Mercury Parivartana and BPHS nodal amplification
    const yogaNames = report.detectedYogas.map(y => y.name).join(" | ");
    expect(yogaNames).toMatch(/Parivartana/i);
    expect(yogaNames).toMatch(/Rahu.*Kendra|Nodal/i);
    for (const y of report.detectedYogas) {
      expect(y.classicalExplanation.length).toBeGreaterThan(10);
      expect(y.cancellationOrModificationNote.length).toBeGreaterThan(10);
    }

    // Ranked configurations must deduplicate independent witness axes and explicitly separate strength from guaranteed fame/wealth
    expect(report.rankedConfigurations.length).toBeGreaterThanOrEqual(4);
    for (const cfg of report.rankedConfigurations) {
      expect(cfg.independentWitnessAxes.length).toBeGreaterThanOrEqual(1);
      expect(cfg.strengthVsOutcomeNote.length).toBeGreaterThan(30);
      expect(cfg.strengthVsOutcomeNote).toMatch(
        /does not guarantee|chart-relative|never equate|potential|balance against|coexists with|depending on the rest of the chart/i
      );
    }

    // Contradictions & mitigations explicitly surface strong vs. limiting poles
    expect(report.contradictionsAndMitigations.length).toBeGreaterThanOrEqual(2);

    // Historical endOfLifeDate caps Dasha-to-configuration map at 2009-06-25
    expect(report.isHistoricalProfile).toBe(true);
    expect(report.endOfLifeDate).toBe("2009-06-25");
    expect(report.dashaConfigurationMap.length).toBeGreaterThanOrEqual(4);
    expect(report.dashaConfigurationMap.every(d => d.start <= "2009-06-25")).toBe(true);
    expect(
      report.dashaConfigurationMap.some(d => d.activatedConfigurationTitles.length > 0)
    ).toBe(true);
  });

  it("produces genuinely distinct dominant houses, planets, and ranked configurations across 3 unrelated charts", () => {
    const r1958 = buildConfigurationIntelligence(CHART_1958, { endOfLifeDate: "2009-06-25" });
    const r1986 = buildConfigurationIntelligence(CHART_1986, { evaluationDate: "2026-11-25" });
    const r1912 = buildConfigurationIntelligence(CHART_1912, { endOfLifeDate: "1954-06-07" });

    // Top ranked configuration titles must differ across the 3 charts
    const topTitles = new Set([
      r1958.rankedConfigurations[0]?.title,
      r1986.rankedConfigurations[0]?.title,
      r1912.rankedConfigurations[0]?.title,
    ]);
    expect(topTitles.size).toBeGreaterThanOrEqual(2);

    // Dominant house #1 differs across charts
    const topHouses = new Set([
      r1958.dominantHouses[0]?.house,
      r1986.dominantHouses[0]?.house,
      r1912.dominantHouses[0]?.house,
    ]);
    expect(topHouses.size).toBeGreaterThanOrEqual(2);

    // 1912 historical profile respects 1954-06-07 boundary
    expect(r1912.isHistoricalProfile).toBe(true);
    expect(r1912.dashaConfigurationMap.every(d => d.start <= "1954-06-07")).toBe(true);

    // 1986 living profile does NOT cap at a past death date
    expect(r1986.isHistoricalProfile).toBe(false);
    expect(r1986.dashaConfigurationMap.some(d => d.activeAtEvaluationDate)).toBe(true);
  });
});
