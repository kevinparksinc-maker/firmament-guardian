import { UNIVERSAL_COMMUNICATION_POLICY } from "./astrologyKnowledge/synthesis/communicationPolicy";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { mockInvokeLLM } = vi.hoisted(() => ({
  mockInvokeLLM: vi.fn(),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: mockInvokeLLM,
}));

import { calculateChart, type ChartResult } from "./astronomy";
import {
  SOUL_JOURNEY_SYSTEM_INSTRUCTIONS,
  buildSoulJourneyDossier,
  computeRasiDrishtiHouses,
  computeRasiDrishtiSignIndices,
  generateSoulJourneyReading,
  resolveCurrentDashaSnapshot,
} from "./soulJourneyEngine";
import { PLACEMENT_METHODS } from "./placement-synthesis/registry";

let SAMPLE_CHART: ChartResult;
let UNKNOWN_TIME_CHART: ChartResult;
let HISTORICAL_CHART: ChartResult;

const MOCK_DOMAIN_CUES: Record<number, string> = {
  1: "selfhood and personal direction",
  2: "material resources and earnings",
  3: "communication and daily drive",
  4: "home and private foundation",
  5: "creative originality and artistry",
  6: "daily discipline and craft",
  7: "partnerships and alliances",
  8: "crisis and shared stakes",
  9: "philosophy and cultural reach",
  10: "career and public standing",
  11: "audiences and shared aims",
  12: "inner sanctuary and solitude",
};

function buildMockFixedStarParagraphsByPillar(userPrompt = ""): {
  byPillar: Record<string, string>;
  idsByPillar: Record<string, string[]>;
} {
  const byPillar: Record<string, string[]> = {
    "foundational-karma": [],
    "dharma-and-destiny": [],
    "artha-karma-mastery": [],
    "kama-moksha-legacy": [],
  };
  const idsByPillar: Record<string, string[]> = {
    "foundational-karma": [],
    "dharma-and-destiny": [],
    "artha-karma-mastery": [],
    "kama-moksha-legacy": [],
  };
  const houseToPillar = (h: number) =>
    h === 1 || h === 4
      ? "foundational-karma"
      : h === 5 || h === 9
        ? "dharma-and-destiny"
        : h === 2 || h === 6 || h === 10
          ? "artha-karma-mastery"
          : "kama-moksha-legacy";

  const lineRe =
    /-\s+\[(fixed-star-[^\]]+)\]\s+\([^)]+\)\s+([A-Za-z]+)\s+\([A-Za-z]+\s+H(\d+),.*?\)\s+(CONJUNCTION|SEXTILE|SQUARE|TRINE|OPPOSITION)\s+(?:Royal Star\s+)?([A-Za-z]+)\s+\([^)]+\)\s+\|\s+Meaning:\s*([^|]+)\|\s+Gift:\s*([^|]+)/g;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(userPrompt)) !== null) {
    const [, id, body, hStr, aspRaw, star, meaning, gift] = m;
    const house = Number(hStr);
    const pillar = houseToPillar(house);
    const aspectWord = aspRaw.toLowerCase();
    const cue = MOCK_DOMAIN_CUES[house] ?? "personal direction";
    byPillar[pillar].push(
      `In your ${cue}, ${body} ${aspectWord} ${star} highlights ${meaning.trim().replace(/\.$/, "")}, guiding you toward ${gift.trim().replace(/\.$/, "")} with steady accountability.`
    );
    idsByPillar[pillar].push(id);
  }
  return {
    byPillar: Object.fromEntries(
      Object.entries(byPillar).map(([k, v]) => [k, v.join("\n\n")])
    ),
    idsByPillar,
  };
}

function buildMockCompleteSoulJourneyJson(
  dashaId: string,
  overrides?: {
    chapter5Prose?: string;
    chapter1Prose?: string;
    chapter6Prose?: string;
    supportingLayer6?: string[];
    userPrompt?: string;
  }
) {
  const starMock = buildMockFixedStarParagraphsByPillar(overrides?.userPrompt);
  return {
    id: "mock-llm-id",
    created: Math.floor(Date.now() / 1000),
    model: "gemini-4-hydrogen",
    provider: "gemini",
    primaryModelAttempted: "gemini-4-hydrogen",
    fallbackUsed: false,
    durationMs: 420,
    usage: {
      prompt_tokens: 4800,
      completion_tokens: 1450,
      total_tokens: 6250,
    },
    choices: [
      {
        index: 0,
        finish_reason: "stop",
        message: {
          role: "assistant",
          content: JSON.stringify({
            controllingThesis:
              "Your lifetime arc turns on releasing solitary self-protection and building durable public stewardship where clear structure supports real people.",
            soulEvolutionArc: {
              releasing:
                "Carrying every duty alone behind closed doors until fatigue forces an abrupt exit.",
              evolvingToward:
                "Sharing genuine authority, building lasting institutions, and standing visibly behind your craft.",
              currentKarmicStage:
                "In this chapter, a long-maturing cycle asks you to stop rehearsing privately and commit to visible stewardship.",
            },
            threeLevelSummary: {
              whatYouCameCarrying:
                "You arrived with fierce self-reliance, rapid strategic instincts, and a deeply ingrained habit of testing loyalty before opening your hands. Your earliest gifts lie in reading pressure accurately and stabilizing chaos without waiting for permission.",
              whatLifeDevelopsToward:
                "Across the full span of your life, your path grows toward principled leadership, self-authored material craft, and loyal alliances built on mutual accountability rather than silent endurance. Your enduring legacy comes from turning hard-won judgment into systems others can rely on.",
              chronologicalActivationAndNow:
                "Your earlier chapters forged stamina through testing environments, midlife consolidates visible mastery and authority, and later years harvest mentorship and serenity.",
            },
            stackedWitnesses: [
              "Sun/Mercury/Saturn configuration across natal houses, ruled houses, Nakshatra/Pada, BPHS Shadbala rank, Bhava Bala rank, SAV/BAV, Graha & Rasi Drishti, and D9/D10 confirmation.",
              "Ketu/Rahu nodal axis with dispositor chains and Jaimini Rasi Drishti bridging private roots and public frontier.",
              "Dharma (1/5/9), Artha (2/6/10), Kama (3/7/11), and Moksha (4/8/12) triads corroborated by Vedic Yogas, Hermetic Lots, and lifetime Vimshottari Mahadasha sequence.",
            ],
            killedGenericDrafts: [
              "You have a deep inner world and quiet strength. KILLED.",
              "You are learning to balance independence and authority. KILLED.",
            ],
            sections: [
              {
                id: "foundational-karma",
                level: "carrying",
                levelLabel: "Level 1 · What You Came Carrying",
                title: "The Stamina You Brought Into the Room",
                pillar: "foundational-karma",
                pillarLabel: "Foundational Karmic Blueprint, Gifts & Trials",
                interconnectedConfiguration:
                  "Atmakaraka + Lagna lord + Ketu dispositor chain corroborated by BPHS Shadbala leaders, Nakshatra/Pada motivations, and D9 confirmation.",
                leadingVedicEvidence:
                  "Ketu past-mastery axis, Atmakaraka assignment, and Shadbala/Bhava Bala baseline define the inherited karmic foundation.",
                westernArchetypalBridge:
                  "Tight natal Sun-Saturn-Moon aspects show how that baseline expresses emotionally under pressure.",
                supportingLayers: [
                  "planetary-placements",
                  "house-lordships",
                  "entwinement",
                  "rahu-ketu",
                  "nakshatras-padas",
                  "shadbala",
                  "bhava-bala",
                  "dignities-receptions",
                ],
                soulShift:
                  "Recognizing that self-sufficiency is an inherited skill rather than a permanent prison.",
                findingIds: ["matrix:planetary-placements", "matrix:shadbala", "matrix:rahu-ketu", ...starMock.idsByPillar["foundational-karma"]],
                prose:
                  overrides?.chapter1Prose ??
                  [
                    "From early on, you sensed how quickly unspoken obligations fall onto whoever stays calmest in the room. You arrived with an instinctive capacity to absorb pressure, spot weak seams before others notice them, and hold your line without begging for reassurance.\n\nThat same gift carries its built-in friction: because carrying weight quietly feels so familiar, you can keep over-functioning in situations that actually require honesty, boundaries, and shared ownership.",
                    starMock.byPillar["foundational-karma"],
                  ]
                    .filter(Boolean)
                    .join("\n\n"),
              },
              {
                id: "dharma-and-destiny",
                level: "developing",
                levelLabel: "Level 2 · What Your Life Develops Toward",
                title: "The Direction That Stops Feeling Small",
                pillar: "dharma-and-destiny",
                pillarLabel: "Dharma, Purpose & Destiny Direction",
                interconnectedConfiguration:
                  "Dharma Trikona (H1/H5/H9) lords interlocked with Rahu frontier, Vedic Yogas, D9 Navamsha, Lot of Spirit, and Fixed Star witnesses.",
                leadingVedicEvidence:
                  "Dharma houses 1/5/9, Rahu trajectory, and Navamsha inner calling point toward principled public guidance.",
                westernArchetypalBridge:
                  "Lot of Spirit and major solar-jupiterian geometry highlight integrity and long-range vision.",
                supportingLayers: [
                  "dharma-houses",
                  "rahu-ketu",
                  "vedic-yogas",
                  "divisional-charts",
                  "hellenistic-lots",
                  "fixed-stars",
                ],
                soulShift:
                  "Choosing work that aligns with your deepest convictions rather than merely proving endurance.",
                findingIds: ["matrix:dharma-houses", "matrix:divisional-charts", "matrix:hellenistic-lots", ...starMock.idsByPillar["dharma-and-destiny"]],
                prose: [
                  "Your sense of purpose never stays abstract for long; it asks for a real arena where uncompromising honesty, magnanimous authority, strategic intensity, and transcendent vision produce an enduring cultural imprint without stooping to petty retaliation.",
                  starMock.byPillar["dharma-and-destiny"],
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
              {
                id: "artha-karma-mastery",
                level: "developing",
                levelLabel: "Level 2 · What Your Life Develops Toward",
                title: "How Craft Turns Into Lasting Material Standing",
                pillar: "artha-karma-mastery",
                pillarLabel: "Material Craft, Wealth & Worldly Accomplishments",
                interconnectedConfiguration:
                  "Artha Trikona (H2/H6/H10) lords + Karma Bhava 10th entwinement + D2 Hora + D10 Dashamsha + Ashtakavarga SAV peaks + Lot of Fortune.",
                leadingVedicEvidence:
                  "Artha houses, D10 Dashamsha authority, and Ashtakavarga resource peaks anchor durable vocational growth.",
                westernArchetypalBridge:
                  "Lot of Fortune and disciplined Saturnian structure turn repeated practice into compounding assets.",
                supportingLayers: [
                  "artha-houses",
                  "ashtakavarga",
                  "shadbala",
                  "bhava-bala",
                  "divisional-charts",
                  "hellenistic-lots",
                ],
                soulShift:
                  "Building repeatable craft and clean agreements instead of surviving on heroic sprints.",
                findingIds: ["matrix:artha-houses", "matrix:ashtakavarga", "matrix:bhava-bala", ...starMock.idsByPillar["artha-karma-mastery"]],
                prose: [
                  "Material stability in your life is rarely a stroke of passive luck; it compounds through deliberate technical mastery, instructive practical knowledge, and disciplined stewardship.",
                  starMock.byPillar["artha-karma-mastery"],
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
              {
                id: "kama-moksha-legacy",
                level: "developing",
                levelLabel: "Level 2 · What Your Life Develops Toward",
                title: "Loyal Bonds, Deep Shedding, and What Outlasts You",
                pillar: "kama-moksha-legacy",
                pillarLabel: "Relationships, Fulfillment, Liberation & Legacy",
                interconnectedConfiguration:
                  "Kama (H3/H7/H11) + Moksha (H4/H8/H12) lords + Darakaraka + Graha & Rasi Drishti + Arabic Manzil + Western relational aspects.",
                leadingVedicEvidence:
                  "Kama/Moksha house links and Darakaraka define how partnership mirrors deeper emotional liberation.",
                westernArchetypalBridge:
                  "Venusian and lunar tensions reveal where guardedness yields to genuine reciprocity.",
                supportingLayers: [
                  "kama-houses",
                  "moksha-houses",
                  "graha-rasi-drishti",
                  "arabic-manazil",
                  "divisional-charts",
                ],
                soulShift:
                  "Letting trusted people meet you as an equal rather than guarding every door alone.",
                findingIds: ["matrix:kama-houses", "matrix:moksha-houses", "matrix:graha-rasi-drishti", ...starMock.idsByPillar["kama-moksha-legacy"]],
                prose: [
                  "Intimacy and real alliance test the exact place where your armor sits thickest, asking for candor, grounded reciprocity, and protective loyalty without cynicism.",
                  starMock.byPillar["kama-moksha-legacy"],
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
              {
                id: "lifetime-dasha-arc",
                level: "activation",
                levelLabel: "Level 3 · Chronological Activation & Present Standpoint",
                title: "The Chapters That Unfold Across a Whole Lifetime",
                pillar: "lifetime-dasha-arc",
                pillarLabel: "Lifetime Chronological Chapters (Childhood → Later Life)",
                interconnectedConfiguration:
                  "Complete Vimshottari Mahadasha and Antardasha lifetime sequence linked to each period lord's natal house, rulerships, Shadbala, and Drishti.",
                leadingVedicEvidence:
                  "Sequential Vimshottari Mahadasha lords activate childhood formation, early-adulthood trials, midlife consolidation, and later-life harvest.",
                westernArchetypalBridge:
                  "Major developmental milestones reinforce each structural pivot from endurance to stewardship.",
                supportingLayers: [
                  "vimshottari-dasha",
                  "antardasha",
                  "house-lordships",
                  "entwinement",
                  "graha-rasi-drishti",
                ],
                soulShift:
                  "Seeing your life as distinct ripening seasons rather than one unchanging struggle.",
                findingIds: [dashaId, "matrix:vimshottari-dasha"],
                prose:
                  overrides?.chapter5Prose ??
                  "Your life moves through unmistakable timed seasons with different assignments. From 1986 to 1995 (ages 0 to 9), childhood formation trained your alertness and emotional composure early. Between 1995 and 2015 (ages 9 to 29), adolescence and young adulthood pushed you to test your skills in demanding arenas and sharpen independent judgment.\n\nFrom 2015 to 2021 (ages 29 to 35), a decisive pivot stripped away scattered obligations and consolidated your public voice. From 2021 to 2031 (ages 35 to 45), deeper emotional grounding and durable alliances take center stage, followed in 2031–2038 (ages 45 to 52) by decisive leadership and selectivity.",
              },
              {
                id: "current-activation",
                level: "activation",
                levelLabel: "Level 3 · Chronological Activation & Present Standpoint",
                title: "Where You Stand Inside the Journey",
                pillar: "current-activation",
                pillarLabel: "Where You Currently Stand (Active Cycle)",
                interconnectedConfiguration:
                  "Active Mahadasha/Antardasha period lords activating natal configurations (strictly separated from permanent blueprint).",
                leadingVedicEvidence:
                  "Active Mahadasha/Antardasha timing activates specific natal houses and lords.",
                westernArchetypalBridge:
                  "Current developmental focus highlights the practical decision window unfolding in this chapter.",
                supportingLayers: overrides?.supportingLayer6 ?? [
                  "vimshottari-dasha",
                  "antardasha",
                ],
                soulShift:
                  "Meeting this chapter with deliberate focus instead of treating a passing season as your whole destiny.",
                findingIds: [dashaId],
                prose:
                  overrides?.chapter6Prose ??
                  "Inside this active chapter, the dominant emphasis turns toward accountability, clear agreements, and visible follow-through rather than passive waiting. This is a practical checkpoint inside a much longer story, not the final verdict on everything you will build.\n\nYour clearest leverage lies in choosing one substantial commitment that deserves your full weight and releasing the half-commitments draining your focus.",
              },
            ],
            gaps: [],
          }),
        },
      },
    ],
  };
}

describe("Soul Journey Complete 23-Layer Matrix, Configuration Intelligence & Acceptance Gate", () => {
  beforeAll(async () => {
    SAMPLE_CHART = await calculateChart({
      date: "1986-11-20",
      time: "10:06",
      location: "Dallas, TX",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      worldview: "agent",
    });
    UNKNOWN_TIME_CHART = await calculateChart({
      date: "1986-11-20",
      time: "12:00",
      birthTimeKnown: false,
      location: "Dallas, TX",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      worldview: "agent",
    });
    HISTORICAL_CHART = await calculateChart({
      date: "1958-08-29",
      time: "19:33",
      location: "Gary, IN",
      latitude: 41.5934,
      longitude: -87.3464,
      timezone: "America/Chicago",
      worldview: "agent",
    });
  });

  beforeEach(() => {
    mockInvokeLLM.mockReset();
    mockInvokeLLM.mockImplementation(async (req: { messages: Array<{ content: unknown }> }) => {
      const userPrompt = String(req.messages[1]?.content ?? "");
      const dashaMatch = userPrompt.match(/\[(vedic-dasha:(?:md|ad):[^\]]+|vedic-dasha-time-uncertain)\]/);
      const id = dashaMatch?.[1] ?? "vedic-vimshottari-dasha";
      return buildMockCompleteSoulJourneyJson(id, { userPrompt });
    });
  });

  it("computes classical Jaimini Rasi Drishti sign and house aspects accurately for movable, fixed, and dual signs", () => {
    expect(computeRasiDrishtiSignIndices(0)).toEqual([4, 7, 10]);
    expect(computeRasiDrishtiSignIndices(1)).toEqual([3, 6, 9]);
    expect(computeRasiDrishtiSignIndices(2)).toEqual([5, 8, 11]);
    expect(computeRasiDrishtiHouses(0, 0)).toEqual([5, 8, 11]);
  });

  it("decouples Soul Journey system instructions from Western WHO ARE YOU mode while enforcing Configuration Intelligence and KILL-IT", () => {
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("COMPLETE NATAL EVIDENCE MATRIX");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("CONFIGURATION INTELLIGENCE");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("interpretive conclusion level");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("CONNECT CONFIGURATIONS — NOT ISOLATED CONCEPTS");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("STRICTLY SEPARATE PERMANENT DESTINY FROM CURRENT TIMING");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("THREE LEVELS OF INTELLIGENCE");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).toContain("NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT");
    expect(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS).not.toContain("WHO ARE YOU — WHOLE-CHART HOMEPAGE MODE");
  });

  it("assembles all 23 honest matrix layers, separates Arabic Manazil from Chinese Xiu, excludes transits in natal mode, and produces zero [object Object]", () => {
    const asOf = new Date("2026-11-25T12:00:00Z");
    const combinedDossier = buildSoulJourneyDossier(SAMPLE_CHART, asOf, "combined");
    const natalDossier = buildSoulJourneyDossier(SAMPLE_CHART, asOf, "natal");

    // 1. All 23 honest matrix layers present
    expect(combinedDossier.evidenceLedger.totalMatrixLayers).toBe(23);
    expect(combinedDossier.evidenceLedger.matrixLayers).toHaveLength(23);
    const layerKeys = combinedDossier.evidenceLedger.matrixLayers.map(l => l.layerKey);
    expect(layerKeys).toContain("arabic-manazil");
    expect(layerKeys).toContain("chinese-xiu-mansions");
    expect(layerKeys).not.toContain("arabic-chinese-mansions");

    // Both mansion layers calculated; Chinese uses a labeled custom projection
    const arabicLayer = combinedDossier.evidenceLedger.matrixLayers.find(l => l.layerKey === "arabic-manazil");
    const chineseLayer = combinedDossier.evidenceLedger.matrixLayers.find(l => l.layerKey === "chinese-xiu-mansions");
    expect(arabicLayer?.status).toBe("calculated");
    expect(chineseLayer?.status).toBe("calculated");
    expect(chineseLayer?.evidenceCount).toBeGreaterThan(0);
    expect(combinedDossier.markdown).toContain("Jiao/Spica at 180°");
    expect(chineseLayer?.evidenceIds.some(id => id.startsWith("xiu-"))).toBe(true);

    // 2. Natal mode strictly excludes live transits; combined mode includes them
    const natalTransitsLayer = natalDossier.evidenceLedger.matrixLayers.find(l => l.layerKey === "current-transits");
    const combinedTransitsLayer = combinedDossier.evidenceLedger.matrixLayers.find(l => l.layerKey === "current-transits");
    expect(natalTransitsLayer?.status).toBe("unavailable");
    expect(natalDossier.anchors.currentTransits).toHaveLength(0);
    expect(combinedTransitsLayer?.status).toBe("calculated");

    // 3. Zero [object Object] corruption anywhere in the authoritative markdown dossier
    expect(combinedDossier.markdown).not.toContain("[object Object]");
    expect(natalDossier.markdown).not.toContain("[object Object]");

    // 4. Inherits all 17 methods from the shared Planetary Precision Synthesis pipeline
    expect(combinedDossier.evidenceLedger.placementPipelineMethods.length).toBe(PLACEMENT_METHODS.length);

    // 5. Configuration Intelligence ranked report is present and populated
    expect(natalDossier.anchors.configurationIntelligence.rankedConfigurations.length).toBeGreaterThanOrEqual(3);
    expect(natalDossier.anchors.configurationIntelligence.dominantHouses.length).toBeGreaterThanOrEqual(3);
    expect(natalDossier.anchors.configurationIntelligence.dominantPlanets.length).toBeGreaterThanOrEqual(3);

    // 6. Strict separation of PART A vs PART B
    const partAIdx = natalDossier.markdown.indexOf("# PART A — PERMANENT BIRTH-CHART ARCHITECTURE");
    const partBIdx = natalDossier.markdown.indexOf("# PART B — EVALUATION-DATE STANDPOINT");
    expect(partAIdx).toBeGreaterThanOrEqual(0);
    expect(partBIdx).toBeGreaterThan(partAIdx);
  });

  it("honors unknown birth time by marking Vimshottari Dasha & Antardasha unavailable in the ledger and recording honest gaps", async () => {
    const dasha = resolveCurrentDashaSnapshot(UNKNOWN_TIME_CHART);
    expect(dasha.available).toBe(false);
    expect(dasha.evidenceIds).toEqual(["vedic-dasha-time-uncertain"]);
    expect(dasha.timingGap).toMatch(/withheld|birth time/i);

    const reading = await generateSoulJourneyReading(UNKNOWN_TIME_CHART, "natal");
    const userPrompt = String(mockInvokeLLM.mock.calls[0][0].messages[1].content);

    expect(userPrompt).toContain("[vedic-dasha-time-uncertain]");
    expect(reading.vedicAnchors.dasha.available).toBe(false);
    expect(reading.evidenceLedger.unavailableCount).toBeGreaterThanOrEqual(2);
    const mdLayer = reading.evidenceLedger.matrixLayers.find(l => l.layerKey === "vimshottari-dasha");
    const adLayer = reading.evidenceLedger.matrixLayers.find(l => l.layerKey === "antardasha");
    expect(mdLayer?.status).toBe("unavailable");
    expect(adLayer?.status).toBe("unavailable");
    expect(reading.gaps.some(g => /birth time|withheld/i.test(g))).toBe(true);
  });

  it("uses an authoritative packet and one bounded coverage repair when the mock omits layer traces", async () => {
    const reading = await generateSoulJourneyReading(SAMPLE_CHART, "natal");

    expect(mockInvokeLLM).toHaveBeenCalledTimes(2);
    expect(String(mockInvokeLLM.mock.calls[1][0].messages[1].content)).toContain("GENESIS COVERAGE REPAIR");
    expect(reading.genesisLayerTrace?.missing.length).toBeGreaterThan(0);
    expect(reading.genesisLayerTrace?.semanticReview?.status).toBe("not-run");
    const callArg = mockInvokeLLM.mock.calls[0][0];
    // Single authoritative packet: exactly [system, user], never spliced truncated Message 2
    expect(callArg.messages).toHaveLength(2);
    expect(callArg.responseFormat).toEqual({ type: "json_object" });
    expect(callArg.messages[0].content).toBe(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS + "\n\n" + UNIVERSAL_COMMUNICATION_POLICY);
    expect(String(callArg.messages[0].content)).toContain("GENESIS — MANDATORY 72-QUESTION STORY INVESTIGATION");
    expect(String(callArg.messages[1].content)).toContain("ALL 72 QUESTIONS (VEDIC LENS)");
    expect(String(callArg.messages[1].content)).toContain("72. [The Historian's Final Synthesis]");
    expect(String(callArg.messages[1].content)).toContain("CHART-MATCHED PLANET-IN-HOUSE KNOWLEDGE");
    expect(String(callArg.messages[1].content)).toContain("GENESIS TIMING DEPTH");
    expect(String(callArg.messages[1].content)).toContain("GENESIS UNIVERSAL SYNTHESIS");

    expect(reading.lens).toBe("karmic_evolution");
    expect(reading.weighting).toEqual({
      vedicPercent: 70,
      westernArchetypalPercent: 30,
      appliedAt: "interpretive_conclusion",
      evidenceExclusion: false,
    });

    expect(reading.sections).toHaveLength(6);
    expect(reading.evidenceLedger.totalMatrixLayers).toBe(23);

    // Telemetry & Deterministic Acceptance Gate verification
    expect(reading.telemetry.singleAuthoritativePacket).toBe(true);
    expect(reading.telemetry.provider).toBe("gemini");
    expect(reading.telemetry.model).toBe("gemini-4-hydrogen");
    expect(reading.telemetry.fallbackUsed).toBe(false);
    expect(reading.telemetry.inputTokens).toBe(9600);
    expect(reading.telemetry.outputTokens).toBe(2900);
    expect(reading.telemetry.attempts).toBe(2);
    expect(reading.telemetry.validation.verificationType).toBe("deterministic");
    expect(reading.telemetry.validation.passed).toBe(true);
    expect(reading.telemetry.validation.failures).toEqual([]);

    // Zero astrology jargon in reader-facing text, while readable calendar years & ages survive
    const ch5 = reading.sections.find(s => s.pillar === "lifetime-dasha-arc")!;
    expect(ch5.prose).toMatch(/1986|1995|2015/);
    expect(ch5.prose).toMatch(/ages?\s+\d+/i);

    const allReaderProse = [
      reading.controllingThesis,
      reading.soulEvolutionArc.releasing,
      reading.soulEvolutionArc.evolvingToward,
      reading.soulEvolutionArc.currentKarmicStage,
      reading.threeLevelSummary.whatYouCameCarrying,
      reading.threeLevelSummary.whatLifeDevelopsToward,
      reading.threeLevelSummary.chronologicalActivationAndNow,
      ...reading.sections.map(s => `${s.title} ${s.soulShift} ${s.prose}`),
    ].join(" ");
    expect(allReaderProse).not.toMatch(
      /\b(Mahadasha|Antardasha|Nakshatra|Ashtakavarga|Shadbala|Bhava Bala|Atmakaraka|Darakaraka|Rahu|Ketu|Drishti|Navamsha|Dashamsha|House \d+)\b/i
    );
  });

  it("programmatically enforces the deterministic KILL-IT & chronological gate with bounded 1-retry recovery", async () => {
    let callCount = 0;
    let initialPrompt = "";
    mockInvokeLLM.mockImplementation(async (req: { messages: Array<{ content: unknown }> }) => {
      callCount += 1;
      const userPrompt = String(req.messages[1]?.content ?? "");
      if (callCount === 1) initialPrompt = userPrompt;
      const dashaMatch = userPrompt.match(/\[(vedic-dasha:(?:md|ad):[^\]]+|vedic-dasha-time-uncertain)\]/);
      const id = dashaMatch?.[1] ?? "vedic-vimshottari-dasha";
      if (callCount === 1) {
        // First draft violates automatic kill-list AND omits calendar years/ages in Chapter 5
        return buildMockCompleteSoulJourneyJson(id, {
          userPrompt: initialPrompt,
          chapter1Prose:
            "You carry a sharp, probing mind that is never satisfied with surface-level explanations. You deeply value authenticity in every room you enter.",
          chapter5Prose:
            "Your early years shaped your resilience, young adulthood tested your voice, and later decades bring maturity and calm stewardship across every season.",
        });
      }
      // Second (retry) draft fixes all deterministic violations
      expect(userPrompt).toContain("DETERMINISTIC VALIDATION REJECTION FROM PREVIOUS DRAFT");
      return buildMockCompleteSoulJourneyJson(id, { userPrompt: initialPrompt });
    });

    const reading = await generateSoulJourneyReading(SAMPLE_CHART, "natal");
    expect(mockInvokeLLM).toHaveBeenCalledTimes(2);
    expect(reading.telemetry.attempts).toBe(2);
    expect(reading.telemetry.validation.passed).toBe(true);
    expect(reading.telemetry.validation.failures).toEqual([]);
  });

  it("caps retries at 2 attempts and never silently marks a persistently failing draft as passed", async () => {
    mockInvokeLLM.mockImplementation(async () =>
      buildMockCompleteSoulJourneyJson("vedic-vimshottari-dasha", {
        chapter1Prose: "You have a sharp, probing mind and are gifted at naming the unspoken in every meeting.",
        chapter5Prose: "Your life flows gently from youth to adulthood and then into peaceful later years.",
      })
    );

    const reading = await generateSoulJourneyReading(SAMPLE_CHART, "natal");
    expect(mockInvokeLLM).toHaveBeenCalledTimes(2);
    expect(reading.telemetry.attempts).toBe(2);
    expect(reading.telemetry.validation.passed).toBe(false);
    expect(reading.telemetry.validation.failures.length).toBeGreaterThanOrEqual(2);
  });

  it("respects historical endOfLifeDate by capping Dasha chapters, disabling live transits, and flagging post-end-of-life fabrication", async () => {
    mockInvokeLLM.mockImplementation(async (req: { messages: Array<{ content: unknown }> }) => {
      const userPrompt = String(req.messages[1]?.content ?? "");
      return buildMockCompleteSoulJourneyJson("vedic-vimshottari-dasha", {
        userPrompt,
        chapter5Prose:
          "From 1958 to 1961 (ages 0 to 3), early pressure shaped rapid poise. Between 1961 and 1978 (ages 3 to 20), intense creative training and public emergence unfolded. From 1978 to 1985 (ages 20 to 27), a sharp karmic pivot reordered alliances. Between 1985 and 2005 (ages 27 to 47), sweeping visibility collided with private strain, and from 2005 to 2009 (ages 47 to 50), culmination and reckoning closed the recorded life arc.",
        chapter6Prose:
          "Across the final recorded chapter through 2009, long-running public scrutiny, creative exhaustion, and unyielding private pressure converged to test endurance, integrity, and lasting legacy. Within this closing historical span, the central work turned on reconciling colossal public visibility with human limits and leaving behind an unmistakable cultural imprint.",
      });
    });

    const reading = await generateSoulJourneyReading(
      HISTORICAL_CHART,
      "natal",
      "Reveal the complete karmic architecture of this life.",
      { endOfLifeDate: "2009-06-25" }
    );

    expect(reading.vedicAnchors.dasha.isHistoricalProfile).toBe(true);
    expect(reading.vedicAnchors.dasha.endOfLifeDate).toBe("2009-06-25");
    expect(reading.vedicAnchors.currentTransits).toHaveLength(0);
    // Every displayed lifetime Mahadasha must start on or before 2009-06-25
    expect(
      reading.vedicAnchors.dasha.lifetimeMahadashas.every(md => md.start <= "2009-06-25")
    ).toBe(true);
    expect(reading.telemetry.validation.passed).toBe(true);
  });
});
