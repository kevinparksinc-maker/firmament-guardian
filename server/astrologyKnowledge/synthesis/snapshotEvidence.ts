import type { ChartResult } from "../../astronomy";
import type { UnifiedMasterChartSnapshot } from "../../masterChart/types";
import { buildAstrologyEvidencePacket } from "../evidencePacket";
import { buildCanonRuleApplications } from "./canonApplications";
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
  const synthesis = await synthesizeMasterReading({
    snapshot,
    readingMode: mode,
    userQuestion: question,
    canonApplications,
  });
  return { canonicalChart, synthesis, evidencePacket: packet };
}
