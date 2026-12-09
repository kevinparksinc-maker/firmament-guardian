import type { ChartResult } from "../../astronomy";
import type { UnifiedMasterChartSnapshot } from "../../masterChart/types";
import { buildAstrologyEvidencePacket } from "../evidencePacket";
import { canonDossierToEvidenceItems, retrieveChartCanonDossier } from "../canon/retriever";
import { seferYetzirahEvidence } from "../canon/seferYetzirah";
import { buildCanonRuleApplications } from "./canonApplications";
import { auditCanonRetrieval } from "./canonRetrievalAudit";
import { synthesisMethodLedger } from "./methodOutcomes";
import { synthesizeMasterReading } from "./synthesizer";
import type { SynthesisResult } from "./types";

export async function synthesizeSnapshotEvidence(
  snapshot: UnifiedMasterChartSnapshot,
  mode: "natal" | "transit" | "combined",
  question: string
): Promise<{
  canonicalChart: ChartResult;
  synthesis: SynthesisResult;
  evidencePacket: ReturnType<typeof buildAstrologyEvidencePacket>;
}> {
  const canonicalChart = snapshot.natal;
  if (!canonicalChart) {
    throw new Error(
      "Master Chart snapshot is missing its canonical natal chart."
    );
  }
  const packet = buildAstrologyEvidencePacket(canonicalChart, question, mode);
  const canonApplications = buildCanonRuleApplications(
    snapshot,
    packet.canonEvidence
  );
  // A combined/event snapshot has its own calculated placements. Retrieve its
  // Canon separately and retain a scope prefix on every rule and evidence ID.
  // Do not apply natal doctrine to an event placement just because names match.
  const event = snapshot.transit?.framework;
  if (mode !== "natal" && event?.natal) {
    const eventCanon = [
      ...canonDossierToEvidenceItems(retrieveChartCanonDossier(event.natal)),
      ...seferYetzirahEvidence(event.natal, "natal"),
    ];
    canonApplications.push(...buildCanonRuleApplications(event, eventCanon).map(rule => ({
      ...rule,
      canonEvidenceId: "transit:" + rule.canonEvidenceId,
      calculationEvidenceIds: rule.calculationEvidenceIds.map(id => "transit:" + id),
    })));
  }
  const synthesis = await synthesizeMasterReading({
    snapshot,
    readingMode: mode,
    userQuestion: question,
    canonApplications,
  });
  synthesis.canonRetrievalAudit = auditCanonRetrieval(canonApplications, synthesis.canonApplications, synthesisMethodLedger(snapshot).flatMap(layer=>layer.evidenceIds));
  return { canonicalChart, synthesis, evidencePacket: packet };
}
