import { describe, expect, it } from "vitest";
import { MASTER_METHOD_IDS } from "./masterChart/registry";
import { GENESIS_QUESTIONS } from "./genesisLifeStoryInquiry";
import { buildGenesisStoryInquiry, genesisStorySystem } from "./genesisStoryMode";
import { GENESIS_LAYER_ROLES, buildGenesisLayerSynthesis, auditGenesisLayerTrace, splitGenesisProseTrace } from "./genesisLayerSynthesis";

describe("Genesis all-layer narrative composition", () => {
  const layers = [
    { id: "shadbala", label: "Strength", status: "calculated", evidenceIds: ["strength:1"] },
    { id: "vedic-yogas", label: "Yogas", status: "calculated", evidenceIds: ["yoga:1"] },
    { id: "current-transits", label: "Transits", status: "unavailable", evidenceIds: [] },
  ];
  const quote = "You may discover confidence when your family encourages your particular gift.";
  const row = { layerId: "shadbala", evidenceId: "strength:1", quote, contribution: "Qualifies how readily the capacity can find expression." };
  it("gives every master registry method its own interpretation role", () => {
    expect(MASTER_METHOD_IDS.every(id => Boolean(GENESIS_LAYER_ROLES[id]))).toBe(true);
    expect(Object.keys(GENESIS_LAYER_ROLES)).toHaveLength(42);
    for (const lens of ["western", "vedic"] as const) {
      const prompt = buildGenesisStoryInquiry(lens);
      expect(GENESIS_QUESTIONS).toHaveLength(72);
      for (const q of GENESIS_QUESTIONS) expect(prompt).toContain(`${q.id}. [${q.section}] ${q.question}`);
      expect(genesisStorySystem(lens)).toContain("The AI remains the author");
    }
  });
  it("requires independent contributions and traces only eligible layers", () => {
    const prompt = buildGenesisLayerSynthesis(layers, "json");
    expect(prompt).toContain("shadbala, vedic-yogas");
    expect(prompt).toContain("genesisLayerTrace");
    expect(prompt).toContain("Each row must contain layerId");
    const report = auditGenesisLayerTrace(layers, [row, { ...row, layerId: "vedic-yogas" }, { ...row, quote: "fabricated text not in the reading at all" }], quote);
    expect(report.expected).toBe(2);
    expect(report.traced).toBe(1);
    expect(report.missing).toEqual(["vedic-yogas"]);
  });
  it("separates internal trace metadata from the Western human story", () => {
    const split = splitGenesisProseTrace(`${quote}\n\nGENESIS_LAYER_TRACE_JSON: ${JSON.stringify([row])}`);
    expect(split.prose).toBe(quote);
    expect(split.trace).toEqual([row]);
    expect(splitGenesisProseTrace(`${quote}\nGENESIS_LAYER_TRACE_JSON: broken`).prose).toBe(quote);
  });
});
