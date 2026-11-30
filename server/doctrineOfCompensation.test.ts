import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  calculateDoctrineOfCompensation,
  LO_SHU_PLANES,
  DIGIT_TO_WU_XING,
} from "../shared/doctrineOfCompensation";
import { calculateChart, type ChartResult } from "./astronomy";
import { buildAstrologyEvidencePacket, formatEvidencePacket } from "./astrologyKnowledge/evidencePacket";
import {
  buildConfigurationIntelligence,
  extractVerifiedFixedStars,
} from "./astrologyKnowledge/synthesis/configurationIntelligence";
import { buildCompensationIntelligence } from "./astrologyKnowledge/synthesis/compensationEngine";
import { synthesizeChartForReading } from "./astrologyKnowledge/synthesis/readingBridge";
import * as interpretationPipeline from "./astrologyKnowledge/synthesis/interpretationPipeline";
import { narrateMasterSynthesis } from "./astrologyKnowledge/synthesis/narrative";
import { buildSoulJourneyDossier } from "./soulJourneyEngine";
import { evaluateBehavioralIntelligence } from "./astrologyKnowledge/behavioral/engine";

let CHART_1958: ChartResult;

describe("Doctrine of Absence, Concentration & Compensation + Royal Star & Historical Audit", () => {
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
  });

  it("calculates classical birth-date Lo Shu counts (1-9), excludes zeros, and inserts no derived numbers", () => {
    const result = calculateDoctrineOfCompensation({ birthDate: "1958-08-29" });
    expect(result.classicalLoShu.status).toBe("calculated");
    expect(result.classicalLoShu.derivedNumbersInserted).toBe(false);
    expect(result.classicalLoShu.zerosExcludedCount).toBe(1); // the '0' in '08'
    expect(result.classicalLoShu.totalCountedDigits).toBe(7); // 1,9,5,8,8,2,9

    // Exact digit counts for 1958-08-29: 1:1, 2:1, 3:0, 4:0, 5:1, 6:0, 7:0, 8:2, 9:2
    expect(
      Object.fromEntries(
        ([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map(d => [d, result.classicalLoShu.counts[d].count])
      )
    ).toEqual({
      1: 1,
      2: 1,
      3: 0,
      4: 0,
      5: 1,
      6: 0,
      7: 0,
      8: 2,
      9: 2,
    });

    // Absent / single / repeated classification
    expect(result.classicalLoShu.absentDigits).toEqual([3, 4, 6, 7]);
    expect(result.classicalLoShu.singleDigits).toEqual([1, 2, 5]);
    expect(result.classicalLoShu.repeatedDigits).toEqual([8, 9]);

    // All 8 Lo Shu planes checked
    expect(result.classicalLoShu.planes).toHaveLength(LO_SHU_PLANES.length);
    const silverDiag = result.classicalLoShu.planes.find(p => p.digits.join("-") === "2-5-8");
    expect(silverDiag?.status).toBe("complete"); // 2, 5, 8 all present
    const thoughtCol = result.classicalLoShu.planes.find(p => p.digits.join("-") === "4-3-8");
    expect(thoughtCol?.status).toBe("partial"); // 8 present; 3, 4 absent

    // Wu Xing totals: 1 Water; 2/5/8 Earth; 3/4 Wood; 6/7 Metal; 9 Fire
    expect(result.classicalLoShu.wuXingTotals.Wood.totalCount).toBe(0);
    expect(result.classicalLoShu.wuXingTotals.Earth.totalCount).toBe(4); // 2(1)+5(1)+8(2)
    expect(result.classicalLoShu.wuXingTotals.Fire.totalCount).toBe(2); // 9(2)
    expect(result.classicalLoShu.wuXingTotals.Water.totalCount).toBe(1); // 1(1)
    expect(result.classicalLoShu.wuXingTotals.Metal.totalCount).toBe(0);

    // Without birth name, name grid is explicitly not_calculated, and Wu Xing bridges cover absent Wood & Metal
    expect(result.classicalPythagorean.status).toBe("not_calculated");
    expect(result.customCombined.includesBirthName).toBe(false);
    expect(result.wuXingGraph.compensationBridges.length).toBeGreaterThan(0);
  });

  it("calculates independent Pythagorean birth-name grid, normalizes diacritics, and rejects unsupported scripts explicitly", () => {
    const plain = calculateDoctrineOfCompensation({
      birthDate: "1958-08-29",
      birthName: "Jose Alvares",
    });
    const accented = calculateDoctrineOfCompensation({
      birthDate: "1958-08-29",
      birthName: "José Álvares",
    });
    expect(plain.classicalPythagorean.status).toBe("calculated");
    expect(accented.classicalPythagorean.status).toBe("calculated");
    expect(
      ([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map(d => accented.classicalPythagorean.counts[d].count)
    ).toEqual(
      ([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map(d => plain.classicalPythagorean.counts[d].count)
    );
    expect(accented.classicalPythagorean.totalCountedLetters).toBe(11);

    // Unsupported non-Latin scripts must NOT be guessed or silently coerced
    for (const nonLatin of ["Иван Петров", "山田太郎", "محمد"]) {
      const res = calculateDoctrineOfCompensation({
        birthDate: "1990-05-14",
        birthName: nonLatin,
      });
      expect(res.classicalPythagorean.status).toBe("not_calculated");
      expect(res.classicalPythagorean.unsupportedScriptsDetected).toBe(true);
      expect(res.classicalPythagorean.unsupportedCharacters.length).toBeGreaterThan(0);
    }
  });

  it("retains separate source counts, totals, and proportions in custom_combined grid and computes Wu Xing & cross-source compensation", () => {
    const res = calculateDoctrineOfCompensation({
      birthDate: "1958-08-29",
      birthName: "Michael Joseph Jackson",
    });
    expect(res.classicalLoShu.status).toBe("calculated");
    expect(res.classicalPythagorean.status).toBe("calculated");
    expect(res.customCombined.status).toBe("calculated");
    expect(res.customCombined.includesBirthDate).toBe(true);
    expect(res.customCombined.includesBirthName).toBe(true);

    // Verify separate counts are preserved on every digit 1..9
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
      const bd = res.classicalLoShu.counts[d].count;
      const bn = res.classicalPythagorean.counts[d].count;
      const cell = res.customCombined.counts[d];
      expect(cell.birthDateCount).toBe(bd);
      expect(cell.birthNameCount).toBe(bn);
      expect(cell.combinedCount).toBe(bd + bn);
    }

    // Check raw totals & explicit non-comparability disclaimer
    expect(res.customCombined.rawTotals.birthDateTotal).toBe(7);
    expect(res.customCombined.rawTotals.birthNameTotal).toBe(20); // Michael(7)+Joseph(6)+Jackson(7)
    expect(res.customCombined.rawTotals.combinedTotal).toBe(27);
    expect(res.customCombined.nonComparabilityNotice).toMatch(/different|pool|proportions|custom/i);

    // Verify Wu Xing mapping integrity
    expect(DIGIT_TO_WU_XING[1]).toBe("Water");
    expect(DIGIT_TO_WU_XING[3]).toBe("Wood");
    expect(DIGIT_TO_WU_XING[4]).toBe("Wood");
    expect(DIGIT_TO_WU_XING[2]).toBe("Earth");
    expect(DIGIT_TO_WU_XING[5]).toBe("Earth");
    expect(DIGIT_TO_WU_XING[8]).toBe("Earth");
    expect(DIGIT_TO_WU_XING[6]).toBe("Metal");
    expect(DIGIT_TO_WU_XING[7]).toBe("Metal");
    expect(DIGIT_TO_WU_XING[9]).toBe("Fire");

    // Cross-source comparison identifies source-specific compensation (birth name fills absent date digits)
    expect(res.comparison.status).toBe("calculated");
    expect(res.comparison.sourceSpecificCompensation.length).toBeGreaterThan(0);
    expect(res.wuXingGraph.generationCycle).toHaveLength(5);
    expect(res.wuXingGraph.controlCycle).toHaveLength(5);
  });

  it("extracts BOTH Uranus-Regulus (~1.16 deg) and Venus-Regulus (~4.79 deg) Royal Star contacts with zero star self-contacts", () => {
    // 1. Direct verified fixed star extraction
    const verified = extractVerifiedFixedStars(CHART_1958);
    const uranusRegulus = verified.find(s => s.body === "Uranus" && s.starName === "Regulus");
    const venusRegulus = verified.find(s => s.body === "Venus" && s.starName === "Regulus");

    expect(uranusRegulus).toBeDefined();
    expect(uranusRegulus!.isRoyalStar).toBe(true);
    expect(uranusRegulus!.orbDeg).toBeGreaterThan(0.5);
    expect(uranusRegulus!.orbDeg).toBeLessThan(2.0);

    expect(venusRegulus).toBeDefined();
    expect(venusRegulus!.isRoyalStar).toBe(true);
    expect(venusRegulus!.orbDeg).toBeGreaterThan(3.5);
    expect(venusRegulus!.orbDeg).toBeLessThanOrEqual(5.0);

    // 2. Evidence Packet & Formatted Packet
    const packet = buildAstrologyEvidencePacket(
      CHART_1958,
      "What is my core life trajectory?",
      "natal",
      { birthName: "Michael Joseph Jackson" }
    );
    const fixedStarText = JSON.stringify(packet.fixedStarEvidence);
    expect(fixedStarText).toContain("Uranus");
    expect(fixedStarText).toContain("Venus");
    expect(fixedStarText).toContain("Regulus");
    expect(fixedStarText).not.toMatch(/Regulus\s+conjunct\s+Regulus/i);
    expect(packet.compensationReport?.numerology.classicalLoShu.status).toBe("calculated");
    expect(packet.compensationReport?.numerology.classicalPythagorean.status).toBe("calculated");

    const formatted = formatEvidencePacket(packet);
    expect(formatted).toContain("Uranus");
    expect(formatted).toContain("Venus");
    expect(formatted).toContain("Regulus");
    expect(formatted).toMatch(/Doctrine of Absence, Concentration & Compensation/i);

    // 3. Configuration Intelligence corroborates Royal Stars in BOTH Stellium Hub and Fixed Stars config
    const ci = buildConfigurationIntelligence(CHART_1958, {
      birthName: "Michael Joseph Jackson",
      endOfLifeDate: "2009-06-25",
    });
    const h5Stellium = ci.rankedConfigurations.find(c => c.id === "config:stellium-h5");
    expect(h5Stellium).toBeDefined();
    expect(h5Stellium!.independentWitnessAxes).toContain("royal-star-conjunction");
    expect(h5Stellium!.summary).toMatch(/Regulus/i);

    const fixedStarConfig = ci.rankedConfigurations.find(c => c.id === "config:verified-fixed-stars");
    expect(fixedStarConfig).toBeDefined();
    expect(fixedStarConfig!.summary).toMatch(/Uranus.*Regulus/i);
    expect(fixedStarConfig!.summary).toMatch(/Venus.*Regulus/i);

    // 4. Behavioral Engine has ZERO star-to-self contacts and captures natal planet Royal Star contacts
    const behavioral = evaluateBehavioralIntelligence(CHART_1958);
    const auditSerialized = JSON.stringify(behavioral);
    expect(auditSerialized).toMatch(/Uranus conjunct Royal Star Regulus/i);
    expect(auditSerialized).toMatch(/Venus conjunct Royal Star Regulus/i);
    expect(auditSerialized).not.toMatch(/Regulus conjunct Royal Star Regulus/i);
  });

  it("builds cross-method astrological compensation preserving native units and passes it through Soul Journey dossier (23 layers preserved)", () => {
    const comp = buildCompensationIntelligence(CHART_1958, {
      birthName: "Michael Joseph Jackson",
    });
    expect(comp.astrologyMethods.length).toBe(5);
    const keys = comp.astrologyMethods.map(s => s.methodKey);
    expect(keys).toEqual([
      "shadbala",
      "bhava-bala",
      "ashtakavarga",
      "planetary-dignity",
      "astrological-elements",
    ]);
    for (const method of comp.astrologyMethods) {
      expect(method.status).toBe("calculated");
      expect(method.nativeUnits.length).toBeGreaterThan(5);
    }

    // 4-Element zodiac distribution must explicitly avoid conflation with 5-phase Wu Xing
    const fourEl = comp.astrologyMethods.find(s => s.methodKey === "astrological-elements");
    expect(fourEl?.limitations).toMatch(/Wu Xing/i);

    // Soul Journey dossier integrates compensation + caps historical profile at 2009-06-25 + preserves 23 matrix layers
    const dossier = buildSoulJourneyDossier(
      CHART_1958,
      new Date("2026-11-29T12:00:00Z"),
      "natal",
      "Reveal complete lifetime karmic architecture",
      {
        birthName: "Michael Joseph Jackson",
        endOfLifeDate: "2009-06-25",
      }
    );
    expect(dossier.evidenceLedger.totalMatrixLayers).toBe(23);
    expect(dossier.anchors.compensationIntelligence).toBeDefined();
    expect(dossier.markdown).toContain("## A8. DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION");
    expect(dossier.markdown).toContain("Uranus");
    expect(dossier.markdown).toContain("Venus");
    expect(dossier.markdown).toContain("Regulus");

    // Historical end-of-life cap must eliminate post-2009 Mahadashas (no 2028-2046 future projection)
    expect(dossier.anchors.dasha.isHistoricalProfile).toBe(true);
    expect(dossier.anchors.dasha.endOfLifeDate).toBe("2009-06-25");
    for (const md of dossier.anchors.dasha.lifetimeMahadashas) {
      expect(md.start <= "2009-06-25").toBe(true);
    }
    expect(dossier.markdown).not.toMatch(/2028–2046|2028-2046/);
  });

  it("injects Configuration Intelligence, BOTH Royal Star contacts, Compensation doctrine, and historical 2009-06-25 cap into Master Synthesizer prompt", async () => {
    const { synthesis } = await synthesizeChartForReading(
      CHART_1958,
      "natal",
      "What is my core life trajectory, purpose, and highest calling?"
    );

    let capturedSystem = "";
    let capturedUser = "";
    const spy = vi
      .spyOn(interpretationPipeline, "runInterpretation")
      .mockImplementation(async (_kind: any, _synth: any, params: any) => {
        const msgs = params?.messages ?? [];
        capturedSystem = msgs.find((m: any) => m.role === "system")?.content ?? "";
        if (!capturedUser) {
          capturedUser = msgs.find((m: any) => m.role === "user")?.content ?? "";
        }
        return {
          choices: [
            {
              message: {
                content:
                  "**Originality Under Demanding Standards**\n\nCreative invention and relentless refinement define this life path from childhood through maturity, pairing rare visibility with serious personal integrity tests across every major turning point.",
              },
            },
          ],
        } as any;
      });

    try {
      const result = await narrateMasterSynthesis(
        synthesis,
        "What is my core life trajectory, purpose, and highest calling?",
        "",
        {
          birthName: "Michael Joseph Jackson",
          endOfLifeDate: "2009-06-25",
        }
      );

      expect(capturedSystem).toMatch(/ACTIVE VS\. PASSIVE FIXED-STAR DOCTRINE/i);
      expect(capturedSystem).toMatch(/DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION/i);
      expect(capturedSystem).toMatch(/HISTORICAL PROFILE & LIFETIME TIMELINE INTEGRITY/i);

      expect(capturedUser).toContain("PART 0: DETERMINISTIC CONFIGURATION INTELLIGENCE");
      expect(capturedUser).toContain("Uranus");
      expect(capturedUser).toContain("Venus");
      expect(capturedUser).toContain("Regulus");
      expect(capturedUser).toContain("DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION");
      expect(capturedUser).toContain("2009-06-25");
      expect(capturedUser).toMatch(/HISTORICAL PROFILE/i);
      expect(capturedUser).not.toMatch(/2028–2046|2028-2046/);
      expect(capturedUser).not.toMatch(/At age 6[0-9]/i);

      expect(result.configurationIntelligence).toBeDefined();
      expect(result.compensationIntelligence).toBeDefined();
      expect(
        result.configurationIntelligence!.verifiedFixedStars.some(
          s => s.body === "Uranus" && s.starName === "Regulus"
        )
      ).toBe(true);
      expect(
        result.configurationIntelligence!.verifiedFixedStars.some(
          s => s.body === "Venus" && s.starName === "Regulus"
        )
      ).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});
