import { beforeAll, describe, expect, it, vi } from "vitest";
import { buildUnifiedMasterChart } from "./masterChart/builder";
import { synthesizeMasterSnapshot } from "./astrologyKnowledge/synthesis/readingBridge";
import { narrateMasterSynthesis, scrubLeaks, scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";
import type { SynthesisResult } from "./astrologyKnowledge/synthesis/types";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: { content: [
        "**What you notice first**\n\nYour Mercury and Saturn contact may describe remembering who followed through when everyone else wanted to talk.",
        "**What you bring to your people**\n\nYou pick up on missing details before a plan collapses and make the next step practical.",
        "**Where the delay costs you**\n\nYou sometimes wait too long to name what bothered you; the supplied Moon testimony may qualify this pattern.",
        "**What changes with one honest conversation**\n\nAsking earlier gives people a chance to answer before you decide to handle the whole thing yourself.",
      ].join("\n\n") },
      finish_reason: "stop",
    }],
  }),
}));

let synthesis: SynthesisResult;

beforeAll(async () => {
  const snapshot = await buildUnifiedMasterChart({
    location: "Dallas",
    latitude: 32.7767,
    longitude: -96.797,
    timezone: "America/Chicago",
    date: "1986-11-20",
    time: "10:06",
    mode: "combined",
    transitDate: "2026-11-13",
    transitTime: "19:15",
    transitLocation: "Las Vegas",
    transitLatitude: 36.1699,
    transitLongitude: -115.1398,
    transitTimezone: "America/Los_Angeles",
  });
  synthesis = (await synthesizeMasterSnapshot(snapshot, "combined", "Give me a full chart reading")).synthesis;
});

describe("Reader-facing reading readability & leak prevention", () => {
  it("renders compliant model prose as connected sections without removing named mechanisms", async () => {
    const result = await narrateMasterSynthesis(synthesis, "Give me a full chart reading");
    const fullText = result.narrative.answer;

    // 1. Banned boilerplate & generic instructions must never appear
    expect(fullText).not.toMatch(/Read their specific mechanisms together/i);
    expect(fullText).not.toMatch(/The relative strength and evidence of each finding determine its emphasis/i);
    expect(fullText).not.toMatch(/Use this awareness practically: lean on your direct honesty/i);

    // 2. Internal telemetry, module names, configured flow, and UTC timestamps must never leak
    expect(fullText).not.toMatch(/\bconfigured flow\b/i);
    expect(fullText).not.toMatch(/\bhalf major weight\b/i);
    expect(fullText).not.toMatch(/evaluated\s+\d{4}-\d{2}-\d{2}T/i);
    expect(fullText).not.toMatch(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/);
    expect(fullText).not.toMatch(/\b\d+\.\d{4,}°/);
    expect(fullText).not.toMatch(/\bvirupas\b/i);
    expect(fullText).not.toMatch(/\b(?:Western Classical Longitudes & Signs|Ptolemaic Aspects & Orbs|Vedic Divisional Charts)\b/i);

    // 3. dominantConclusion is a clean single paragraph with balanced ** markers and no raw heading tokens
    expect(result.dominantConclusion).not.toMatch(/^###/);
    const domBold = result.dominantConclusion.match(/\*\*/g) ?? [];
    expect(domBold.length % 2).toBe(0);

    // 4. Every section has balanced ** markers and no inline • bullet chains
    for (const section of result.narrative.sections) {
      const boldMatches = section.text.match(/\*\*/g) ?? [];
      expect(boldMatches.length % 2).toBe(0);
      expect(section.text).not.toMatch(/[^\n]\s+•\s+/);
    }

    // 5. Tension reconciliations do not cite the same placement twice or dump citation labels
    expect(fullText).not.toMatch(/The favorable testimony \(/);
    expect(fullText).not.toMatch(/The challenging testimony \(/);
    expect(fullText).not.toMatch(/\*\*Chart Factors:\*\*/i);

    // 6. Bold reader-specific section titles, flowing paragraphs, no raw trait inventory, meaningful astrology names preserved
    expect(result.narrative.sections.length).toBeGreaterThanOrEqual(4);
    expect(fullText).toMatch(/^\*\*[^*\n]+\*\*/m);
    expect(fullText).not.toMatch(/^[-•]\s+/m);
    expect(fullText).toContain("Mercury and Saturn contact");
    expect(fullText).toContain("Moon testimony");

    // 7. No leaked raw orb text, awkward decan flavor prefixes, stock coaching/hedging, routing boilerplate, or poetic filler
    expect(fullText).not.toMatch(/\(\s*\d+(?:\.\d+)?°\s*orb\s*\)/i);
    expect(fullText).not.toMatch(/aura of [a-z]+\s+flavor:\s*decan/i);
    expect(fullText).not.toMatch(/\b(?:cosmic|sacred mirror|tapestry|bastion|alchemist|underworld)\b/i);
    expect(fullText).not.toMatch(/\bChart weighting marks\b/i);
    expect(fullText).not.toMatch(/\bYour vitality rises\b/i);
    expect(fullText).not.toMatch(/\bAt its best, this gives you\b/i);
    expect(fullText).not.toMatch(/\bUnder stress, watch the trap\b/i);
    expect(fullText).not.toMatch(/\bThis could suggest\b/i);
    expect(fullText).not.toMatch(/\bYou might possibly\b/i);
    expect(fullText).not.toMatch(/\bWatch out for the trap of\b/i);
    expect(fullText).not.toMatch(/is routed through Agent House/i);
    expect(fullText).not.toMatch(/\bVenus-toned\b/i);
    expect(fullText).not.toMatch(/\b(?:diagnostic intellect|emotional regulation|protective strategies|psychological safety|attachment wounds|somatic gut-instincts)\b/i);
  });

  it("legacy display helper preserves the master-generated meaning rather than rewriting it", () => {
    const prose = "**A specific reading**\n\nMercury semisextile Saturn may add precision. Venus Mahadasha describes a symbolic timing window; no event is guaranteed.";
    expect(scrubLeaks("  "+prose+"  ")).toBe(prose);
  });

  it("preserves traditional names and chart-supported qualifications in reader prose", () => {
    const sample = "With your Ascendant in Capricorn and Moon trine Jupiter in House 7, Nakshatra Pushya and Lot of Fortune qualify the symbolic reading at 14.2°.";
    expect(scrubNonHoraryAstrologyJargon(sample)).toBe(sample);
    expect(scrubLeaks(sample)).toBe(sample);
  });
});

