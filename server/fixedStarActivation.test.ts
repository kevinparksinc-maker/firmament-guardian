import { ASTROLOGER_DIRECTIVE } from "./astrologerDirective";
import { beforeAll, describe, expect, it } from "vitest";
import { calculateChart, type ChartResult } from "./astronomy";
import { FIXED_STARS } from "../shared/hybrid";
import {
  FIXED_STAR_CANON_RECORDS,
  classifyChartFixedStars,
} from "./astrologyKnowledge/canon/fixedStarsAndLots";
import {
  buildAstrologyEvidencePacket,
  formatCompactEvidencePacket,
} from "./astrologyKnowledge/evidencePacket";
import { buildUnifiedMasterChart } from "./masterChart/builder";
import { applyMethodRules } from "./astrologyKnowledge/synthesis/methodRules";
import { buildConfigurationIntelligence } from "./astrologyKnowledge/synthesis/configurationIntelligence";
import { evaluateBehavioralIntelligence } from "./astrologyKnowledge/behavioral/engine";
import { buildSoulJourneyDossier, SOUL_JOURNEY_SYSTEM_INSTRUCTIONS } from "./soulJourneyEngine";
import { MASTER_NARRATIVE_SYSTEM_INSTRUCTION } from "./astrologyKnowledge/synthesis/narrative";
import { calculateEnergyStarsAndLots } from "../shared/energyStarsAndLots";

let CHART_1958: ChartResult;
let CHART_1986: ChartResult;
let CHART_1912: ChartResult;

describe("Canonical 30-Star Fixed-Star Activation & Passive Exclusion Architecture", () => {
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

  it("provides full classical symbolic doctrine for ALL 30 canonical fixed stars with zero unverified fallbacks", () => {
    expect(FIXED_STARS).toHaveLength(30);
    expect(FIXED_STAR_CANON_RECORDS).toHaveLength(30);

    for (const [starName, expectedLon] of FIXED_STARS) {
      const record = FIXED_STAR_CANON_RECORDS.find(r => r.name === starName);
      expect(record, `Missing canon record for ${starName}`).toBeDefined();
      expect(record!.firmamentLockedLongitude).toBe(expectedLon);
      expect(record!.ptolemaicPlanetaryNature).not.toBe("Not yet source-verified");
      expect(record!.traditionalMeaning.length).toBeGreaterThan(20);
      expect(record!.giftWhenIntegrated.length).toBeGreaterThan(15);
      expect(record!.nemesisOrTest.length).toBeGreaterThan(15);
      expect(record!.constellation.length).toBeGreaterThan(2);
    }
  });

  it("cleanly partitions all 30 stars into Active Configurations vs Passive Placements (never star-to-self)", () => {
    for (const chart of [CHART_1958, CHART_1986, CHART_1912]) {
      const classified = classifyChartFixedStars(chart);
      const activeNames = new Set(classified.activeConfigurations.map(c => c.starName));
      const passiveNames = new Set(classified.passivePlacements.map(p => p.starName));

      expect(activeNames.size + passiveNames.size).toBe(30);
      for (const name of activeNames) {
        expect(passiveNames.has(name)).toBe(false);
      }

      const planetNames = new Set(chart.movingBodies.map(b => b.name));
      for (const cfg of classified.activeConfigurations) {
        expect(cfg.classification).toBe("active");
        expect(planetNames.has(cfg.body)).toBe(true);
        expect(cfg.body).not.toBe(cfg.starName);
        expect(cfg.orbDeg).toBeLessThanOrEqual(cfg.isRoyalStar ? 5.0 : 2.0);
        expect(["conjunction", "sextile", "square", "trine", "opposition"]).toContain(cfg.aspect);
      }

      for (const passive of classified.passivePlacements) {
        expect(passive.classification).toBe("passive");
        expect(passive.starHouse).toBeGreaterThanOrEqual(1);
        expect(passive.starHouse).toBeLessThanOrEqual(12);
        expect(passive.exclusionReason).toMatch(/passive/i);
      }
    }
  });

  it("includes ALL active planetary fixed-star configurations (including non-Royal stars and non-conjunction major aspects) with zero silent omissions across the entire pipeline", async () => {
    for (const chart of [CHART_1958, CHART_1986, CHART_1912]) {
      const classified = classifyChartFixedStars(chart);
      const expectedKeys = new Set(
        classified.activeConfigurations.map(c => `${c.body}:${c.aspect}:${c.starName}`)
      );

      // Must detect active planetary fixed-star configurations including non-Royal stars & major aspects
      expect(classified.activeConfigurations.length).toBeGreaterThan(0);
      expect(classified.activeConfigurations.some(c => !c.isRoyalStar)).toBe(true);
      expect(classified.activeConfigurations.some(c => c.aspect !== "conjunction")).toBe(true);

      // 1. Evidence packet + compact formatter (zero truncation)
      const packet = buildAstrologyEvidencePacket(chart, "natal");
      expect(packet.fixedStarEvidence.length).toBe(classified.activeConfigurations.length);
      const compactText = formatCompactEvidencePacket(packet);
      for (const cfg of classified.activeConfigurations) {
        expect(compactText).toContain(cfg.starName);
      }

      // 2. Configuration Intelligence (complete 5-part synthesis bundle + zero truncation)
      const ci = buildConfigurationIntelligence(chart);
      expect(ci.verifiedFixedStars.length).toBe(classified.activeConfigurations.length);
      expect(ci.passiveFixedStars.length).toBe(classified.passivePlacements.length);
      const ciKeys = new Set(
        ci.verifiedFixedStars.map(s => `${s.body}:${s.contactType}:${s.starName}`)
      );
      expect(ciKeys).toEqual(expectedKeys);

      for (const s of ci.verifiedFixedStars) {
        expect(s.classification).toBe("active");
        expect(s.bodySign.length).toBeGreaterThan(2);
        expect(s.bodyHouse).toBeGreaterThanOrEqual(1);
        expect(s.bodyFunction.length).toBeGreaterThan(10);
        expect(s.bodyDignity.length).toBeGreaterThan(2);
        expect(s.aspectNature.length).toBeGreaterThan(10);
        expect(s.traditionalMeaning.length).toBeGreaterThan(15);
        expect(["primary", "supporting", "standalone-active"]).toContain(s.emphasisTier);
      }

      // Corroboration determines emphasis ordering (descending corroborationScore)
      for (let i = 1; i < ci.verifiedFixedStars.length; i++) {
        expect(ci.verifiedFixedStars[i - 1].corroborationScore).toBeGreaterThanOrEqual(
          ci.verifiedFixedStars[i].corroborationScore
        );
      }

      // 3. Master Chart Builder + Method Rules (active emitted, passive excluded)
      const masterChart = await buildUnifiedMasterChart({
        ...chart.input,
        mode: "natal",
      });
      const starLayer = masterChart.layers["fixed-stars-royal-watchers"];
      expect(starLayer).toBeDefined();
      const ruleFindings = applyMethodRules(starLayer, masterChart);
      expect(ruleFindings.length).toBe(classified.activeConfigurations.length);

      // 4. Soul Journey Engine dossier (lossless active configs in anchors AND Part A6 markdown)
      const sj = buildSoulJourneyDossier(chart, new Date("2026-11-25T12:00:00Z"), "natal");
      expect(sj.anchors.verifiedFixedStars.length).toBe(classified.activeConfigurations.length);
      expect(sj.anchors.passiveFixedStars?.length).toBe(classified.passivePlacements.length);
      expect(sj.evidenceLedger.totalMatrixLayers).toBe(23);
      for (const cfg of classified.activeConfigurations) {
        expect(sj.markdown).toContain(cfg.starName);
      }

      // 5. Behavioral Engine System 9 audit
      const behavioral = evaluateBehavioralIntelligence(chart);
      const fixedStarSystem = behavioral.convergenceSimulationLab.sixteenSystems.find(
        s => s.system === "9. Fixed Stars"
      );
      expect(fixedStarSystem).toBeDefined();
      expect(fixedStarSystem!.status).toBe("convergent");
      for (const cfg of classified.activeConfigurations) {
        expect(fixedStarSystem!.evidenceSummary).toContain(cfg.starName);
      }

      // 6. Shared Energy Stars & Lots UI position layer
      const energy = calculateEnergyStarsAndLots(chart);
      expect(energy.natalStarPositions).toHaveLength(30);
      const activePosCount = energy.natalStarPositions.filter(
        p => p.activationStatus === "active"
      ).length;
      expect(activePosCount).toBe(
        new Set(classified.activeConfigurations.map(c => c.starName)).size
      );
    }
  });

  it("strictly excludes Passive Fixed-Star Placements—even Royal Stars—from synthesis engines while keeping them in chart details", async () => {
    // Firmament-locked Royal Stars sit at 45° (Aldebaran), 135° (Regulus), 225.0167° (Antares), 315° (Fomalhaut).
    // 0.0° Aries, 179.1° (Spica exact), and 239.1° (exact 60° sextile to Spica) are all >14° away from every
    // major aspect (0/60/90/120/180°) to ALL 4 Royal Stars, making all 4 Royal Stars strictly PASSIVE,
    // while non-Royal Spica (179.1°) is ACTIVE via Venus conjunction (0.00° orb) and Mars sextile (0.00° orb).
    const syntheticChart: ChartResult = {
      ...CHART_1958,
      movingBodies: CHART_1958.movingBodies.map(body => {
        if (body.name === "Venus") {
          return { ...body, longitude: 179.1, display: "Virgo 29°06′", sign: "Virgo", house: 5 };
        }
        if (body.name === "Mars") {
          return { ...body, longitude: 239.1, display: "Scorpio 29°06′", sign: "Scorpio", house: 10 };
        }
        return { ...body, longitude: 0.0, display: "Aries 00°00′", sign: "Aries", house: 1 };
      }),
    };

    const classified = classifyChartFixedStars(syntheticChart);

    // Every single Royal Star must be PASSIVE in this synthetic chart
    for (const royalName of ["Aldebaran", "Regulus", "Antares", "Fomalhaut"]) {
      expect(
        classified.activeConfigurations.some(c => c.starName === royalName),
        `Passive Royal Star ${royalName} leaked into activeConfigurations`
      ).toBe(false);
      expect(
        classified.passivePlacements.some(p => p.starName === royalName && p.isRoyalStar),
        `Passive Royal Star ${royalName} missing from passivePlacements`
      ).toBe(true);
    }

    // Non-Royal Spica (179.1°) MUST be ACTIVE via both Venus conjunction and Mars sextile
    expect(
      classified.activeConfigurations.some(
        c => c.starName === "Spica" && c.body === "Venus" && c.aspect === "conjunction"
      )
    ).toBe(true);
    expect(
      classified.activeConfigurations.some(
        c => c.starName === "Spica" && c.body === "Mars" && c.aspect === "sextile"
      )
    ).toBe(true);

    // Passive Royal Stars must NOT appear in evidencePacket, configIntelligence.verifiedFixedStars, or methodRules findings
    const packet = buildAstrologyEvidencePacket(syntheticChart, "natal");
    for (const royalName of ["Aldebaran", "Regulus", "Antares", "Fomalhaut"]) {
      expect(packet.fixedStarEvidence.some(e => e.subject.includes(royalName))).toBe(false);
    }
    expect(packet.fixedStarEvidence.some(e => e.subject.includes("Spica"))).toBe(true);

    const ci = buildConfigurationIntelligence(syntheticChart);
    for (const royalName of ["Aldebaran", "Regulus", "Antares", "Fomalhaut"]) {
      expect(ci.verifiedFixedStars.some(s => s.starName === royalName)).toBe(false);
      expect(ci.passiveFixedStars.some(p => p.starName === royalName)).toBe(true);
    }
    expect(ci.verifiedFixedStars.some(s => s.starName === "Spica" && s.contactType === "conjunction")).toBe(true);
    expect(ci.verifiedFixedStars.some(s => s.starName === "Spica" && s.contactType === "sextile")).toBe(true);

    // Method Rules evaluated on synthetic layer must skip all passive Royal Stars and emit Spica active aspects
    const baseSnapshot = await buildUnifiedMasterChart({ ...CHART_1958.input, mode: "natal" });
    const baseStarLayer = baseSnapshot.layers["fixed-stars-royal-watchers"];
    const syntheticStarLayer = {
      ...baseStarLayer,
      results: FIXED_STARS.map(([starName]) => {
        const contacts = classified.activeConfigurations
          .filter(c => c.starName === starName)
          .map(c => ({
            body: c.body,
            aspect: c.aspect,
            orb: c.orbDeg,
            aspectNature: c.aspectNature,
            bodySign: c.bodySign,
            bodyHouse: c.bodyHouse,
          }));
        return {
          name: starName,
          classification: contacts.length > 0 ? "active" : "passive",
          contacts,
        };
      }),
    };
    const syntheticFindings = applyMethodRules(syntheticStarLayer, baseSnapshot);
    for (const royalName of ["Aldebaran", "Regulus", "Antares", "Fomalhaut"]) {
      expect(
        syntheticFindings.some(f => f.judgment.includes(royalName) || f.subject.includes(royalName))
      ).toBe(false);
    }
    expect(
      syntheticFindings.some(f => f.judgment.includes("Spica") || f.subject.includes("Spica"))
    ).toBe(true);

    // Chart detail UI layer MUST still display all 4 passive Royal Stars as "passive"
    const energy = calculateEnergyStarsAndLots(syntheticChart);
    for (const royalName of ["Aldebaran", "Regulus", "Antares", "Fomalhaut"]) {
      const pos = energy.natalStarPositions.find(p => p.starName === royalName)!;
      expect(pos).toBeDefined();
      expect(pos.activationStatus).toBe("passive");
      expect(pos.personalHouseReading).toMatch(/Passive Fixed-Star Placement/i);
    }
    expect(energy.natalStarPositions.find(p => p.starName === "Spica")!.activationStatus).toBe("active");

    // Method-specific activation tests above remain intact; narrative authority is the approved master.
    expect(MASTER_NARRATIVE_SYSTEM_INSTRUCTION.startsWith(ASTROLOGER_DIRECTIVE)).toBe(true);
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.startsWith(ASTROLOGER_DIRECTIVE)).toBe(true);
    expect(ASTROLOGER_DIRECTIVE).toContain("standalone stars and Lots");
  });

  it("distinguishes independent witnesses from geometrically coupled contacts without inflating significance on the 1958 natal chart", async () => {
    const { auditFixedStarNarrativeCoverage } = await import(
      "./astrologyKnowledge/synthesis/fixedStarSynthesis"
    );
    const { validateSoulJourneyDraft } = await import("./soulJourneyEngine");

    const ci = buildConfigurationIntelligence(CHART_1958);
    const plan = ci.fixedStarSynthesisPlan;

    // Calculation engine untouched: still exactly 37 qualifying active contacts across 21 active stars
    expect(ci.verifiedFixedStars).toHaveLength(37);
    expect(plan.witnessSummary.totalActiveContacts).toBe(37);
    expect(plan.witnessSummary.uniqueActiveStars).toBe(21);
    expect(plan.witnessSummary.domainGroupCount).toBe(7);

    // Geometric deduplication collapses 37 contacts to 16 independent domain-level witness axes (zero artificial inflation)
    expect(plan.witnessSummary.domainLevelIndependentAxes).toBeLessThan(plan.witnessSummary.totalActiveContacts);
    expect(plan.witnessSummary.domainLevelIndependentAxes).toBe(16);

    // House 5 (Mercury, Venus, Uranus): 21 contacts consolidate into 6 independent domain witness axes
    // (Royal Cross across Uranus+Venus = 1; 26°-28° Fixed Cross on Mercury = 1; Sirius/Canopus/Vega 180° axis on Venus = 1;
    //  Castor/Pollux cluster on Mercury = 1; Zubenelgenubi on Venus = 1; Alhena on Uranus = 1)
    const h5 = plan.domainGroups.find(g => g.house === 5);
    expect(h5).toBeDefined();
    expect(h5!.totalContacts).toBe(21);
    expect(h5!.domainIndependentWitnessCount).toBe(6);
    expect(h5!.bodies.sort()).toEqual(["Mercury", "Uranus", "Venus"]);

    // Royal Cross (Regulus/Antares/Aldebaran/Fomalhaut) across conjunct Uranus + Venus = 1 coupled axis (8 contacts)
    const royalH5 = h5!.witnessClusters.find(cl => cl.isRoyalAxis);
    expect(royalH5).toBeDefined();
    expect(royalH5!.contacts).toHaveLength(8);
    expect(royalH5!.couplingType).toBe("locked-cross-axis");

    // House 6 (Sun + Pluto 0.59° conjunction both trining Altair) = 1 shared axis (2 contacts)
    const h6 = plan.domainGroups.find(g => g.house === 6);
    expect(h6).toBeDefined();
    expect(h6!.totalContacts).toBe(2);
    expect(h6!.domainIndependentWitnessCount).toBe(1);
    expect(h6!.witnessClusters[0].couplingType).toBe("shared-planet-conjunction");

    // Audit MUST FAIL on a Regulus-only narrative (reproducing the exact delivery omission bug)
    const regulusOnlyAudit = auditFixedStarNarrativeCoverage(
      [
        {
          id: "section-1",
          title: "Creative Sovereignty",
          text: "Your creative originality carries magnanimous authority and public distinction, tested whenever you feel tempted toward petty retaliation.",
          findingIds: [],
        },
      ],
      plan
    );
    expect(regulusOnlyAudit.passed).toBe(false);
    expect(regulusOnlyAudit.omittedContactCount).toBeGreaterThanOrEqual(30);
    expect(regulusOnlyAudit.omittedSummary.length).toBeGreaterThanOrEqual(5);

    // Generic motifs and even matching IDs cannot prove the specific relationships were interpreted.
    const fullDomainSections = [
      {
        id: "dharma-and-destiny",
        title: "Originality, Enchantment and Principled Vision",
        text:
          "Your creative engine demands magnanimous authority without stooping to petty retaliation, anchored in uncompromising honesty, strategic intensity under high-stakes pressure, and a transcendent vision meant to leave an enduring cultural imprint. " +
          "You stand outside mainstream consensus through principled dissent and inquisitive, restless curiosity, speaking with fearless strategic candor while using calibrated structure and radiant composure to unite disparate efforts into a coherent whole. " +
          "Your musical and aesthetic refinement carries captivating creative presence and scorching, high-wattage visibility that requires steady long-horizon navigation so intense devotion never tips into burnout. " +
          "At the same time, you carry a deeply felt humanitarian mission step by step, fight systemic inequities with unflinching fairness, pair nimble storytelling wit with battle-tested endurance under harsh criticism, and guard hard-won credibility with a steady mental anchor against recklessness.",
        findingIds: h5!.witnessClusters.flatMap(cl => cl.contacts.map(c => c.evidenceId)),
      },
      {
        id: "artha-karma-mastery",
        title: "Soaring Execution and Practical Craft",
        text:
          "In daily craft and material building, you pair bold daring and decisive risks for sudden ascent with hands-on technical mastery and instructive craftsmanship that requires continual effort to maintain.",
        findingIds: [],
      },
      {
        id: "kama-moksha-legacy",
        title: "Public Mirror, Crisis Poise and Inner Sanctuary",
        text:
          "In alliances and high-pressure turning points, quick-witted resourcefulness helps you seize fleeting openings and consolidate gains before they evaporate, while protective ferocity lets you face terrifying realities and protect the vulnerable without blinking.",
        findingIds: [],
      },
    ];

    const fullAudit = auditFixedStarNarrativeCoverage(fullDomainSections, plan);
    expect(fullAudit.passed).toBe(false);
    expect(fullAudit.interpretedContactCount).toBe(0);
    expect(fullAudit.omittedContactCount).toBe(37);

    const relationalAudit = auditFixedStarNarrativeCoverage([{
      id: "specific", title: "Creative distinction",
      text: "Uranus square Antares puts your creative originality under high-stakes pressure; you can use bold experiments to improve your work rather than manufacture a crisis.",
      findingIds: [],
    }], plan);
    expect(relationalAudit.interpretedContactCount).toBe(1);
    expect(relationalAudit.contacts.find(c => c.body === "Uranus" && c.starName === "Antares")?.status).toBe("interpreted");
    expect(relationalAudit.contacts.find(c => c.body === "Moon" && c.starName === "Antares")?.status).toBe("omitted");

    // Soul Journey validator must reject a draft with missing fixed-star coverage & bare config ID bridge
    const mockDraft = {
      controllingThesis: "A life built around original artistic expression tested by demanding daily craft.",
      soulEvolutionArc: {
        releasing: "Old habits of solitary self-protection.",
        evolvingToward: "Public creative collaboration and principled contribution.",
        currentKarmicStage: "Consolidating a lifetime body of work by 2009.",
      },
      threeLevelSummary: {
        whatYouCameCarrying: "Intense creative energy paired with strict daily obligations.",
        whatLifeDevelopsToward: "Public distinction built through relentless refinement.",
        chronologicalActivationAndNow: "Early artistic emergence culminating in a final period of consolidation.",
      },
      sections: [
        "foundational-karma",
        "dharma-and-destiny",
        "artha-karma-mastery",
        "kama-moksha-legacy",
        "lifetime-dasha-arc",
        "current-activation",
      ].map((pillar, i) => ({
        id: pillar,
        level: (i === 0 ? "carrying" : i < 4 ? "developing" : "activation") as "carrying" | "developing" | "activation",
        levelLabel: "Level",
        title: `Chapter ${i + 1}`,
        pillar: pillar as any,
        pillarLabel: "Label",
        interconnectedConfiguration: "H5 Stellium",
        leadingVedicEvidence: "H5 Leo concentration",
        westernArchetypalBridge: "config:verified-fixed-stars",
        supportingLayers: ["fixed-stars"],
        soulShift: "Growing from private craft to public authority.",
        findingIds: [],
        prose:
          pillar === "lifetime-dasha-arc"
            ? "Between ages 3 and 20 (1961–1978), early performance discipline took root. From ages 26 to 46 (1985–2005), artistic visibility and public accountability reshaped every choice and commitment across decades of demanding work."
            : "Your creative expression carries magnanimous authority and requires steady discipline across every chapter of work, relationships, and public responsibility to sustain lasting value without burning out under external scrutiny.",
      })),
      stackedWitnesses: ["H5 Stellium"],
      killedGenericDrafts: ["Generic ambition"],
      gaps: [],
    };

    const validation = validateSoulJourneyDraft(mockDraft, JSON.stringify(mockDraft), {
      dashaAvailable: true,
      isHistoricalProfile: true,
      endOfLifeDate: "2009-06-25",
      fixedStarSynthesisPlan: plan,
    });
    expect(validation.passed).toBe(false);
    expect(validation.checksRun).toContain("active-fixed-star-narrative-coverage");
    expect(validation.failures.some(f => /Active fixed-star narrative coverage incomplete/i.test(f))).toBe(true);
    expect(validation.failures.some(f => /westernArchetypalBridge/i.test(f))).toBe(true);
  });
});
