import { GENESIS_QUESTIONS } from "../../genesisLifeStoryInquiry";
import type { CanonRuleApplication, SynthesisResult } from "./types";
import { synthesisMethodLedger } from "./methodOutcomes";

/**
 * Local method-by-method Canon work order. The tables in interpretationEvidence
 * carry the actual text exactly once; this index links every calculation,
 * judgment and retrieved Canon rule without sampling or ranking away findings.
 */
export function prepareCanonWorkOrder(synthesis: SynthesisResult, canon: readonly CanonRuleApplication[]) {
  const ledger = synthesisMethodLedger(synthesis.sourceSnapshot);
  const byId = new Map(synthesis.methodOutcomes.map(m => [m.methodId, m]));
  const canonIndex = new Map(canon.map((r, i) => [r.canonEvidenceId, i]));
  const byEvidence = new Map<string, Set<number>>();
  for (const [i, rule] of Array.from(canon.entries())) for (const id of rule.calculationEvidenceIds ?? []) {
    const refs = byEvidence.get(id) ?? new Set<number>();
    refs.add(i); byEvidence.set(id, refs);
  }
  const linked = new Set<number>();
  const domains = new Map<string, Set<string>>();
  const subjects = new Map<string, Set<string>>();
  const assignedFindings = new Set<string>();
  const methods = ledger.map(layer => {
    const outcome = byId.get(layer.id);
    const refs = new Set<number>();
    const rawIds = new Set([...(layer.evidenceIds ?? []), ...(outcome?.evidenceIds ?? [])]);
    for (const id of Array.from(rawIds)) for (const ref of Array.from(byEvidence.get(id) ?? [])) refs.add(ref);
    for (const rule of outcome?.canonApplications ?? []) {
      const index = canonIndex.get(rule.canonEvidenceId);
      if (index !== undefined) refs.add(index);
    }
    const findings = (outcome?.findingJudgments ?? []).map(f => {
      const ruleRefs = Array.from(new Set((f.rules ?? []).map(r => canonIndex.get(r.canonEvidenceId)).filter((i): i is number => i !== undefined)));
      for (const ref of ruleRefs) refs.add(ref);
      for (const [map, key] of [[domains, f.domain], [subjects, f.subject]] as const) {
        const group = map.get(key) ?? new Set<string>(); group.add(f.id); map.set(key, group);
      }
      assignedFindings.add(f.id);
      return { findingId: f.id, subject: f.subject, domain: f.domain, valence: f.valence, strength: f.strength, evidenceIds: f.evidenceIds, ruleRefs };
    });
    for (const ref of Array.from(refs)) linked.add(ref);
    const interpretedIds = new Set(findings.flatMap(f => f.evidenceIds));
    return {
      methodId: layer.id, tradition: layer.tradition, frame: layer.frame,
      calculationStatus: layer.status, interpretationStatus: outcome?.status ?? "missing-outcome",
      allCalculationIds: Array.from(rawIds), findingIds: findings.map(f => f.findingId),
      canonRefs: Array.from(refs), findings,
      missingJudgmentIds: layer.status === "computed-with-result" ? Array.from(rawIds).filter(id => !interpretedIds.has(id)) : [],
      interpretationRoute: "Use every actual judgment and explicitly applied rule; retain favorable, difficult and mixed contributions. Missing judgments are limitations, not license to invent meaning.",
      limitations: outcome?.strengthAndLimitations ?? (layer.notes ? [layer.notes] : []),
    };
  });
  const unmatchedCanonRefs = canon.map((_, i) => i).filter(i => !linked.has(i));
  const orphanFindingIds = synthesis.methodOutcomes.flatMap(m => m.findingJudgments.map(f => f.id)).filter(id => !assignedFindings.has(id));
  const missingOutcomeIds = methods.filter(m => m.interpretationStatus === "missing-outcome").map(m => m.methodId);
  const incompleteMethodIds = methods.filter(m => m.calculationStatus === "computed-with-result" && (m.interpretationStatus !== "interpreted" || m.missingJudgmentIds.length > 0)).map(m => m.methodId);
  const sectionDomains: Record<string, string[]> = {
    "The Child Before Self-Awareness": ["identity", "family_home", "energy_wellbeing"],
    "Home, Parents, and Family Atmosphere": ["family_home", "relationships", "identity"],
    "Childhood Memories and Emotional Formation": ["family_home", "identity", "relationships", "choices_obstacles"],
    "School, Learning, and Early Social Life": ["identity", "purpose_work", "relationships", "choices_obstacles"],
    "Friendship, Belonging, and Social Identity": ["relationships", "identity", "family_home"],
    "Adolescence and the Emerging Self": ["identity", "autonomy_power", "relationships", "timing"],
    "The Private Emotional World": ["identity", "energy_wellbeing", "family_home", "choices_obstacles"],
    "Love, Intimacy, and Partnership": ["relationships", "family_home", "identity", "resources_wealth"],
    "Work, Money, Survival, and Ambition": ["purpose_work", "resources_wealth", "autonomy_power", "timing"],
    "Crisis, Conflict, and Transformation": ["choices_obstacles", "autonomy_power", "energy_wellbeing", "timing"],
    "Spirituality, Ancestry, and Awakening": ["identity", "family_home", "purpose_work", "choices_obstacles"],
    "The Historian's Final Synthesis": Array.from(domains.keys()),
  };
  const genesisQuestions = GENESIS_QUESTIONS.map(q => ({ id: q.id, domains: sectionDomains[q.section] ?? Array.from(domains.keys()) }));
  return {
    instructions: "This work order is prepared locally before AI composition. Every method's actual calculation and individual judgment are in the accompanying tables. ruleRefs and canonRefs index the single complete Canon table. A method-level reference is a candidate qualification, not proof of agreement; only a judgment's ruleRefs establish its explicit applied rules. Read all matched rules including unmatchedCanonRefs: an unlinked row is not an independent or confirmed judgment. Genesis routes all 72 questions to starting domains, not restrictive filters or fabricated answers. No finding is removed because of strength, ranking, lens or keyword. Respect scope and actual calculation status.",
    counts: { methods: methods.length, judgments: assignedFindings.size, canon: canon.length, linkedCanon: linked.size, unmatchedCanon: unmatchedCanonRefs.length },
    methods, domains: Array.from(domains, ([domain, ids]) => [domain, Array.from(ids)]),
    subjects: Array.from(subjects, ([subject, ids]) => [subject, Array.from(ids)]),
    genesisQuestions, unmatchedCanonRefs, orphanFindingIds, missingOutcomeIds, incompleteMethodIds,
    allMethodsAccountedFor: missingOutcomeIds.length === 0 && orphanFindingIds.length === 0,
    allComputedMethodsInterpreted: incompleteMethodIds.length === 0,
    allCanonRowsAccountedFor: linked.size + unmatchedCanonRefs.length === canon.length,
  };
}
