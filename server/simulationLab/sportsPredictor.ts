import { z } from "zod";
import {
  interpretationText,
  parseLlmJsonObject,
  runInterpretation,
} from "../astrologyKnowledge/synthesis/interpretationPipeline";
import type { SynthesisResult } from "../astrologyKnowledge/synthesis/types";
import type { GameChartSnapshot, MethodResult } from "../../shared/simulationLab/contracts";
import { teamSideForHouse } from "../../shared/simulationLab/teamHouses";
import type { ChartResult } from "../astronomy";

const PLANET_WEIGHTS: Record<string, number> = {
  Sun: 5, Moon: 5, Mars: 5, Jupiter: 5, Saturn: 5, Pluto: 5,
  Mercury: 4, Neptune: 4, Venus: 3, Uranus: 3,
};
const NODE_WEIGHTS: Record<string, number> = { "North Node": 5, "South Node": 3 };

/** Transparent experimental house-occupancy baseline, not a calibrated win model.
 * Venus is deliberately included as devotional/competitive investment.
 * No fabricated planetary positions and no implied probability.
 */
export function evaluatePlanetaryTeamHouses(chart: ChartResult): MethodResult {
  if (!chart.ascendant || chart.houses.length !== 12)
    throw new Error("SPORTS_HOUSE_METHOD_NO_ASCENDANT: Sunrise-anchored event houses required.");
  const bodies = [...chart.movingBodies, chart.northNode, chart.southNode];
  const seen = new Set<string>();
  let asc = 0, desc = 0;
  const contributing: string[] = [];
  for (const body of bodies) {
    if (seen.has(body.name)) continue;
    seen.add(body.name);
    const weight = PLANET_WEIGHTS[body.name] ?? NODE_WEIGHTS[body.name];
    if (weight === undefined) continue;
    if (!Number.isInteger(body.house) || body.house < 1 || body.house > 12)
      throw new Error(`SPORTS_HOUSE_METHOD_INVALID_HOUSE: ${body.name}`);
    const side = teamSideForHouse(body.house);
    if (side === "asc") asc += weight;
    else desc += weight;
    contributing.push(`${body.name} H${body.house} (${side.toUpperCase()}, ${weight})`);
  }
  if (!contributing.length) throw new Error("SPORTS_HOUSE_METHOD_NO_PLANETS");
  return {
    methodId: "sports-team-house-occupancy",
    methodName: "God/Agent event-chart team-house occupancy baseline",
    verdict: asc === desc ? "tie" : asc > desc ? "asc" : "desc",
    ascScore: asc,
    descScore: desc,
    evidenceIds: bodies.filter(b => PLANET_WEIGHTS[b.name] !== undefined || NODE_WEIGHTS[b.name] !== undefined)
      .map(b => `chart:body:${b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}:house`),
    what: `Calculated team-house occupancy: ASC ${asc}, DESC ${desc} weighted symbolic points.`,
    why: contributing.join("; "),
    consequence: "One experimental symbolic baseline; not a standalone game prediction.",
    limitations: [
      "These are configured symbolic weights, not statistical probabilities or validated causal effects.",
      "No weather, injuries, actual team quality, or opponent availability is included in this method.",
      "God View lacks a local horizon and must not be assigned fabricated team houses.",
    ],
  };
}

const outputSchema = z.object({
  selectedSide: z.enum(["asc", "desc", "no-pick"]),
  reasoning: z.string().trim().min(120).max(7000),
  keyFactors: z.array(z.object({
    methodId: z.string().min(1),
    finding: z.string().trim().min(12).max(500),
    evidenceIds: z.array(z.string().min(1)).min(1),
  })).min(1),
  contraryEvidence: z.string().trim().min(30).max(1200),
  conditions: z.string().trim().min(30).max(1200),
  confidence: z.enum(["low", "moderate"]),
  methodsReviewed: z.array(z.string().min(1)),
  canonReview: z.array(z.object({
    methodId: z.string().min(1),
    side: z.enum(["asc", "desc", "both", "neither", "undetermined"]),
    finding: z.string().trim().min(12).max(600),
    evidenceIds: z.array(z.string().min(1)),
  })).optional(),
});
export type SportsPrediction = z.infer<typeof outputSchema> & {
  team: string | null;
  methodCount: number;
  calculatedScore: { asc: number; desc: number };
  warning: string;
};

export function validateSportsPrediction(
  raw: unknown,
  snapshot: GameChartSnapshot,
  methods: readonly MethodResult[]
): SportsPrediction {
  const result = outputSchema.parse(raw);
  const ids = methods.map(m => m.methodId);
  if (new Set(ids).size !== ids.length || new Set(result.methodsReviewed).size !== ids.length ||
      !ids.every(id => result.methodsReviewed.includes(id)))
    throw new Error("SPORTS_PREDICTION_AUDIT_FAILED: Every method must be reviewed exactly once.");
  const source = new Map(methods.map(m => [m.methodId, m]));
  const available = new Set([...snapshot.chartEvidence, ...snapshot.physicalEvidence].map(e => e.id));
  const cited = new Set<string>();
  for (const factor of result.keyFactors) {
    const method = source.get(factor.methodId);
    if (!method || method.verdict === "unavailable")
      throw new Error("SPORTS_PREDICTION_AUDIT_FAILED: Unsupported method contribution.");
    for (const id of factor.evidenceIds) {
      if (!available.has(id) || !method.evidenceIds.includes(id))
        throw new Error(`SPORTS_PREDICTION_AUDIT_FAILED: Unsupported evidence ${id}.`);
    }
    cited.add(factor.methodId);
  }
  if (methods.some(m => m.verdict !== "unavailable" && m.evidenceIds.length && !cited.has(m.methodId)))
    throw new Error("SPORTS_PREDICTION_AUDIT_FAILED: Active method omitted from reasoning.");
  let asc = 0, desc = 0;
  for (const m of methods) {
    if (m.ascScore !== null && m.descScore !== null) {
      if (!Number.isFinite(m.ascScore) || !Number.isFinite(m.descScore) || m.ascScore < 0 || m.descScore < 0)
        throw new Error("SPORTS_PREDICTION_AUDIT_FAILED: Invalid calculated method scores.");
      asc += m.ascScore; desc += m.descScore;
    }
  }
  const pick = asc === desc ? "no-pick" : asc > desc ? "asc" : "desc";
  if (result.selectedSide !== pick)
    throw new Error("SPORTS_PREDICTION_AUDIT_FAILED: AI verdict conflicts with audited method arithmetic.");
  return {
    ...result,
    team: pick === "asc" ? snapshot.ascTeam : pick === "desc" ? snapshot.descTeam : null,
    methodCount: methods.length,
    calculatedScore: { asc, desc },
    warning: "Symbolic, experimental model; scores are not win probabilities. Confirm weather, injuries, and team form before acting.",
  };
}

/** The Canon review is a separate qualitative audit, never a second numeric tally. */
export function validateSportsCanonReview(prediction: SportsPrediction, synthesis: SynthesisResult): void {
  const outcomes = synthesis.methodOutcomes;
  const review = prediction.canonReview;
  if (!review || review.length !== outcomes.length || new Set(review.map(row => row.methodId)).size !== outcomes.length)
    throw new Error("SPORTS_CANON_REVIEW_INCOMPLETE: Every Canon method must be reviewed exactly once.");
  const byId = new Map(outcomes.map(outcome => [outcome.methodId, outcome]));
  for (const row of review) {
    const outcome = byId.get(row.methodId);
    if (!outcome) throw new Error("SPORTS_CANON_REVIEW_UNKNOWN_METHOD: " + row.methodId);
    const evidence = new Set([
      ...outcome.evidenceIds,
      ...outcome.calculatedFindings.map(finding => finding.evidenceId),
      ...outcome.findingJudgments.flatMap(finding => finding.evidenceIds),
    ]);
    if (row.evidenceIds.some(id => !evidence.has(id)))
      throw new Error("SPORTS_CANON_REVIEW_UNSUPPORTED_EVIDENCE: " + row.methodId);
    if (outcome.status === "interpreted" && evidence.size > 0 && row.evidenceIds.length === 0)
      throw new Error("SPORTS_CANON_REVIEW_MISSING_EVIDENCE: " + row.methodId);
    if (outcome.status !== "interpreted" && row.side !== "neither" && row.side !== "undetermined")
      throw new Error("SPORTS_CANON_REVIEW_INACTIVE_ATTRIBUTION: " + row.methodId);
  }
}

/** No fabricated judgment: LLM explains reproducible methods and must agree
 * with deterministic scores; contradictory outputs fail loudly.
 */
export async function predictSportsGame(
  snapshot: GameChartSnapshot,
  methods: readonly MethodResult[],
  synthesis: SynthesisResult
): Promise<SportsPrediction> {
  if (!methods.length) throw new Error("SPORTS_PREDICTION_NO_METHODS");
  const evidence = new Set([...snapshot.chartEvidence, ...snapshot.physicalEvidence].map(e => e.id));
  if (!snapshot.masterMethods?.synthesisAudit.passed)
    throw new Error("SPORTS_PREDICTION_MASTER_AUDIT_FAILED");
  for (const m of methods) {
    if (m.verdict === "unavailable" && (m.ascScore !== null || m.descScore !== null))
      throw new Error("SPORTS_PREDICTION_INVALID_UNAVAILABLE_METHOD");
    if (m.evidenceIds.some(id => !evidence.has(id)))
      throw new Error(`SPORTS_PREDICTION_UNTRACEABLE_EVIDENCE: ${m.methodId}`);
  }
  let asc = 0, desc = 0;
  for (const m of methods) {
    if (m.ascScore !== null && m.descScore !== null) {
      asc += m.ascScore; desc += m.descScore;
    }
  }
  const requiredSide = asc === desc ? "no-pick" : asc > desc ? "asc" : "desc";
  const response = await runInterpretation("SPORTS_PREDICTION", synthesis, {
    max_tokens: 6500,
    timeoutMs: 120_000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `THE ABSOLUTE — OFFICIAL SPORTS SIMULATION LAB REASONING FRAMEWORK.
Use the existing universal master reasoning architecture and COMPLETE CALCULATED INTERPRETATION DOSSIER as the authoritative Canon handoff. This route specializes that shared intelligence for a competitive event; it does not replace the Canon or recalculate the chart. Read the entire dossier, including the method ledger, finding judgments, calculation evidence, matched Canon rules, limitations and tensions. Do not reduce the reading to the numerical house baseline.

TEAM ATTRIBUTION AND FRAMES
ASC family: H1, H2, H3, H6, H10, H11. DESC family: H7, H8, H9, H12, H4, H5. Treat the opposite houses as corresponding team-relative functions. Attribute a configuration through actual house occupation, rulership, dispositorship, reception or a documented connection to a team significator. An aspect may affect both sides; do not assign a whole configuration to the team merely because one participant occupies its house. God View is the fixed background; Agent View is the venue-local, sunrise-anchored event chart. Do not assign local houses to God View. Keep scheduled game time separate from sunrise.

COMPETITIVE TRANSLATION
For each applicable calculated Canon method, determine WHAT it contributes, WHO it affects (ASC, DESC, both or neither), WHY the evidence supports that attribution, HOW it interacts with other findings, and its possible competitive CONSEQUENCE. Translate natal terminology into event-appropriate symbolism: identity and initiative, resources and depth, coordination, execution, resistance, pressure, recovery, collective support, command and achievement. H10 concerns competitive achievement and execution, not a player's vocation. Do not import natal personality, family, career or lifetime predictions into an event.
Use planetary nature for the competitive function, signs for expression, houses and rulers for the affected side and function, dignities and receptions for conditions and cooperation, aspects and configurations for flow/friction and interactions, applying/separating status for direction where calculated, and translation/collection or other horary testimony where actually applicable. Use computed strengths, yogas, lunar mansions and padas, decans, fixed stars, Lots, and other available traditions for their distinct Canon contributions, not as interchangeable votes. Respect each tradition's scope. Do not turn natal-only timing (such as a birth dasha) into game timing. Use Venus/Inanna's devotion, loyalty and competitive commitment as symbolic context, never automatic weakness or victory. Distinguish fall from detriment; distinguish an aspect pattern from a justified team benefit.

SYSTEMIC SYNTHESIS
Establish the dominant competitive dynamics for BOTH teams. Trace linked configurations, resolve contradictions where evidence allows, and explain which influences reinforce, modify, obstruct or counterbalance others. Prioritize supplied strength, direct team linkage and contextual applicability. Deduplicate overlapping testimony rather than counting the same chart feature as independent confirmation. A T-square or yoga is not inherently a team advantage. Explain how the contest might unfold symbolically only if the event evidence supports it; do not fabricate quarter-by-quarter outcomes, scores or timing. Make the narrative cohesive and detailed, not a cookbook inventory. Do not present symbolism as established causal sports science.
For each dossier method, return exactly one canonReview entry with its exact methodId, side, specific competitive contribution or reason it is unavailable/not applicable, and its own supporting evidence IDs. Interpreted methods with evidence must cite it. Reference-only, failed, no-result or non-applicable methods do not become active testimony. Mark an unsupported directional attribution undetermined; no forced conclusion.

SEPARATE BASELINE AND SYNTHESIS
The calculated sports methods supply the audited numeric baseline. Explain whether the qualitative Canon synthesis reinforces, qualifies or conflicts with that baseline; never conceal contrary evidence. selectedSide MUST equal requiredSide because this existing field represents only the arithmetic baseline. A tied baseline is no-pick. Do not treat a small numerical difference as significant or convert symbolic points into a probability, score, spread, margin or statistical confidence. Use low confidence when only the house baseline is scored. The qualitative Canon review does not add uncalibrated numeric points.
Keep physical evidence (team form, injuries, weather, matchups and statistical simulations) separate from symbolic interpretation. Never invent missing observations, results, calculations or sources; explicitly state missing prerequisites. Do not imply that the 10,000-game simulator or other unconnected methods have run.

OUTPUT CONTRACT
Return JSON exactly with selectedSide, reasoning (detailed integrated comparative narrative, 120-7000 characters), keyFactors (array of {methodId,finding,evidenceIds} for calculated sports methods), contraryEvidence, conditions, confidence ("low" or "moderate"), methodsReviewed (every sports methodId exactly once), and canonReview (array of {methodId,side,finding,evidenceIds}, every dossier methodId exactly once; side is "asc", "desc", "both", "neither" or "undetermined"). Every active sports method with evidence MUST have at least one keyFactor using its exact supplied evidence IDs. Keep the sports method and Canon method IDs separate. Use exact evidence IDs, never invent them. Scores are symbolic points, NOT win probabilities.` },
      { role: "user", content: JSON.stringify({
        game: { id: snapshot.id, league: snapshot.league, date: snapshot.scheduledStart,
          ascTeam: snapshot.ascTeam, descTeam: snapshot.descTeam, venue: snapshot.venue },
        requiredSide, computedSymbolicTotals: { asc, desc }, methods,
        chartEvidence: snapshot.chartEvidence, physicalEvidence: snapshot.physicalEvidence,
        calculatedMasterMethods: snapshot.masterMethods?.base.map(m => ({
          id: m.id, status: m.status, frame: m.frame, name: m.name,
          evidenceIds: m.evidenceIds, sourceIds: m.sourceIds,
        })),
      }) },
    ],
  });
  const parsed = parseLlmJsonObject(
    interpretationText(response),
    "SPORTS_PREDICTION_INVALID_JSON"
  );
  const prediction = validateSportsPrediction(parsed, snapshot, methods);
  validateSportsCanonReview(prediction, synthesis);
  return prediction;
}
