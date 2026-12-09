import type { CanonRuleApplication } from "./types";

/** Exact retention and evidence-link accounting; not a validation of traditional doctrine. */
export function auditCanonRetrieval(retrieved: readonly CanonRuleApplication[], organized: readonly CanonRuleApplication[], validCalculationIds: readonly string[]) {
  const key = (row: CanonRuleApplication) => JSON.stringify([row.ruleId,row.sourceId,row.technique,row.subject,row.statement,row.confidence,row.implementationStatus]);
  const byId = new Map<string, Set<string>>();
  const retained = new Map(organized.map(row => [row.canonEvidenceId,key(row)]));
  const validIds = new Set(validCalculationIds);
  for (const row of retrieved) {
    const entries=byId.get(row.canonEvidenceId) ?? new Set<string>();
    entries.add(key(row)); byId.set(row.canonEvidenceId,entries);
  }
  const missingIds=Array.from(byId.keys()).filter(id=>!retained.has(id));
  const conflictingIds=Array.from(byId).filter(([id,values])=>values.size!==1 || (retained.has(id)&&!values.has(retained.get(id)!))).map(([id])=>id);
  const invalidLinkIds=organized.filter(row=>row.calculationEvidenceIds.some(id=>!validIds.has(id))).map(row=>row.canonEvidenceId);
  const unlinkedIds=organized.filter(row=>row.calculationEvidenceIds.length===0).map(row=>row.canonEvidenceId);
  return {sourceRows:retrieved.length,distinctRetrievedIds:byId.size,
    retainedIds:Array.from(byId.keys()).filter(id=>retained.has(id)&&!conflictingIds.includes(id)).length,
    missingIds,conflictingIds,invalidLinkIds,unlinkedIds,
    exactRetentionPassed:missingIds.length===0&&conflictingIds.length===0,
    linkIntegrityPassed:invalidLinkIds.length===0,
    verification:"retrieved-row-retention-and-link-membership-not-semantic-proof" as const};
}
export type CanonRetrievalAudit = ReturnType<typeof auditCanonRetrieval>;
