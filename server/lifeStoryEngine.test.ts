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
  LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS,
  compileLifeStoryChapters,
  computeGrahaDrishtiHouses,
  generateLifeStoryChapter,
  generatePlanetaryCycles,
  parseLifeStoryPlan,
  resolveChapterVimshottariWindows,
} from "./lifeStoryEngine";
import { GENESIS_HISTORIAN_INSTRUCTIONS } from "./genesisLifeStoryInquiry";

let SAMPLE_CHART: ChartResult;
let UNKNOWN_TIME_CHART: ChartResult;

function buildStructuredMockResponse(
  findingIds: string[],
  overrides?: {
    prose?: string;
    counterEvidenceIds?: string[];
    gaps?: string[];
  }
) {
  return {
    choices: [
      {
        message: {
          content: JSON.stringify({
            controllingThesis:
              "You grew up reading the temperature of a room before speaking, carrying adult watchfulness long before anyone asked you to.",
            stackedWitnesses: [
              "Active Vimshottari Mahadasha & Antardasha period lords activate houses 4, 10, and 11 with classical Graha Drishti.",
              "Sun in Scorpio House 11 collides with Mars square and Jyeshtha Pada 3 alongside Rahu/Ketu axis.",
            ],
            killedGenericDrafts: [
              "You learned early to be self-reliant and value depth. KILLED.",
              "You had emotional regulation challenges in childhood. KILLED.",
            ],
            soulEvolutionArc: {
              releasing: "Clinging to quiet hyper-vigilance and carrying household tension alone.",
              evolvingToward: "Building visible craft, steady alliances, and self-directed work in the world.",
            },
            beats: [
              {
                period: "Ages 5–9",
                lifeDomain: "Household responsibility & early craft",
                leadingVedicEvidence:
                  "Active Mahadasha/Antardasha lord rules and aspects the 4th and 10th houses with Ashtakavarga support.",
                timingWindow: "Stage Mahadasha/Antardasha overlap",
                corroborationOrLimitations:
                  "Corroborated by stage profections; exact external school events framed as possibilities.",
                behavioralResponse:
                  "Choosing quiet discipline and practical follow-through shifted how adults trusted you with real tasks.",
                soulEvolutionShift:
                  "Releasing silent worry in order to step into reliable, hands-on leadership.",
                configuration:
                  "Active Dasha lord linked by rulership and Graha Drishti to domestic and vocational houses.",
                manifestation:
                  "Household duties and structured routines likely came earlier than they did for most peers.",
                consequence:
                  "Adults leaned on your steadiness early, setting a durable work ethic for later chapters.",
                timingBasis: "Overlapping Vimshottari Mahadasha/Antardasha window",
                findingIds,
                counterEvidenceIds: overrides?.counterEvidenceIds ?? [],
                prose:
                  overrides?.prose ??
                  "**The Quiet Watch You Kept Early**\n\nFrom your earliest years in that household, your core identity took shape around steady self-reliance. These emotional regulation habits and protective strategies showed up early, yet your real gift was learning by doing and earning quiet trust before anyone asked.",
              },
            ],
            gaps: overrides?.gaps ?? [],
          }),
        },
      },
    ],
  };
}

describe("LifeStoryPage Engine System Instructions, 70/30 Vedic Dasha Wiring & Chapters", () => {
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
  });

  beforeEach(() => {
    mockInvokeLLM.mockReset();
    mockInvokeLLM.mockImplementation(async (req: { messages: Array<{ content: unknown }> }) => {
      const userPrompt = String(req.messages[1]?.content ?? "");
      const dashaIdMatch = userPrompt.match(/\[(vedic-dasha:(?:md|ad):[^\]]+|vedic-dasha-time-uncertain)\]/);
      const id = dashaIdMatch?.[1] ?? "vedic-vimshottari-dasha";
      return buildStructuredMockResponse([id]);
    });
  });

  it("incorporates the 70/30 Vedic soul-evolution contract, 12 life areas, KILL-IT, and zero-astrology rule in system instructions", () => {
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("psychological astrologer and narrative writer for The Absolute");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("70% VEDIC KARMIC LIFE JOURNEY / 30% BEHAVIOR");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("USE THE FULL CHART SILENTLY");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("12 life areas");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toMatch(/core identity/i);
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toMatch(/childhood roots/i);
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toMatch(/life-script/i);
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("Give natural gifts");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("Use no bullet-point lists of traits");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("Keep ALL astrology terminology out of the reader-facing text");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("CHART-ONLY surface");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain("COMBINATION INTELLIGENCE — TRADITIONAL RULES AND OPEN DISCOVERY");
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain('"leadingVedicEvidence"');
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain('"timingWindow"');
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain('"corroborationOrLimitations"');
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain('"behavioralResponse"');
    expect(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS).toContain('"soulEvolutionArc"');

    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("70%");
    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("core identity");
    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("childhood roots");
    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("life-script");
    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("12 Life Areas");
    expect(GENESIS_HISTORIAN_INSTRUCTIONS).toContain("no bullet-point lists of traits");
  });

  it("computes classical Vedic Graha Drishti houses accurately for general and special aspect planets", () => {
    expect(computeGrahaDrishtiHouses(1, "Sun")).toEqual([7]);
    expect(computeGrahaDrishtiHouses(1, "Mars")).toEqual([4, 7, 8]);
    expect(computeGrahaDrishtiHouses(2, "Jupiter")).toEqual([6, 8, 10]);
    expect(computeGrahaDrishtiHouses(10, "Saturn")).toEqual([4, 7, 12]);
  });

  it("keeps planetary cycles and chronological chapters free of clinical/cosmic clichés", () => {
    const cycles = generatePlanetaryCycles(SAMPLE_CHART, 38);
    const chapters = compileLifeStoryChapters(SAMPLE_CHART, 38, cycles);
    const serialized = JSON.stringify({ cycles, chapters });

    expect(serialized).not.toMatch(/psychological crucible/i);
    expect(serialized).not.toMatch(/psychological rebirth/i);
    expect(serialized).not.toMatch(/Cosmic Liberation/i);
    expect(serialized).not.toMatch(/attachment wounds/i);
    expect(serialized).not.toMatch(/emotional regulation/i);
  });

  it("resolves overlapping Vimshottari Mahadashas and Antardashas across chapter boundaries with stable evidence IDs", () => {
    // Childhood spans ages 1 to 13 (1987-11-20 to 1999-11-20)
    const windows = resolveChapterVimshottariWindows(SAMPLE_CHART, 1, 13);
    expect(windows.available).toBe(true);
    expect(windows.chapterStartDate).toBe("1987-11-20");
    expect(windows.chapterEndDate).toBe("1999-11-20");
    expect(windows.mahadashas.length).toBeGreaterThanOrEqual(2);
    expect(windows.antardashas.length).toBeGreaterThanOrEqual(4);

    // First overlapping Mahadasha should span the start boundary (started at birth or before age 1)
    expect(windows.mahadashas[0].spansStartBoundary).toBe(true);
    // Last overlapping Mahadasha should span the end boundary (continues past age 13)
    expect(windows.mahadashas[windows.mahadashas.length - 1].spansEndBoundary).toBe(true);

    // Stable IDs emitted for Mahadashas and Antardashas
    expect(windows.mahadashas[0].evidenceId).toMatch(/^vedic-dasha:md:[a-z]+:\d{4}-\d{2}-\d{2}$/);
    expect(windows.antardashas[0].evidenceId).toMatch(/^vedic-dasha:ad:[a-z]+-[a-z]+:\d{4}-\d{2}-\d{2}$/);
    expect(windows.evidenceIds).toContain(windows.mahadashas[0].evidenceId);
    expect(windows.evidenceIds).toContain(windows.antardashas[0].evidenceId);
  });

  it("sends single-call structured JSON instructions, wires Vedic Dasha & Period Lord layers, and scrubs clinical leaks", async () => {
    const result = await generateLifeStoryChapter(SAMPLE_CHART, "childhood", 8);

    expect(mockInvokeLLM).toHaveBeenCalledTimes(1);
    const callArg = mockInvokeLLM.mock.calls[0][0];
    expect(callArg.responseFormat).toEqual({ type: "json_object" });
    expect(callArg.messages[0].role).toBe("system");
    expect(callArg.messages[0].content).toBe(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS + "\n\n" + UNIVERSAL_COMMUNICATION_POLICY);
    expect(callArg.timeoutMs).toBeGreaterThanOrEqual(90_000);

    const userPrompt = String(callArg.messages[1].content);
    expect(userPrompt).toContain("70% Vedic-led karmic life journey");
    expect(userPrompt).toContain("life-script development");
    expect(userPrompt).toContain("UNIFIED MASTER CHART");
    expect(userPrompt).toContain("OVERLAPPING VIMSHOTTARI MAHADASHA & ANTARDASHA WINDOWS");
    expect(userPrompt).toContain("[started before chapter]");
    expect(userPrompt).toContain("[continues past chapter]");
    expect(userPrompt).toContain("VEDIC SOUL-EVOLUTION AXIS");
    expect(userPrompt).toContain("ACTIVE VIMSHOTTARI PERIOD LORDS FOR THIS CHAPTER");
    expect(userPrompt).toContain("Graha Drishti aspects");
    expect(userPrompt).toContain("PARASHARI ASHTAKAVARGA CAPACITY");
    expect(userPrompt).toContain("PLANET PERSONA CANON MATRIX");
    expect(userPrompt).toContain("LORD OF THE YEAR NATAL CONDITION");
    expect(userPrompt).toContain("DISPOSITOR CHAINS & HOST HOSPITALITY");
    expect(userPrompt).toContain("HOUSE RULERSHIP & RELATIONAL CHAINS");
    expect(userPrompt).toContain("ANNUAL PROFECTIONS THROUGHOUT THE REQUESTED STAGE");
    // Must scope Genesis inquiry to childhood sections instead of dumping unrelated later-life questions
    expect(userPrompt).toContain("[School, Learning, and Early Social Life]");
    expect(userPrompt).not.toContain("[Spirituality, Ancestry, and Awakening]");

    // Clinical/astrology leaks scrubbed from reader-facing prose while preserving structured audit + plan + dashas
    expect(result.content).toContain("The Quiet Watch You Kept Early");
    expect(result.content).not.toMatch(/emotional regulation/i);
    expect(result.content).not.toMatch(/protective strategies/i);
    expect(result.audit.controllingThesis).toContain("reading the temperature of a room");
    expect(result.audit.stackedWitnesses?.length).toBe(2);
    expect(result.audit.soulEvolutionArc?.releasing).toBeTruthy();
    expect(result.audit.soulEvolutionArc?.evolvingToward).toBeTruthy();
    expect(result.audit.layersIncluded).toContain("Vimshottari Mahadasha & Antardasha Overlap");
    expect(result.audit.layersIncluded).toContain("Rahu/Ketu Karmic Axis & Atmakaraka");
    expect(result.audit.layersIncluded).toContain("Vimshottari Period-Lord Rulership, Graha Drishti & Ashtakavarga");
    expect(result.dashaWindows.available).toBe(true);
    expect(result.genesisPlan.beats).toHaveLength(1);
    expect(result.genesisPlan.beats[0].leadingVedicEvidence).toBeTruthy();
    expect(result.genesisPlan.beats[0].behavioralResponse).toBeTruthy();
    expect(result.genesisPlan.beats[0].findingIds[0]).toMatch(/^vedic-dasha:/);
  });

  it("honors unknown birth time by withholding fabricated Vimshottari periods and recording the timing gap", async () => {
    const windows = resolveChapterVimshottariWindows(UNKNOWN_TIME_CHART, 1, 13);
    expect(windows.available).toBe(false);
    expect(windows.mahadashas).toEqual([]);
    expect(windows.antardashas).toEqual([]);
    expect(windows.evidenceIds).toEqual(["vedic-dasha-time-uncertain"]);
    expect(windows.timingGap).toMatch(/withheld|birth time/i);

    const result = await generateLifeStoryChapter(UNKNOWN_TIME_CHART, "childhood", 8);
    const userPrompt = String(mockInvokeLLM.mock.calls[0][0].messages[1].content);

    expect(userPrompt).toContain("VIMSHOTTARI DASHA TIMING STATUS (UNKNOWN BIRTH TIME");
    expect(userPrompt).toContain("[vedic-dasha-time-uncertain]");
    expect(userPrompt).not.toContain("OVERLAPPING VIMSHOTTARI MAHADASHA & ANTARDASHA WINDOWS");
    expect(userPrompt).not.toContain("vedic-dasha:md:");

    expect(result.dashaWindows.available).toBe(false);
    expect(result.genesisPlan.beats[0].findingIds).toEqual(["vedic-dasha-time-uncertain"]);
    expect(result.genesisPlan.gaps.some(g => /birth time|withheld/i.test(g))).toBe(true);
  });

  it("enforces traceable evidence IDs end-to-end through generateLifeStoryChapter and rejects ungrounded beats", async () => {
    const windows = resolveChapterVimshottariWindows(SAMPLE_CHART, 1, 13);
    const validMdId = windows.mahadashas[0].evidenceId;
    const validAdId = windows.antardashas[0].evidenceId;

    mockInvokeLLM.mockResolvedValueOnce(
      buildStructuredMockResponse([validMdId, validAdId, "hallucinated-fake-id-999"], {
        counterEvidenceIds: ["hallucinated-counter-000"],
      })
    );

    const result = await generateLifeStoryChapter(SAMPLE_CHART, "childhood", 8);
    expect(result.genesisPlan.beats[0].findingIds).toEqual([validMdId, validAdId]);
    expect(result.genesisPlan.beats[0].counterEvidenceIds).toEqual([]);
    expect(
      result.genesisPlan.gaps.some(g =>
        g.includes("not present in the delivered chart dossier")
      )
    ).toBe(true);

    // Beat with ONLY hallucinated IDs must fail closed with LIFE_STORY_PLAN_INCOMPLETE
    mockInvokeLLM.mockResolvedValueOnce(
      buildStructuredMockResponse(["completely-fabricated-evidence-id"])
    );
    await expect(
      generateLifeStoryChapter(SAMPLE_CHART, "childhood", 8)
    ).rejects.toThrow(/LIFE_STORY_PLAN_INCOMPLETE/);
  });

  it("computes different Arabic Lots for diurnal vs nocturnal charts (sect reversal)", async () => {
    const nightChart = await calculateChart({
      date: "1986-11-20",
      time: "22:06",
      location: "Dallas, TX",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      worldview: "agent",
    });

    await generateLifeStoryChapter(SAMPLE_CHART, "birth_origins", 1);
    const dayUserPrompt = String(mockInvokeLLM.mock.calls[0][0].messages[1].content);
    const dayLotsLine = dayUserPrompt
      .split("\n")
      .find(line => line.startsWith("- Arabic Lots:"));

    mockInvokeLLM.mockClear();
    await generateLifeStoryChapter(nightChart, "birth_origins", 1);
    const nightUserPrompt = String(mockInvokeLLM.mock.calls[0][0].messages[1].content);
    const nightLotsLine = nightUserPrompt
      .split("\n")
      .find(line => line.startsWith("- Arabic Lots:"));

    expect(dayLotsLine).toBeTruthy();
    expect(nightLotsLine).toBeTruthy();
    expect(dayLotsLine).not.toBe(nightLotsLine);
  });

  it("clamps out-of-stage selectedAge to the chapter interval and validates Genesis plan evidence IDs", async () => {
    // Passing age 45 to childhood (ages 1–13) should fall back inside childhood rather than profecting age 45
    await generateLifeStoryChapter(SAMPLE_CHART, "childhood", 45);
    const userPrompt = String(mockInvokeLLM.mock.calls[0][0].messages[1].content);
    expect(userPrompt).not.toContain("Profected Age Focus: Age 45");
    expect(userPrompt).toContain("Elapsed years since birth:");

    const mockMethods = [
      {
        calculatedFindings: [{ evidenceId: "ev-sun-11" }],
        findingJudgments: [{ id: "fj-moon-7", evidenceIds: ["ev-moon-7"] }],
      },
    ] as unknown as import("./astrologyKnowledge/synthesis/types").MethodOutcome[];

    const plan = parseLifeStoryPlan(
      {
        beats: [
          {
            period: "Ages 6–9",
            lifeDomain: "School & Household",
            leadingVedicEvidence: "Saturn Mahadasha lord ruling 4th/5th houses with Graha Drishti to 10th",
            timingWindow: "1992-01-01 to 1995-06-01",
            corroborationOrLimitations: "Corroborated by profections; unverified events framed as possibilities.",
            behavioralResponse: "Taking charge of household errands early built steady practical habits.",
            configuration: "Sun in 11th square Mars",
            manifestation: "Early move into leadership among peers",
            consequence: "Trusted with adult responsibilities sooner than classmates",
            timingBasis: "Stage profection ages 6–9",
            findingIds: ["ev-sun-11", "vedic-dasha:md:saturn:1990-01-01", "invalid-id"],
            counterEvidenceIds: ["fj-moon-7"],
            prose: "You took charge of practical errands before most children noticed them.",
          },
        ],
        gaps: [],
      },
      mockMethods,
      ["vedic-dasha:md:saturn:1990-01-01"],
      ["Sample mandatory timing note"]
    );
    expect(plan.beats).toHaveLength(1);
    expect(plan.beats[0].findingIds).toEqual(["ev-sun-11", "vedic-dasha:md:saturn:1990-01-01"]);
    expect(plan.beats[0].counterEvidenceIds).toEqual(["fj-moon-7"]);
    expect(plan.gaps).toContain("Sample mandatory timing note");
    expect(plan.gaps.some(g => g.includes("not present in the delivered chart dossier"))).toBe(true);
  });
});
