import { describe, expect, it } from "vitest";
import { prepareCanonWorkOrder } from "./canonWorkOrder";
import type { CanonRuleApplication, SynthesisResult } from "./types";

describe("Canon work order", () => {
  it("retains every method, every finding, unmatched rules and all 72 questions", () => {
    const rule = (id: string, evidenceIds: string[]): CanonRuleApplication => ({
      canonEvidenceId: id, ruleId: id, sourceId: "test", sourceTitle: "test",
      technique: "test", subject: "Moon", statement: "Chart-matched symbolic meaning",
      calculationEvidenceIds: evidenceIds, confidence: "reference-only",
    });
    const canon = [rule("a", ["moon"]), rule("b", ["moon"]), rule("unlinked", [])];
    const synthesis = {
      sourceSnapshot: { methodExecutionLedger: [
        { id: "one", evidenceIds: ["moon"], status: "computed-with-result", tradition: "western", frame: "agent" },
        { id: "two", evidenceIds: ["mars"], status: "computed-with-result", tradition: "vedic", frame: "agent" },
      ] },
      methodOutcomes: [
        { methodId: "one", status: "interpreted", evidenceIds: ["moon"], canonApplications: canon.slice(0,2), findingJudgments: [
          { id: "f1", subject: "Moon", domain: "family_home", valence: "supportive", strength: "moderate", evidenceIds: ["moon"], rules: [canon[0]] },
          { id: "f2", subject: "Moon", domain: "family_home", valence: "challenging", strength: "subtle", evidenceIds: ["moon"], rules: [canon[1]] },
        ] },
        { methodId: "two", status: "failed", evidenceIds: ["mars"], canonApplications: [], findingJudgments: [] },
      ],
    } as unknown as SynthesisResult;
    const work = prepareCanonWorkOrder(synthesis, canon);
    expect(work.methods.map(m => m.methodId)).toEqual(["one", "two"]);
    expect(work.methods[0].findingIds).toEqual(["f1", "f2"]);
    expect(work.methods[0].canonRefs).toEqual([0,1]);
    expect(work.methods[1].missingJudgmentIds).toEqual(["mars"]);
    expect(work.unmatchedCanonRefs).toEqual([2]);
    expect(work.genesisQuestions.map(q => q.id)).toEqual(Array.from({length:72}, (_,i)=>i+1));
    expect(work.allCanonRowsAccountedFor).toBe(true);
    expect(work.allMethodsAccountedFor).toBe(true);
    expect(work.allComputedMethodsInterpreted).toBe(false);
    expect(work.incompleteMethodIds).toEqual(["two"]);
  });
});
