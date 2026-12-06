import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PLACEMENT_METHODS } from "./registry";
import { MINI_SYNTHESIS_STYLE } from "../master-interpreter";

// A source-level regression lock: do not silently rewrite the reference
// synthesis or replace its distinct claim/evidence validation behavior.
const orchestrator = readFileSync(fileURLToPath(new URL("./orchestrator.ts", import.meta.url)), "utf8");
const pipeline = readFileSync(fileURLToPath(new URL("../astrologyKnowledge/synthesis/interpretationPipeline.ts", import.meta.url)), "utf8");
const policy = readFileSync(fileURLToPath(new URL("../astrologyKnowledge/synthesis/communicationPolicy.ts", import.meta.url)), "utf8");

describe("Planetary Placement Synthesis reference contract", () => {
  it("retains the 18 named method adapters, without duplicates", () => {
    expect(PLACEMENT_METHODS).toHaveLength(18);
    expect(new Set(PLACEMENT_METHODS.map(x => x.method)).size).toBe(18);
    for (const id of ["western", "vedic", "arabic", "nakshatra", "manzil", "chineseXiu", "decan", "lots", "sect", "fixedStars", "genesis", "behavior", "lifeEvents", "kabbalah", "godAgent", "aspects", "transits", "timing"]) {
      expect(PLACEMENT_METHODS.some(x => x.method === id)).toBe(true);
    }
  });
  it("keeps the human-facing two-paragraph reference and evidence trace", () => {
    expect(MINI_SYNTHESIS_STYLE).toMatch(/second[\s-]person/i);
    expect(orchestrator).toMatch(/Write (?:exactly )?two flowing second-person paragraphs/);
    expect(orchestrator).toContain("CROSS-METHOD CONVERGENCES:");
    expect(orchestrator).toContain("CROSS-METHOD CONTRADICTIONS:");
    expect(orchestrator).toContain("const allowedIds = new Set");
    expect(orchestrator).toContain("parseClaims(rawSynthesis)");
    expect(orchestrator).toContain("PLACEMENT_SYNTHESIS_REPAIR");
    expect(orchestrator).toContain('"placement-reference"');
    expect(pipeline).toContain('layout === "placement-reference"');
  });
  it("applies the shared communication policy after layout preparation", () => {
    const placement = pipeline.indexOf('layout === "placement-reference"');
    const communication = pipeline.indexOf("withUniversalCommunication(messages)");
    expect(placement).toBeGreaterThan(0);
    expect(communication).toBeGreaterThan(placement);
    expect(policy).toContain("CREATOR_MASTER_PROMPT");
    expect(policy).toContain("TECHNICAL_COMMUNICATION_CONTRACT");
  });
});
