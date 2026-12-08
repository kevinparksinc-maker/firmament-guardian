/** Genesis interpretation contracts. These are symbolic reading instructions, not calculations. */
export const GENESIS_LAYER_ROLES: Readonly<Record<string, string>> = {
  "western-planets-and-signs": "Who and how: planet function (needs, drives, intelligence, affection, energy) expressed through the sign's manner; give recognizable temperament, gifts and behavior.",
  "sumerian-celestial-foundations": "Historical symbolic context only unless a personal chart judgment is supplied; never invent a personal omen.",
  "western-houses-and-angles": "Where: connect each relevant planetary function to its actual life arena, roots, relationships, public life or private life. Keep God View baseline and Agent View delivery distinct.",
  "western-aspects-and-orbs": "How functions cooperate, collide or modify one another; explain the everyday consequence of each materially distinct relationship, relative closeness and configuration.",
  "western-essential-dignities": "Capacity and delivery: sign dignity, bounds, faces, triplicity, reception and sect where provided; qualify ease, effort, dependence, opportunities and limitations without equating strength with goodness.",
  "fixed-stars-royal-watchers": "Distinct natal anchor meanings and active contact meanings according to the supplied fixed-star policy; integrate each eligible meaning in its life domain, respecting the recorded orb and activation status; do not invent contacts.",
  "arabic-hermetic-lots": "Distinguish fortune and circumstances, spirit and intention, desire, necessity, courage, victory and nemesis; show how each supplied Lot's sign, house and connections color its specific life domain.",
  "arabic-lunar-manazil": "Arabic lunar-station character and traditional imagery: add a distinct way a planet's impulse seeks expression, relating it to its actual placement; not interchangeable with Nakshatra or Xiu.",
  "vedic-nakshatras-and-padas": "Motivational roots, gifts, desires, deity/shakti and the specific quarter's manner; connect the specific traditional meaning to learning, work, bonds or self-development, rather than repeating the sign.",
  "vedic-vargas-divisional": "Specialized corroboration: D2 resources, D3 initiative/siblings, D9 maturity/partnership/dharma, D10 vocation/public contribution, and any other supplied division; qualify the natal promise, never substitute an uncalculated chart.",
  "vedic-dasha-and-ashtakavarga": "When and under what support: explain each available period through its actual lords, natal promise and age, and use BAV/SAV as relative support or friction in the implicated life areas, not a guarantee.",
  "vedic-graha-drishti": "Directed planetary and sign influences: show what one life domain contributes to, pressures or supports in another; distinguish from Western geometrical aspects.",
  "vedic-shadbala": "Relative functional capacity of each planet: use the actual strength values to qualify ability to express its themes, distinguish capacity from beneficence, and explain any strong/weak contrasts in ordinary life.",
  "vedic-bhava-bala": "Relative capacity of life arenas: distinguish well-supported domains from those requiring additional effort; reconcile with their lords and planetary occupants.",
  "chinese-lunar-mansions-xiu": "Distinct Chinese lunar-lodge symbolic character and traditional image; connect its supplied meaning to the actual planet and life domain, without merging it with Indian or Arabic mansions.",
  "elemental-decans": "Sub-sign elemental family and decan/face flavor where supplied: add the particular way a gift, drive or challenge takes shape, distinguishing it from signs, bounds and lunar stations.",
  "kabbalah-sefer-yetzirah": "Use the supplied Mothers, Doubles and Simples correspondences to articulate a distinct symbolic tension or capacity in the human experience; never claim divine authority or manufacture an uncalculated correspondence.",
  "genesis-behavioral-patterns": "Link repeated triggers, motivations, choices and consequences to the 72 questions; explain how the child, private self and adult may express the same underlying theme.",
  "transit-activation-layer": "Present temporary activation: explain what natal tendency may become salient now, in which life domain and for what supplied window; never turn a transit into lifelong destiny.",
  "planetary-placements": "Planet's natural function + sign expression + actual house context + traditional placement interpretation: explain gifts, circumstances, and limitations in real life, not simply a personality adjective.",
  "house-lordships": "Trace the houses each ruler governs into the house it occupies: which life areas feed, depend on, constrain or open opportunities in another? Explain the concrete connection.",
  "entwinement": "Connect interacting placements, dispositors, receptions and configurations into a cause-and-consequence account; distinguish corroboration from independent testimony.",
  "rahu-ketu": "Familiar patterns and developing unfamiliar capacities: interpret both actual signs, houses, rulers and modifiers; do not assert a past-life biography or reduce every chart to approval versus service.",
  "nakshatras-padas": "Add distinct lunar-mansion motivation, traditional gifts, shakti and quarter-specific expression to the actual planetary functions.",
  "vimshottari-dasha": "For each supplied major period, explain its traditional themes (e.g. Sun identity/authority, Moon nurturing/self-image/belonging, Mars initiative/effort/conflict), actual lordship, placement and condition, realistic age-related life expression and transition to the next period.",
  "antardasha": "Explain how the main lord sets the background and the sublord modifies its experience; describe the actual active window and age-appropriate circumstances, not merely two planet names.",
  "vedic-yogas": "For each detected eligible Yoga, explain its distinctive traditional promise or challenge, actual participating planets/lordships, strength and modifications; distinguish education, recognition, prosperity, opportunity, vocation and obstacles rather than repeating crisis language.",
  "dharma-houses": "Identity, creative intelligence, learning, mentorship, beliefs and meaningful direction; connect actual placements and rulers to interests, abilities and calling.",
  "artha-houses": "Resources, livelihood, service and professional standing: explain realistic material opportunities and limitations for this age and chart, not automatic wealth or hardship.",
  "kama-houses": "Curiosity, expression, companionship, intimacy, friendship and aspirations: describe what the person seeks and enjoys, in relation to other people.",
  "moksha-houses": "Home and emotional roots, shared vulnerability and change, solitude and release: distinguish these functions rather than treating every indication as crisis or loss.",
  "shadbala": "Qualify each relevant planet's actual capacity and its ability to deliver its promise; strength is not automatically good fortune.",
  "bhava-bala": "Qualify the relative support of actual life arenas, incorporating occupants and lords; do not convert low scores into inevitable failure.",
  "ashtakavarga": "Use the actual relative support scores to refine where progress may require effort or find assistance; explain the life area and qualifying context, not an invented probability.",
  "graha-rasi-drishti": "Translate directed Vedic planet/sign influences into a specific interaction between human functions and life domains, separately from Western aspects.",
  "dignities-receptions": "Explain whether a function has resources to deliver its promise or must rely on other functions; reconcile dignity, reception, condition and modifiers.",
  "divisional-charts": "Connect D2 to resources, D3 to initiative/siblings, D9 to maturity/partnership/dharma and D10 to vocation, qualifying the main chart rather than replacing it.",
  "arabic-manazil": "Give the actual Arabic station's distinctive traditional motif a recognizable expression in the relevant life domain.",
  "chinese-xiu-mansions": "Give the actual Chinese lodge's distinctive symbolic motif a recognizable expression, independently of the other mansion systems.",
  "hellenistic-lots": "Explain each supplied Lot's distinct life theme using its actual placement and modifiers, not generic fortune or destiny.",
  "fixed-stars": "Express each eligible natal anchor or active contact in its appropriate life domain under the supplied evidence policy; don't repeat a star glossary or invent activation.",
  "current-transits": "Describe time-limited changes to the natal pattern only where the selected scope includes calculated transits.",
};

export interface GenesisLayerInput { id: string; label: string; status: string; evidenceIds: readonly string[] }
export interface GenesisLayerTraceRow { layerId: string; evidenceId: string; quote: string; contribution: string }
export interface GenesisLayerTraceAudit { expected: number; traced: number; missing: string[]; rows: GenesisLayerTraceRow[]; verification: "model-attributed-verbatim-prose"; registered?: number; assessed?: number; nonApplicable?: number; applicability?: GenesisLayerAssessment[]; semanticReview?: GenesisSemanticReview }
export interface GenesisLayerAssessment {
  id: string;
  status: string;
  applicable: boolean;
  reason: string;
  evidenceIds: readonly string[];
  role: string;
}
export function genesisLayerRole(id: string): string {
  return GENESIS_LAYER_ROLES[id] ?? GENESIS_LAYER_ROLES[id.replace(/^transit:/, "")] ?? "Use this method's supplied traditional interpretation, calculation and limitations to identify its distinct human contribution; do not invent a meaning from its label.";
}
function hasApplicableEvidence(l: GenesisLayerInput): boolean {
  return ["interpreted", "calculated", "computed-with-result"].includes(l.status) && l.evidenceIds.length > 0;
}
/** Preserve independent method evidence when two registries describe the same layer. */
export function mergeGenesisLayers(layers: readonly GenesisLayerInput[]): GenesisLayerInput[] {
  const merged = new Map<string, GenesisLayerInput>();
  for (const layer of layers) {
    const existing = merged.get(layer.id);
    if (!existing) { merged.set(layer.id, layer); continue; }
    const eligible = [existing, layer].filter(hasApplicableEvidence);
    const chosen = eligible[0] ?? layer;
    merged.set(layer.id, { ...chosen, evidenceIds: Array.from(new Set((eligible.length ? eligible : [chosen]).flatMap(l => [...l.evidenceIds]))) });
  }
  return Array.from(merged.values());
}
export function assessGenesisLayers(layers: readonly GenesisLayerInput[]): GenesisLayerAssessment[] {
  return mergeGenesisLayers(layers).map(l => ({
    id: l.id, status: l.status, applicable: hasApplicableEvidence(l),
    reason: hasApplicableEvidence(l) ? "Chart-specific eligible evidence supplied." : "No eligible personal evidence: " + l.status,
    evidenceIds: l.evidenceIds, role: genesisLayerRole(l.id),
  }));
}
export function genesisApplicableLayers(layers: readonly GenesisLayerInput[]) {
  return mergeGenesisLayers(layers).filter(hasApplicableEvidence);
}
/** The audit is evidence-linked attribution, not independent semantic verification. */
export function buildGenesisCoverageRepair(layers: readonly GenesisLayerInput[], audit: GenesisLayerTraceAudit): string {
  const missing = new Set(audit.missing);
  return [
    "GENESIS COVERAGE REPAIR: preserve all existing supported human meanings, dates, chapter structure and valid trace rows. Correct only missing contributions. If a contribution is already expressed, trace its actual meaningful clause; otherwise integrate the distinct traditional meaning in the most relevant existing chapter. Do not invent evidence or merely attach an ID to unrelated prose.",
    ...genesisApplicableLayers(layers).filter(l => missing.has(l.id)).map(l => l.id + " | " + genesisLayerRole(l.id) + " | eligible evidence: " + l.evidenceIds.join(", ")),
    "Return the complete corrected reading in the original format with all valid and new trace rows. Do not expose the repair instructions or evidence identifiers to the reader."
  ].join("\n");
}
/** Scope-neutral instructions used by every reader-facing route without changing its output schema. */
export const GENESIS_SHARED_COMPOSITION = [
  "GENESIS UNIVERSAL SYNTHESIS — DISTINCT CONTRIBUTIONS, ONE HUMAN READING",
  "CANON-FIRST EXHAUSTIVE RETRIEVAL: Treat the local chart-matched Canon and calculated findings as the controlling interpretive source, not generic model knowledge. Scan the complete Canon technique index and every matched rule, including reference meanings attached to actual placements. Organize all distinct findings by subject, life domain, condition, timing, support and friction. No top-N selection, sampling, or skipping a valid match for speed. Use all distinct relevant meanings in a complete natal reading; for a focused question retain the entire analysis but express only relevant testimony. Where two rules describe the same underlying event or placement, synthesize once without losing either rule's unique qualification. Gemini composes the prepared findings rather than re-calculating the chart. Never invent missing doctrine or claim unavailable methods were applied.",
  "The creator's master-weaver voice and the selected route's lens are mandatory. First evaluate every supplied registered method, including available chart-matched traditional reference meanings. For each, determine the actual subject, distinctive traditional meaning, affected life domain, support or friction, relationship with other methods, and timing if supplied. Record a private no-result, unavailable or out-of-scope decision instead of inventing an indication.",
  "Next group by life domain and actual interacting placements, not by tradition. Decide whether each witness reinforces, contradicts, qualifies, compensates, changes the manner of expression, connects domains, or supplies timing. Distinguish independent testimony from different descriptions of the same calculation. Preserve both favorable and difficult implications. Do not merely name methods, enumerate ingredients, or repeat the strongest configuration.",
  "Then compose from these relationships: actual chart evidence determines what is being expressed, traditional meaning explains why, other methods modify how strongly and in what circumstances, and timing explains when. Preserve concrete material circumstances, abilities, obstacles and opportunities alongside behavior. The chosen lens changes the presentation and relative weight of conclusions, never which relevant traditions are allowed to contribute.",
  "For natal full-life readings, integrate all material eligible contributions across the chapters. For focused questions, placement summaries, energy, follow-ups and Horary, review every method but express those materially relevant to the actual scope; do not force unrelated natal findings into an event judgment. For Horary preserve the actual question, significators, traditional judgment, timing limits and uncertainty; supporting natal context cannot override the event chart. Keep the existing response schema and evidence fields unchanged.",
  "Where a short format cannot fit distinct material contributions, combine related testimony in coherent causal prose; never replace a meaningful contribution with a generic adjective. Deliver the finished product, not a method inventory. Interpret symbolic possibilities rather than asserting facts, hidden motives, guaranteed events or divine knowledge."
].join("\n");

/** Compact chart-specific index: every method is represented; full findings remain in the existing evidence dossier. */
export function buildGenesisContributionIndex(methods: readonly {
  methodId: string; status: string; evidenceIds: readonly string[];
  findingJudgments: readonly { id: string; subject: string; domain: string; valence: string }[];
}[]): string {
  const domains = new Map<string, Set<string>>();
  const rows = methods.map(m => {
    const eligible = hasApplicableEvidence({ id: m.methodId, label: m.methodId, status: m.status, evidenceIds: [...(m.evidenceIds ?? []), ...m.findingJudgments.map(f => f.id)] });
    const groups = new Map<string, Set<string>>();
    if (eligible) for (const finding of m.findingJudgments) {
      const key = finding.domain + " / " + finding.valence;
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(finding.id);
      if (!domains.has(finding.domain)) domains.set(finding.domain, new Set());
      domains.get(finding.domain)!.add(m.methodId);
    }
    return [m.methodId, m.status, eligible ? "evaluate evidence and scope" : "no eligible personal result", genesisLayerRole(m.methodId), Array.from(groups, ([domain, ids]) => [domain, Array.from(ids)])];
  });
  return [
    "GENESIS CHART-SPECIFIC CONTRIBUTION INDEX (private; lookup findings in the existing dossier)",
    JSON.stringify({ columns: ["method", "status", "applicability", "distinctRole", "findingIdsByDomainAndValence"], methods: rows, sharedDomains: Array.from(domains, ([domain, ids]) => [domain, Array.from(ids)]).filter(([, ids]) => ids.length > 1) }),
    "Shared domains are candidates for synthesis, not proof of agreement. Read the underlying judgments, mechanisms and supplied convergence/tension/timing records before drawing conclusions. In a focused request, use only findings available and relevant to the requested actor or question."
  ].join("\n");
}

export function buildGenesisLayerSynthesis(layers: readonly GenesisLayerInput[], format: "json" | "prose"): string {
  const applicable = genesisApplicableLayers(layers);
  return [
    "## GENESIS CROSS-LAYER COMPOSITION CONTRACT — EVERY APPLICABLE LAYER MUST BE EXPRESSED",
    "Before drafting, build a private contribution ledger for EACH listed layer and ALL material independent findings within it: actual chart evidence → unique traditional meaning → affected real-life domain → age-appropriate concrete expression → convergence or contradiction → Genesis question(s) answered → chapter. Do not merely mention the method in metadata. Every material independent contribution must appear as readable human meaning in the narrative. Related witnesses may share a paragraph, but explain what each adds; do not let repeated 8th-house or top-ranked configurations suppress other layers. A strength method modifies capacity, a timing method modifies when, a mansion/face modifies manner, a lordship or aspect connects life arenas, a Yoga or Lot adds distinct potential/circumstance. Combine them in a causal sentence or paragraph instead of listing terms. Give favorable and difficult testimonies comparable depth. Do not double-count the same underlying placement as independent proof. Apply the lens weighting to final conclusions, NEVER to whether an applicable layer gets heard.",
    "The locally prepared Canon work order and per-finding judgments already supply the chart-specific interpretation. Do not search the library again or replace a supplied judgment with a generic archetype. Use the indexed domains, subjects and rule references to combine every independently meaningful judgment, including lower-ranked and contradictory testimony. Expand the story as needed; never sacrifice an applicable contribution to a length target. Explain concrete traditional circumstances and capacities in addition to psychology. Trace real clauses that express each method's unique substance, not shared generic advice.",
    "Example of composition, not a claim about this chart: a nurturing function in the identity arena may make belonging central to self-image; its mansion may add a specific way of seeking security; its ruler and aspects may connect this to schooling or family; strength can qualify ease of expression; an active childhood period makes these experiences particularly relevant then. Explain all supported differences as one human experience, not five disconnected claims.",
    ...assessGenesisLayers(layers).map(l => `${l.id} | ${l.status} | ${l.reason} | ${l.role}${l.applicable ? ` | example eligible evidence ID: ${l.evidenceIds[0]} (${l.evidenceIds.length} available; see dossier)` : ""}`),
    "Do not fabricate meaning for unavailable, failed, reference-only or no-result calculations. Use chart-matched traditional reference knowledge where available, clearly as interpretation rather than independent proof. A no-result is a limitation, not a fabricated personal indication.",
    `REQUIRED TRACE (internal metadata, never printed in the human story): one row for each of these applicable layer IDs: ${applicable.map(l => l.id).join(", ")}. Each row must contain layerId, one exact supplied evidenceId belonging to that layer, quote (a verbatim meaningful clause of at least 35 characters from the finished reader-facing story), and contribution (what THIS layer adds to that quoted passage). A label, vague adjective or generic same-for-every-layer explanation is not sufficient. Multiple layers may share prose only if their distinct contributions are explained.`,
    format === "json" ? 'Return the rows as top-level "genesisLayerTrace": [{"layerId":"...","evidenceId":"...","quote":"...","contribution":"..."}] alongside the existing JSON fields.' : 'After the complete human narrative append exactly one final line beginning GENESIS_LAYER_TRACE_JSON: followed by a compact JSON array of those rows. No other text after that line. The server removes this metadata before display.',
  ].join("\n");
}

/** Verifies source membership and verbatim prose presence, not semantic correctness. */
export function auditGenesisLayerTrace(layers: readonly GenesisLayerInput[], raw: unknown, prose: string): GenesisLayerTraceAudit {
  const applicable = genesisApplicableLayers(layers);
  const byId = new Map(applicable.map(l => [l.id, l]));
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
  const text = normalize(prose);
  const rows = new Map<string, GenesisLayerTraceRow>();
  for (const value of Array.isArray(raw) ? raw : []) {
    if (!value || typeof value !== "object") continue;
    const { layerId, evidenceId, quote, contribution } = value as GenesisLayerTraceRow;
    if ([layerId, evidenceId, quote, contribution].some(v => typeof v !== "string")) continue;
    if (!byId.get(layerId)?.evidenceIds.includes(evidenceId) || normalize(quote).length < 35 || !text.includes(normalize(quote)) || contribution.trim().length < 20) continue;
    rows.set(layerId, { layerId, evidenceId, quote, contribution });
  }
  const applicability = assessGenesisLayers(layers);
  return { expected: applicable.length, traced: rows.size, missing: applicable.filter(l => !rows.has(l.id)).map(l => l.id), rows: Array.from(rows.values()), verification: "model-attributed-verbatim-prose", registered: applicability.length, assessed: applicability.length, nonApplicable: applicability.filter(l => !l.applicable).length, applicability };
}
export interface GenesisSemanticReview {
  status: "passed" | "incomplete" | "unavailable" | "not-run";
  expected: number;
  supported: number;
  missing: string[];
  rows: GenesisLayerTraceRow[];
  model?: string;
}
/** Validate a separate review's supported rows against the finished reading and source IDs. */
export function auditGenesisSemanticReview(layers: readonly GenesisLayerInput[], raw: unknown, prose: string, model?: string): GenesisSemanticReview {
  const values = Array.isArray(raw) ? raw : [];
  const byLayer = new Map<string, Record<string, unknown>[]>();
  for (const value of values) {
    if (!value || typeof value !== "object" || typeof value.layerId !== "string") continue;
    const list = byLayer.get(value.layerId) ?? [];
    list.push(value);
    byLayer.set(value.layerId, list);
  }
  // Duplicate or conflicting decisions are not sufficient proof of support.
  const candidates = Array.from(byLayer.values()).filter(rows => rows.length === 1 && rows[0].status === "supported").map(rows => rows[0]);
  const trace = auditGenesisLayerTrace(layers, candidates, prose);
  return { status: trace.missing.length ? "incomplete" : "passed", expected: trace.expected, supported: trace.traced, missing: trace.missing, rows: trace.rows, ...(model ? { model } : {}) };
}
export function splitGenesisProseTrace(raw: string): { prose: string; trace: unknown } {
  const marker = /^\s*GENESIS_LAYER_TRACE_JSON:\s*/m;
  const match = marker.exec(raw);
  if (!match || match.index === undefined) return { prose: raw, trace: [] };
  const prose = raw.slice(0, match.index).trim();
  try { return { prose, trace: JSON.parse(raw.slice(match.index + match[0].length).trim().replace(/\s*```\s*$/, "")) }; }
  catch { return { prose, trace: [] }; }
}
