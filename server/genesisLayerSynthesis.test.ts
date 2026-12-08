import { describe, expect, it } from "vitest";
import { MASTER_METHOD_IDS } from "./masterChart/registry";
import { GENESIS_QUESTIONS } from "./genesisLifeStoryInquiry";
import { buildGenesisStoryInquiry, genesisStorySystem } from "./genesisStoryMode";
import { GENESIS_LAYER_ROLES, buildGenesisLayerSynthesis, auditGenesisLayerTrace, splitGenesisProseTrace, mergeGenesisLayers, assessGenesisLayers, buildGenesisCoverageRepair, buildGenesisContributionIndex, GENESIS_SHARED_COMPOSITION, auditGenesisSemanticReview } from "./genesisLayerSynthesis";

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
  it("assesses every supplied layer, preserves eligible evidence and targets only missing contributions", () => {
    const merged = mergeGenesisLayers([...layers, { ...layers[0], evidenceIds: ["strength:2"] }, { ...layers[0], status: "unavailable", evidenceIds: ["unavailable:1"] }]);
    expect(merged).toHaveLength(3);
    expect(merged[0].evidenceIds).toEqual(["strength:1", "strength:2"]);
    expect(assessGenesisLayers(merged).map(l => l.applicable)).toEqual([true, true, false]);
    const audit = auditGenesisLayerTrace(merged, [row], quote);
    expect(audit.registered).toBe(3);
    expect(audit.assessed).toBe(3);
    expect(audit.nonApplicable).toBe(1);
    expect(audit.missing).toEqual(["vedic-yogas"]);
    const repair = buildGenesisCoverageRepair(merged, audit);
    expect(repair).toContain("vedic-yogas");
    expect(repair).not.toContain("shadbala");
    expect(repair).not.toContain("current-transits");
  });
  it("builds a compact cross-method domain index without claiming shared domains prove agreement", () => {
    const index = buildGenesisContributionIndex([
      { methodId: "shadbala", status: "calculated", evidenceIds: ["strength:1"], findingJudgments: [{id:"strength:1", subject:"Moon", domain:"family_home", valence:"supportive"}] },
      { methodId: "vedic-yogas", status: "calculated", evidenceIds: ["yoga:1"], findingJudgments: [{id:"yoga:1", subject:"Moon", domain:"family_home", valence:"challenging"}] },
      { methodId: "current-transits", status: "unavailable", evidenceIds: [], findingJudgments: [] },
    ]);
    expect(index).toContain("family_home / supportive");
    expect(index).toContain("family_home / challenging");
    expect(index).toContain("no eligible personal result");
    expect(index).toContain("candidates for synthesis, not proof of agreement");
    expect(GENESIS_SHARED_COMPOSITION).toContain("never which relevant traditions");
    expect(GENESIS_SHARED_COMPOSITION).toContain("Horary");
  });
  it("does not accept an author's complete trace as a semantic review and rejects partial, duplicate or unsupported review rows", () => {
    const supported = { ...row, status:"supported" };
    const yoga = { ...row, layerId:"vedic-yogas", evidenceId:"yoga:1", status:"supported" };
    expect(auditGenesisSemanticReview(layers, [supported, { ...yoga, status:"partial" }], quote).status).toBe("incomplete");
    expect(auditGenesisSemanticReview(layers, [supported, supported, yoga], quote).missing).toEqual(["shadbala"]);
    expect(auditGenesisSemanticReview(layers, [supported, {...yoga, evidenceId:"wrong"}], quote).supported).toBe(1);
    expect(auditGenesisSemanticReview(layers, [supported, yoga], quote).status).toBe("passed");
  });
  it("separates internal trace metadata from the Western human story", () => {
    const split = splitGenesisProseTrace(`${quote}\n\nGENESIS_LAYER_TRACE_JSON: ${JSON.stringify([row])}`);
    expect(split.prose).toBe(quote);
    expect(split.trace).toEqual([row]);
    expect(splitGenesisProseTrace(`${quote}\nGENESIS_LAYER_TRACE_JSON: broken`).prose).toBe(quote);
  });
});
