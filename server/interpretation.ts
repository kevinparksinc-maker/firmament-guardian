import {
  narrateMasterSynthesis,
  scrubNonHoraryAstrologyJargon,
} from "./astrologyKnowledge/synthesis/narrative";
import type { Message } from "./_core/llm";
import {
  runInterpretation,
  interpretationText,
  parseLlmJsonObject,
  type GenerationProvenance,
} from "./astrologyKnowledge/synthesis/interpretationPipeline";
import type { SynthesisResult } from "./astrologyKnowledge/synthesis/types";
import { buildConfigurationIntelligence } from "./astrologyKnowledge/synthesis/configurationIntelligence";
import { withCurrentQuestion } from "./_core/conversation";
import type { ChartResult, ChartRow } from "./astronomy";
import { formatInZone } from "../shared/time";
import { buildAstrologyInterpreterSystem, FULL_SYNTHESIS_STYLE } from "./master-interpreter";
import {
  buildAstrologyEvidencePacket,
  formatCompactEvidencePacket,
  type AstrologyEvidencePacket,
} from "./astrologyKnowledge";
import { formatLongitude, overlay as canonicalOverlay } from "../shared/hybrid";
import { buildMasterPipeline, formatCompactMasterGateContext } from "./master-pipeline";


const COSMOLOGY = `Read the supplied chart JSON and traditional-method findings silently. Give direct, candid conclusions grounded in the evidence, giving equal weight to natural gifts and difficult patterns without inventing personal events, medical diagnoses, secrets, or another person's motives.`;

const CLARITY_FRAMEWORK = `Answer the question first by starting with the strongest pattern that fits the topic. Weave agreeing findings into one clear insight and show when competing pulls take over and what that tension costs in everyday life. Keep all astrology terminology out of the reader-facing text, including section titles.`;

function chartFacts(chart: ChartResult, mode: ReadingMode) {
  const natalOnlyInput = {
    location: chart.input.location,
    latitude: chart.input.latitude,
    longitude: chart.input.longitude,
    timezone: chart.input.timezone,
    date: chart.input.date,
    time: chart.input.time,
  };
  return {
    input: mode === "natal" ? natalOnlyInput : chart.input,
    utc: chart.utc,
    julianDay: chart.julianDay,
    ascendant: chart.ascendant,
    descendant: chart.descendant,
    midheaven: chart.midheaven,
    imumCoeli: chart.imumCoeli,
    northNode: { ...chart.northNode, retrograde: undefined },
    southNode: { ...chart.southNode, retrograde: undefined },
    houses: chart.houses,
    movingBodies: chart.movingBodies,
    frozenStars: chart.frozenStars,
    validation: chart.validation,
    worldview: chart.worldview,
    readingScope: chart.readingScope,
    agentViewAvailable: chart.agentViewAvailable,
    godPlacements: chart.godPlacements,
    frameRelationships: chart.movingBodies
      .filter(row => row.frameRelationship)
      .map(row => ({
        body: row.name,
        longitude: row.longitude,
        display: row.display,
        godHouse: row.godHouse,
        agentHouse: row.agentHouse,
        relationship: row.frameRelationship,
      })),
    ...(mode === "natal"
      ? {}
      : { transitDate: chart.transitDate, transits: chart.transits }),
    ...(mode === "natal"
      ? {}
      : {
          momentPrecision: chart.momentPrecision,
          transitHouseFrame: chart.transitHouseFrame,
        }),
  };
}

export type ReadingMode = "natal" | "transit" | "combined";
export const READING_MODES: ReadingMode[] = ["natal", "transit", "combined"];
const WORLDVIEW_GUIDANCE = `Worldview (God / Agent / God's View of the Agent) and reading scope (Natal / Transit / Natal + Transit) are independent axes; preserve all existing reading scopes. In God View, use the fixed Aries House 1 through Pisces House 12 frame and the supplied moment, never infer an Ascendant, Midheaven, horizon, or location-based house. In Agent View, use the supplied geocentric planetary longitudes with the observer-specific topocentric lunar correction only when explicitly supplied, and use the Equal House placements from the supplied Ascendant. In God's View of the Agent, explain how the calculated personal placements sit inside the calculated collective frame; use godHouse, agentHouse, frameRelationships, and Royal Star contact data only when supplied. The same canonical geocentric longitude must be treated as one astronomical fact in both frames. Use the supplied relationship type and translation as structured interpretive context; do not calculate agree/shift or a match score, and do not call differing frames contradictory merely because their houses differ. God View augments primary chart testimony; it never overrides rulers, aspects, or horary significators. If the Moon is flagged uncertain, explain the supplied date range rather than presenting one Moon degree as certain. For transit readings, respect transitHouseFrame: transit-location, natal-location, or god-fixed. If momentPrecision is date-only-reference, state that noon UTC is an intentional approximate reference and that the Moon is time-sensitive.`;

const MODE_GUIDANCE: Record<ReadingMode, string> = {
  natal:
    "Read the natal chart only. Focus on enduring temperament, life patterns, nodes, angles, and fixed stars. Do not interpret current transit rows as part of this reading. This is a comprehensive self-knowledge profile: explain what kind of person this may be, how they experience themselves from the inside, what they need, what they fear, how they protect themselves, what others may misunderstand about them, and how their patterns can mature.",
  transit:
    "Read the transit layer only. Use the natal chart only as the reference points being contacted. Focus on the selected transit moment, location, houses, transit planets, nodes, and supplied natal contacts. Give the traditional timing and predictive interpretation when supported by calculated methods; distinguish an interpreted indication from an independently verified future event.",
  combined:
    "Read natal and transit layers together, clearly separating enduring natal pattern from current transit weather. Explain how the present moment activates or develops the natal story without confusing temporary pressure with identity.",
};

async function ask(
  synthesis: SynthesisResult,
  route: string,
  messages: Message[],
  maxTokens = 4000,
  thinkingBudget = 0,
  timeoutMs = 60_000,
  responseFormat?: { type: "text" } | { type: "json_object" }
) {
  try {
    const response = await runInterpretation(route, synthesis, {
      provider: "gemini",
      timeoutMs,
      messages,
      maxTokens,
      ...(responseFormat ? { responseFormat } : {}),
      ...(thinkingBudget > 0
        ? { thinking: { type: "enabled", budget_tokens: thinkingBudget } }
        : {}),
    });
    return { text: interpretationText(response), provenance: response.provenance };
  } catch (error) {
    console.error("[Interpretation] LLM request failed:", error);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${route}_FAILED: ${message}`, { cause: error });
  }
}

function readerFacingIntelligence(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    const data = JSON.parse(cleaned) as Record<string, unknown>;
    const section = (title: string, key: string) => {
      const values = Array.isArray(data[key])
        ? (data[key].filter(item => typeof item === "string") as string[])
        : [];
      return values.length
        ? `### ${title}\n${values.map(value => `- ${value}`).join("\n")}`
        : "";
    };
    return [
      "## The shape of your chart",
      "This is a concise map of the strongest patterns the calculation supports. The longer reading below turns these signals into a personal story.",
      section("What stands out", "dominantPlanets"),
      section("Life areas being emphasized", "dominantHouses"),
      section("Signs and qualities in focus", "dominantSigns"),
      section("The repeating thread", "repeatedThemes"),
      section("Strongest evidence", "strongestEvidence"),
      section("The central tensions", "tensions"),
      section("Placements to keep in view", "priorityPlacements"),
      section("What may be active now", "currentTransitThemes"),
      section("Psychological possibilities to test", "psychologicalHypotheses"),
      section("Questions for honest recognition", "disconfirmingQuestions"),
    ]
      .filter(Boolean)
      .join("\n\n");
  } catch {
    return raw
      .replace(/[{}\[\]\"]/g, "")
      .replace(/,\s*/g, "\n")
      .trim();
  }
}

function buildChartMap(chart: ChartResult, mode: ReadingMode) {
  const body = chart.movingBodies;
  const placements = body
    .map(
      row => {
        const lunarOverlay = row.overlay ?? canonicalOverlay(row.longitude);
        return `- **${row.name}** — ${row.display}, displayed house ${row.house}, God House ${row.godHouse ?? "not supplied"}${row.agentHouse == null ? "" : `, Agent House ${row.agentHouse}`}; Nakshatra ${lunarOverlay.nakshatra} Pada ${lunarOverlay.pada} (ruler ${lunarOverlay.nakshatraRuler}); Arabic Manzil ${lunarOverlay.manzil}; Chinese Xiu ${lunarOverlay.chineseMansion} (determinative ${lunarOverlay.chineseDeterminativeStar}, ${lunarOverlay.chineseBoundaryModel})${row.retrograde ? ", retrograde" : ""}${row.uncertainty ? `; Moon uncertainty: ${row.uncertainty.label}` : ""}`;
      }
    )
    .join("\n");
  const includeTransit = mode !== "natal";
  const contacts = chart.transits
    .filter(row => row.natalContacts.length)
    .slice(0, 8)
    .map(
      row =>
        `- **${row.name}** in ${row.display}: ${row.natalContacts.map(contact => `${contact.aspect} ${contact.natalName} (orb ${contact.orb.toFixed(1)}°)`).join(", ")}`
    )
    .join("\n");
  const transitTimezone =
    chart.input.transitTimezone || chart.input.timezone || "UTC";
  const transitMoment = formatInZone(chart.transitDate, transitTimezone);
  return [
    "## Your chart map",
    "This is the factual foundation of your reading, calculated directly from the chart. The deeper personal chapters are generated separately so one unavailable AI request does not hide the chart itself.",
    `### Worldview and scope`,
    `- **Worldview:** ${chart.worldview}. **Reading scope:** ${chart.readingScope}.`,
    chart.agentViewAvailable
      ? `- **Agent layer:** available; placements include personal Equal House positions.`
      : `- **Agent layer:** unavailable because the chart has no exact birth time/location; do not infer an Ascendant or Midheaven.`,
    `- **God layer:** every supplied placement includes a fixed Aries-to-Pisces godHouse and calculated Royal Star contact distances.`,
    `### The angles`,
    chart.ascendant
      ? `- **Ascendant:** ${chart.ascendant.display}`
      : "- **Ascendant:** not calculated in God View.",
    chart.descendant
      ? `- **Descendant:** ${chart.descendant.display}`
      : "- **Descendant:** not calculated in God View.",
    chart.midheaven
      ? `- **Midheaven:** ${chart.midheaven.display}`
      : "- **Midheaven:** not calculated in God View.",
    chart.imumCoeli
      ? `- **Imum Coeli:** ${chart.imumCoeli.display}`
      : "- **Imum Coeli:** not calculated in God View.",
    `- **North Node:** ${chart.northNode.display}, house ${chart.northNode.house}`,
    `- **South Node:** ${chart.southNode.display}, house ${chart.southNode.house}`,
    `### Natal placements`,
    placements,
    mode === "natal"
      ? "### Reading layer\nThis map is prepared for a natal reading: the enduring foundation of the birth chart."
      : "### Reading layer\nThis map is prepared for the selected layer; the deeper chapters will keep natal patterns and present-moment activation distinct.",
    includeTransit
      ? `### Selected transit moment\n${transitMoment} at ${chart.input.transitLocation ?? chart.input.location} (${new Date(chart.transitDate).toISOString()}).`
      : "",
    includeTransit
      ? contacts
        ? `### Supplied natal contacts\n${contacts}`
        : "### Supplied natal contacts\nNo close contacts were found within the calculation's configured orb."
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const READING_CHAPTERS = [
  {
    id: "identity",
    title: "Who You Really Are",
    subtitle: "Your true nature, character, gifts, weaknesses, and concrete hobbies",
    focus:
      "your true nature, character, natural gifts vs. hidden potential vs. developed strengths, weaknesses, concrete hobbies and interests backed by chart factors, what drives you, and the parts you hide from the world",
  },
  {
    id: "money-wealth",
    title: "Money, Poverty & Wealth",
    subtitle: "Earning potential, financial hardship, debt, and conditions for lasting wealth",
    focus:
      "financial hardships, earning capacity, debt, possessions, dependence on others vs. financial independence, and the conditions for building lasting wealth",
  },
  {
    id: "relationships",
    title: "Love, Sex, Marriage & Heartbreak",
    subtitle: "Attraction, intimacy, commitment, repeating patterns, and your part in conflict",
    focus:
      "attraction, desire, intimacy, commitment, infidelity or divorce risks where testimony supports them, rejection, romantic fulfillment, repeating relationship patterns, and what you yourself bring into romantic conflict",
  },
  {
    id: "family-roots",
    title: "Family, Childhood & Your Roots",
    subtitle: "Your mother, father, upbringing, inherited burdens, and school years",
    focus:
      "mother, father, home atmosphere, upbringing, inherited burdens, family separation where indicated, school years, learning style, and earliest experiences",
  },
  {
    id: "work-purpose",
    title: "Career, Success, Power & Reputation",
    subtitle: "Employment, business ownership, leadership, setbacks, and authority",
    focus:
      "employment vs. business ownership, leadership, recognition, professional setbacks, ambition, authority, and the kind of success you are driven to pursue",
  },
  {
    id: "friends-rivals",
    title: "Friends, Enemies, Betrayal & Loyalty",
    subtitle: "True friends, hidden rivals, jealousy, competition, and trust",
    focus:
      "true friends, hidden rivals, manipulation, jealousy, competition, social rejection, protection, why friendships last or break, and who deserves a place in your life",
  },
  {
    id: "hardship-loss",
    title: "Hardship, Loss & Survival",
    subtitle: "Major setbacks, injustice, isolation, self-sabotage, and rebuilding",
    focus:
      "major setbacks, injustice, confinement, isolation, sacrifice, grief, self-caused trouble or missed opportunities, difficult transitions, and how you rebuild after life knocks you down",
  },
  {
    id: "children-legacy",
    title: "Children, Parenting & Legacy",
    subtitle: "Parenthood, family continuity, responsibility, and what you pass down",
    focus:
      "relationship with children, parental responsibilities, family continuity, what you pass down, and what you hope children will carry forward",
  },
  {
    id: "health-habits",
    title: "Health, Habits & Physical Struggles",
    subtitle: "Vitality, exhaustion, daily routine discipline, stress load, and body care",
    focus:
      "vitality, exhaustion, discipline, daily routines, stress on the body, physical strain, and caring for physical health without inventing medical diagnoses",
  },
  {
    id: "faith-purpose",
    title: "Faith, Spirituality & Life Purpose",
    subtitle: "Your relationship with God or beliefs, moral convictions, and direction",
    focus:
      "relationship with God or spiritual convictions, meaning, moral backbone, inner change, and what gives life direction",
  },
  {
    id: "turning-points",
    title: "Turning Points & New Beginnings",
    subtitle: "Growth, endings, relocation, changing circumstances, and new chapters",
    focus:
      "growth, endings, relocation, changing circumstances, new opportunities, and larger life chapters anchored strictly in calculated Dasha, Profection, Firdaria, and Transit cycles",
  },
  {
    id: "blessings-lessons",
    title: "Your Greatest Blessings & Hardest Lessons",
    subtitle: "Where life opens naturally, where obstacles repeat, and where to go next",
    focus:
      "a direct synthesis of where life comes naturally, where the heaviest recurring obstacles sit, your clearest talents, honest shortcomings, and where to invest energy next",
  },
] as const;
export type ReadingChapterId = (typeof READING_CHAPTERS)[number]["id"];

const NODE_NAME = /node/i;

function rowLine(row: ChartRow, label = row.name) {
  const lunarOverlay = Number.isFinite(row.longitude)
    ? row.overlay ?? canonicalOverlay(row.longitude)
    : null;
  const parts = [
    `${label} — ${row.display}`,
    `displayed house ${row.house}`,
    lunarOverlay
      ? `Nakshatra ${lunarOverlay.nakshatra} Pada ${lunarOverlay.pada} (ruler ${lunarOverlay.nakshatraRuler})`
      : "Lunar overlays unavailable because canonical longitude was not supplied",
    ...(lunarOverlay ? [
      `Arabic Manzil ${lunarOverlay.manzil}`,
      `Chinese Xiu ${lunarOverlay.chineseMansion} (determinative ${lunarOverlay.chineseDeterminativeStar}; ${lunarOverlay.chineseBoundaryModel})`,
    ] : []),
  ];
  if (row.godHouse != null) parts.push(`God House ${row.godHouse}`);
  if (row.agentHouse != null) parts.push(`Agent House ${row.agentHouse}`);
  if (row.retrograde && !NODE_NAME.test(row.name)) parts.push("retrograde");
  if (row.uncertainty) parts.push(`Moon uncertainty: ${row.uncertainty.label}`);
  const activeRoyalStars = Array.isArray(row.royalStarContacts)
    ? row.royalStarContacts.filter(
        (c): c is { name: string; longitude: number; distance: number; contact: boolean; weight: number } =>
          Boolean(c) && typeof c === "object" && c.contact === true && typeof c.name === "string"
      )
    : [];
  if (activeRoyalStars.length) {
    parts.push(
      `Royal Star contacts: ${activeRoyalStars
        .map(c => `${c.name} (${formatLongitude(c.longitude)}, conjunction orb ${c.distance.toFixed(2)}°)`)
        .join(", ")}`
    );
  }
  return `- ${parts.join("; ")}`;
}

function buildEvidenceSheet(chart: ChartResult, mode: ReadingMode) {
  const input = chart.input;
  const lines: string[] = [
    "CHART EVIDENCE SHEET (the only source of chart facts)",
    `Birth: ${input.location}, ${input.date} ${input.time ?? ""} (${input.timezone})`,
    `Frame: worldview ${chart.worldview}; scope ${chart.readingScope}; ${chart.agentViewAvailable ? "personal (Agent) houses available" : "no Ascendant or Midheaven, because birth time/location is not exact"}`,
    "",
    "Angles:",
    chart.ascendant ? rowLine(chart.ascendant) : "- Ascendant: not calculated",
    chart.descendant
      ? rowLine(chart.descendant)
      : "- Descendant: not calculated",
    ...(chart.midheaven ? [rowLine(chart.midheaven)] : []),
    ...(chart.imumCoeli ? [rowLine(chart.imumCoeli)] : []),
    "",
    "Lunar nodes (mean nodes are always retrograde, so that carries no meaning):",
    rowLine(chart.northNode),
    rowLine(chart.southNode),
    "",
    "Planets:",
    ...chart.movingBodies.map(row => rowLine(row)),
    "",
    `Fixed stars (backdrop positions): ${chart.frozenStars.map(star => `${star.name} ${star.display}`).join("; ")}`,
    "",
    "Natal-to-natal aspects, dignities, rulerships, mansions, Lots, and Genesis patterns are supplied in the attached Evidence Packet and Complete Calculated Dossier below. Use ONLY those calculated natal aspects and witnesses; never invent an aspect not explicitly present in the packet or dossier.",
  ];
  if (mode !== "natal") {
    const zone = input.transitTimezone || input.timezone || "UTC";
    const contacts = chart.transits
      .filter(row => row.natalContacts.length)
      .map(
        row =>
          `- Transit ${row.name}: ${row.natalContacts.map(c => `${c.aspect} natal ${c.natalName} (orb ${c.orb.toFixed(1)}°)`).join(", ")}`
      );
    lines.push(
      "",
      `Transit moment: ${formatInZone(chart.transitDate, zone)}`,
      "Transit planets:",
      ...chart.transits.map(row => rowLine(row, `Transit ${row.name}`)),
      "",
      "Transit contacts to natal points:",
      ...(contacts.length ? contacts : ["- none within the calculation's orb"])
    );
  }
  return lines.join("\n");
}

function knownPoints(chart: ChartResult) {
  const known = new Map<string, string>();
  const natal = [
    ...chart.movingBodies,
    chart.ascendant,
    chart.descendant,
    chart.midheaven,
    chart.imumCoeli,
    chart.northNode,
    chart.southNode,
    ...chart.frozenStars,
  ].filter((row): row is ChartRow => Boolean(row));
  for (const row of natal)
    known.set(
      row.name.toLowerCase(),
      `${row.name} — ${row.display} (house ${row.house})`
    );
  for (const row of chart.transits)
    known.set(
      `transit ${row.name.toLowerCase()}`,
      `Transit ${row.name} — ${row.display} (house ${row.house})`
    );
  return known;
}

// Maps a model-written evidence entry onto a real chart point, and rewrites it from the chart data so facts cannot drift.
function resolvePoint(entry: unknown, known: Map<string, string>) {
  if (typeof entry !== "string") return null;
  const text = entry.trim().toLowerCase();
  const named = known.get(text);
  if (named) return named;
  // Do not accept an invented aspect merely because it starts with "Moon".
  // Accept only a point name or the exact canonical fact printed on the sheet.
  return Array.from(known.values()).find(value => value.trim().toLowerCase() === text) ?? null;
}

export function evidenceAnchors(
  packet: AstrologyEvidencePacket,
  synthesis?: SynthesisResult
) {
  const anchors = new Map<string, string>();
  const items = [
    ...packet.genesisAstroEvidence,
    ...packet.patternEvidence,
    ...packet.behavioralEvidence,
    ...packet.lifeEventEvidence,
    ...packet.westernEvidence,
    ...packet.vedicEvidence,
    ...packet.arabicEvidence,
    ...packet.timingEvidence,
    ...packet.fixedStarEvidence,
    ...packet.lunarEvidence,
    ...packet.canonEvidence,
    ...packet.uncertainties,
  ];
  const subjectCounts = new Map<string, number>();
  for (const item of items) {
    const subject = item.subject.trim().toLowerCase();
    subjectCounts.set(subject, (subjectCounts.get(subject) ?? 0) + 1);
  }
  for (const item of items) {
    const subject = item.subject.trim().toLowerCase();
    // A subject can name multiple independent testimonies: never silently pick one.
    if (subjectCounts.get(subject) === 1) anchors.set(subject, item.statement);
    anchors.set(item.id.trim().toLowerCase(), item.statement);
    anchors.set(item.statement.trim().toLowerCase(), item.statement);
  }
  // Include exactly the finding and Canon IDs that runInterpretation sends.
  // Repeated subject names remain ambiguous; exact IDs are always usable.
  const add = (id: string, statement: string) => {
    if (id.trim() && statement.trim()) anchors.set(id.trim().toLowerCase(), statement);
  };
  for (const method of synthesis?.methodOutcomes ?? []) {
    for (const finding of method.findingJudgments) {
      add(finding.id, finding.judgment);
      for (const id of finding.evidenceIds) {
        const calculated = method.calculatedFindings.find(item => item.evidenceId === id);
        add(id, calculated ? `${calculated.label}: ${calculated.calculatedValue}` : finding.judgment);
      }
    }
    for (const finding of method.calculatedFindings) {
      add(finding.evidenceId, `${finding.label}: ${finding.calculatedValue}`);
    }
  }
  for (const rule of synthesis?.canonApplications ?? []) {
    add(rule.canonEvidenceId, rule.statement);
  }
  return anchors;
}

function resolveSemanticEvidence(entry: string, semantic: Map<string, string>) {
  const text = entry.trim().toLowerCase();
  const exact = semantic.get(text);
  if (exact) return exact;
  const tokens = text
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(token => token && token !== "in" && token !== "the");
  if (!tokens.length) return null;
  for (const [key, value] of Array.from(semantic.entries())) {
    const keyTokens = key
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter(token => token && token !== "in" && token !== "the");
    if (
      keyTokens.length === tokens.length &&
      keyTokens.every(token => tokens.includes(token))
    )
      return value;
  }
  return null;
}

type ReadingPlan = {
  threads: Array<{
    title: string;
    insight: string;
    evidence: string[];
    chapters: string[];
  }>;
  tensions: Array<{ between: string; insight: string; evidence: string[] }>;
  chapters: Record<string, { angle: string; evidence: string[] }>;
};

export function validatePlan(
  raw: string,
  known: Map<string, string>,
  semantic: Map<string, string>
): ReadingPlan | null {
  let data: any;
  try {
    data = parseLlmJsonObject(raw, "READING_PLAN_INVALID");
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const chapterIds = new Set<string>(
    READING_CHAPTERS.map(chapter => chapter.id)
  );
  const clean = (list: unknown) => {
    const out = new Set<string>();
    for (const entry of Array.isArray(list) ? list : []) {
      const semanticHit =
        typeof entry === "string" ? resolveSemanticEvidence(entry, semantic) : null;
      const hit = semanticHit ?? resolvePoint(entry, known);
      if (hit) out.add(hit);
      // Unknown evidence is not a chart fact: never carry it into the validated plan.
    }
    return Array.from(out);
  };
  const text = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";
  const chapterAliases: Record<string, string> = {
    "mind-heart": "family-roots",
    destiny: "turning-points",
    mirror: "blessings-lessons",
  };
  const resolveChapterId = (rawId: unknown): string | null => {
    if (typeof rawId !== "string") return null;
    if (chapterIds.has(rawId)) return rawId;
    const mapped = chapterAliases[rawId];
    return mapped && chapterIds.has(mapped) ? mapped : null;
  };
  const threads = (Array.isArray(data.threads) ? data.threads : [])
    .map((thread: any) => ({
      title: text(thread?.title),
      insight: text(thread?.insight),
      evidence: clean(thread?.evidence),
      chapters: (Array.isArray(thread?.chapters) ? thread.chapters : [])
        .map(resolveChapterId)
        .filter((id: string | null): id is string => Boolean(id)),
    }))
    .filter(
      (thread: { title: string; insight: string; evidence: string[]; chapters: string[] }) =>
        thread.title && thread.insight && thread.evidence.length && thread.chapters.length
    );
  const tensions = (Array.isArray(data.tensions) ? data.tensions : [])
    .map((tension: any) => ({
      between: text(tension?.between),
      insight: text(tension?.insight),
      evidence: clean(tension?.evidence),
    }))
    .filter(
      (tension: { between: string; insight: string; evidence: string[] }) =>
        tension.between && tension.insight && tension.evidence.length
    );
  const chapters: ReadingPlan["chapters"] = {};
  const rawChapters = data.chapters ?? {};
  for (const [rawId, item] of Object.entries(rawChapters)) {
    const id = resolveChapterId(rawId);
    if (!id || chapters[id]) continue;
    const evidence = clean((item as any)?.evidence);
    if (item && text((item as any).angle) && evidence.length) {
      chapters[id] = { angle: text((item as any).angle), evidence };
    }
  }
  if (threads.length < 2 || Object.keys(chapters).length < 4) return null;
  return { threads, tensions, chapters };
}

function diagnosePlanFailure(
  raw: string,
  known: Map<string, string>,
  semantic: Map<string, string>
): string {
  let data: any;
  try {
    data = parseLlmJsonObject(raw, "READING_PLAN_INVALID");
  } catch (err) {
    return `READING_PLAN_INVALID: Output was not valid JSON (${err instanceof Error ? err.message.slice(0, 120) : "parse error"}).`;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "READING_PLAN_INVALID: JSON root must be an object with threads, tensions, and chapters.";
  }
  const chapterIds = new Set<string>(READING_CHAPTERS.map(c => c.id));
  const chapterAliases: Record<string, string> = { "mind-heart": "family-roots", destiny: "turning-points", mirror: "blessings-lessons" };
  const resolveChapterIdLocal = (rawId: unknown): string | null => {
    if (typeof rawId !== "string") return null;
    if (chapterIds.has(rawId)) return rawId;
    const mapped = chapterAliases[rawId];
    return mapped && chapterIds.has(mapped) ? mapped : null;
  };
  const hasEvidence = (entry: unknown) =>
    (typeof entry === "string" && Boolean(resolveSemanticEvidence(entry, semantic))) ||
    Boolean(resolvePoint(entry, known));
  const rawThreads = Array.isArray(data.threads) ? data.threads : [];
  const rejected = new Set<string>();
  const collectRejected = (list: unknown) => {
    for (const item of Array.isArray(list) ? list : []) {
      if (typeof item === "string" && !hasEvidence(item) && rejected.size < 12) {
        rejected.add(item);
      }
    }
  };
  const threadDetails: string[] = [];
  let validThreads = 0;
  rawThreads.forEach((t: any, idx: number) => {
    collectRejected(t?.evidence);
    const ev = (Array.isArray(t?.evidence) ? t.evidence : []).filter(hasEvidence);
    const rawCh = Array.isArray(t?.chapters) ? t.chapters : [];
    const ch = rawCh.map(resolveChapterIdLocal).filter(Boolean);
    const titleOk = typeof t?.title === "string" && Boolean(t.title.trim());
    const insightOk = typeof t?.insight === "string" && Boolean(t.insight.trim());
    if (titleOk && insightOk && ev.length && ch.length) {
      validThreads++;
    } else {
      threadDetails.push(`t${idx}(keys=${Object.keys(t ?? {}).join(",")},ev=${ev.length}/${Array.isArray(t?.evidence) ? t.evidence.length : 0},ch=${ch.length}/${rawCh.length},rawCh=${JSON.stringify(rawCh.slice(0, 3))})`);
    }
  });
  let validChapters = 0;
  for (const [rawId, item] of Object.entries(data.chapters ?? {})) {
    const id = resolveChapterIdLocal(rawId);
    collectRejected((item as any)?.evidence);
    const ev = (Array.isArray((item as any)?.evidence) ? (item as any).evidence : []).filter(hasEvidence);
    if (id && typeof (item as any)?.angle === "string" && (item as any).angle.trim() && ev.length) {
      validChapters++;
    }
  }
  const parts = [`validThreads=${validThreads}/${rawThreads.length} (need >=2)`, `validChapters=${validChapters} (need >=4)`];
  if (threadDetails.length) parts.push(`badThreads=[${threadDetails.slice(0, 3).join("; ")}]`);
  if (rejected.size) parts.push(`rejectedEvidenceLabels=${JSON.stringify(Array.from(rejected))}`);
  return `READING_PLAN_INVALID: ${parts.join("; ")}`;
}

function chapterPlan(analysis: string, chapterId: string) {
  if (!analysis) return "";
  let plan: ReadingPlan;
  try {
    plan = JSON.parse(analysis) as ReadingPlan;
  } catch {
    return "";
  }
  const isSynthesis = chapterId === "blessings-lessons" || chapterId === "mirror";
  const threads = isSynthesis
    ? plan.threads
    : plan.threads.filter(thread => thread.chapters.includes(chapterId));
  const mine = plan.chapters[chapterId];
  const out = [
    "READING PLAN (decided after reading the whole chart; follow it)",
  ];
  if (threads.length)
    out.push(
      isSynthesis
        ? "All threads to weave together:"
        : "Threads this chapter carries:",
      ...threads.map(
        thread =>
          `- ${thread.title}: ${thread.insight} Evidence: ${thread.evidence.join("; ")}.`
      )
    );
  if (plan.tensions.length)
    out.push(
      "Tensions in the chart:",
      ...plan.tensions.map(
        tension =>
          `- ${tension.between}: ${tension.insight} Evidence: ${tension.evidence.join("; ")}.`
      )
    );
  if (mine && !isSynthesis)
    out.push(
      `Evidence that is the main subject of THIS chapter: ${mine.evidence.join("; ")}.`,
      `Angle for this chapter: ${mine.angle}`,
      "Other chapters own the remaining placements. Mention one of them here only briefly, to connect threads."
    );
  if (isSynthesis)
    out.push(
      "This synthesis chapter owns no single placement of its own. It names where life flows naturally, where the hardest lessons repeat, what the reader contributes to trouble, and honest practical direction."
    );
  return out.join("\n");
}

export const ANALYSIS_SYSTEM = `You are the silent first reader of a calculated astrology chart. No one will see your output. It is a reading plan that chapter writers will follow, so make it exact and useful.

Read the whole evidence sheet, Evidence Packet, and Complete Calculated Dossier before deciding anything. Genesis is a mandatory core evidence layer, not an optional tradition: the Genesis Astro Engine, Genesis Pattern Engine, and Genesis Yoga Detector must be evaluated on every applicable astrology reading before you prioritize the narrative. Never omit, bypass, or downgrade Genesis because the question appears focused on another tradition. The Question Planner controls emphasis only after Genesis has been evaluated; it may classify a Genesis finding as primary, supporting, contextual, or non-decisive, but it may not declare the Genesis layer irrelevant. Find the 4 to 6 main threads of this chart where MATERIALLY DISTINCT witnesses converge or collide: exact calculated natal-to-natal aspects, house/rulership entwinement, essential dignities, angular emphasis, the nodal axis, close star contacts, Nakshatra/Manzil layers, Genesis patterns and activations, yogas, and in transit modes the strongest contacts. Find 2 to 4 real tensions: places where two calculated parts of the chart pull against each other in lived behavior. Then assign evidence to the 12 reading chapters so the chapters do not overlap: each placement is the main subject of at most one chapter. The blessings-lessons synthesis chapter owns no isolated evidence of its own.

Rules: use ONLY what the calculated Evidence Sheet, Evidence Packet, and Complete Calculated Dossier explicitly state. Never invent an aspect, house, sign, star contact, or medical diagnosis. Every chapter "angle" must articulate a sharp, chart-specific human tension born from colliding witnesses—never a generic single-sign trait summary. Evidence entries may reference exact chart points from the sheet, such as "Sun", "Moon", "Ascendant", "North Node", "Regulus", or "Transit Saturn", or any calculated evidence label explicitly stated in the Astrology Evidence Packet or VALID EVIDENCE LABELS, such as a natal aspect, dignity, Genesis pattern, activation, archetype, yoga, or cross-system convergence. Preserve the selected evidence label; do not discard it merely because it is not a single point name. Write insights as plain, direct hypotheses about ordinary human life—never psychiatric jargon.

Return ONLY valid JSON, no markdown fence, in this shape:
{"threads":[{"title":"","insight":"","evidence":["Sun"],"chapters":["identity"]}],"tensions":[{"between":"","insight":"","evidence":["Moon"]}],"chapters":{"identity":{"angle":"what this chapter should uniquely say","evidence":["Sun"]},"money-wealth":{"angle":"","evidence":[]},"relationships":{"angle":"","evidence":[]},"family-roots":{"angle":"","evidence":[]},"work-purpose":{"angle":"","evidence":[]}}}`;

export function getInterpretationPromptAuditSpecs() {
  return {
    analysisSystem: ANALYSIS_SYSTEM,
    cosmology: COSMOLOGY,
    clarityFramework: CLARITY_FRAMEWORK,
    worldviewGuidance: WORLDVIEW_GUIDANCE,
    modeGuidance: MODE_GUIDANCE,
  };
}

function buildCorePortraitSummary(chart: ChartResult, _synthesis?: SynthesisResult): string {
  const asc = chart.ascendant ? chart.ascendant.display : "not calculated";
  const bodyLines = chart.movingBodies
    .filter(row => !/node/i.test(row.name))
    .map(row => `- ${row.name}: ${row.display}, House ${row.house}${row.retrograde ? " [R]" : ""}`);
  let ci: ReturnType<typeof buildConfigurationIntelligence> | undefined;
  try {
    ci = buildConfigurationIntelligence(chart);
  } catch {
    ci = undefined;
  }
  const ranked = (ci?.rankedConfigurations ?? []).slice(0, 5);
  const topLines = ranked.map(
    (c, idx) =>
      `${idx + 1}. [score ${c.score}] ${c.title}: ${c.summary}${c.limitationsAndMitigations?.length ? ` | Balance: ${c.limitationsAndMitigations.slice(0, 1).join("; ")}` : ""}`
  );
  const tensions = (ci?.contradictionsAndMitigations ?? []).slice(0, 3);
  const tensionLines = tensions.map(
    t => `- ${t.title}: ${t.strongPole} vs. ${t.limitingPole}`
  );
  return [
    "CORE HUMAN PORTRAIT SNAPSHOT (READ FIRST — THIS IS THE ACTUAL PERSON IN THIS CHART)",
    `- Ascendant: ${asc}`,
    `- North Node: ${chart.northNode.display}, House ${chart.northNode.house}`,
    `- South Node: ${chart.southNode.display}, House ${chart.southNode.house}`,
    ...bodyLines,
    ...(topLines.length
      ? [
          "",
          "TOP-RANKED SIGNATURES IN THIS SPECIFIC CHART (let #1–#4 lead the portrait; never replace them with a generic 'quiet observer' or 'quiet architect' template):",
          ...topLines,
        ]
      : []),
    ...(tensionLines.length
      ? [
          "",
          "PRIMARY INNER TENSIONS:",
          ...tensionLines,
        ]
      : []),
  ].join("\n");
}

async function analyzeChart(
  chart: ChartResult,
  synthesis: SynthesisResult,
  mode: ReadingMode,
  evidencePacket: AstrologyEvidencePacket,
  synthesisContext = ""
) {
  const known = knownPoints(chart);
  const semantic = evidenceAnchors(evidencePacket, synthesis);
  const conciseAnchors = [
    ...Array.from(known.keys()),
    ...evidencePacket.genesisAstroEvidence.map(i => i.id),
    ...evidencePacket.patternEvidence.map(i => i.id),
    ...evidencePacket.behavioralEvidence.map(i => i.id),
    ...evidencePacket.lifeEventEvidence.map(i => i.id),
    ...evidencePacket.westernEvidence.map(i => i.id),
    ...evidencePacket.vedicEvidence.map(i => i.id),
    ...evidencePacket.arabicEvidence.map(i => i.id),
    ...evidencePacket.timingEvidence.map(i => i.id),
    ...evidencePacket.fixedStarEvidence.map(i => i.id),
    ...evidencePacket.lunarEvidence.map(i => i.id),
    ...evidencePacket.canonEvidence.map(i => i.id),
    ...(synthesis?.methodOutcomes.flatMap(m => [
      ...m.findingJudgments.flatMap(f => [f.id, ...f.evidenceIds]),
      ...m.calculatedFindings.map(c => c.evidenceId),
    ]) ?? []),
    ...(synthesis?.canonApplications.map(r => r.canonEvidenceId) ?? []),
  ];
  const validLabels = Array.from(
    new Set(conciseAnchors.map(label => label.trim()).filter(label => label && label.length <= 120))
  );
  const corePortrait = buildCorePortraitSummary(chart, synthesis);
  const messages: Message[] = [
    {
      role: "system",
      content: buildAstrologyInterpreterSystem(ANALYSIS_SYSTEM),
    },
    {
      role: "user",
      content: `${MODE_GUIDANCE[mode]}\n\n${corePortrait}\n\nChapters:\n${READING_CHAPTERS.map(chapter => `${chapter.id}: ${chapter.title}. ${chapter.focus}`).join("\n")}\n\n${buildEvidenceSheet(chart, mode)}\n\n${formatCompactEvidencePacket(evidencePacket)}\n\n${synthesisContext}\n\nVALID EVIDENCE LABELS (copy exact IDs; do not invent or shorten them):\n${JSON.stringify(validLabels)}\n\nWrite the reading plan JSON now.`,
    },
  ];
  let firstError = "";
  let firstResponse = "";
  const planningAttempts: NonNullable<Awaited<ReturnType<typeof ask>>["provenance"]>[] = [];
  try {
    const initial = await ask(synthesis, "READING_PLAN", messages, 6500, 0, 120_000, { type: "json_object" });
    firstResponse = initial.text;
    if (initial.provenance) planningAttempts.push(initial.provenance);
    const plan = validatePlan(firstResponse, known, semantic);
    if (plan) return { analysis: JSON.stringify(plan), planningAttempts };
    firstError = diagnosePlanFailure(firstResponse, known, semantic);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    // Provider routing already exhausted configured fallbacks. A second identical
    // request cannot repair a network/auth/capacity failure or missing output.
    throw new Error(
      reason.startsWith("READING_PLAN") ? reason : `READING_PLAN_FAILED: ${reason}`,
      { cause: error }
    );
  }
  console.warn("[READING_PLAN] First attempt failed; requesting a single evidence-grounded repair:", firstError);
  try {
    const repairMessages: Message[] = [
      ...messages,
      { role: "assistant", content: firstResponse || "(no valid plan returned)" },
      {
        role: "user",
        content: `Repair the reading plan using ONLY evidence labels copied verbatim from VALID EVIDENCE LABELS above (or exact point names like "Sun", "Moon", "Ascendant"). Return valid JSON only with at least 2 evidence-backed threads and at least 4 chapters using these IDs: ${READING_CHAPTERS.map(c => c.id).join(", ")}. Each chapter needs non-empty "angle" and non-empty "evidence". Validation failure: ${firstError.slice(0, 450)}`,
      },
    ];
    const repaired = await ask(synthesis, "READING_PLAN_REPAIR", repairMessages, 6500, 0, 120_000, { type: "json_object" });
    if (repaired.provenance) planningAttempts.push(repaired.provenance);
    const plan = validatePlan(repaired.text, known, semantic);
    if (plan) return { analysis: JSON.stringify(plan), planningAttempts };
    throw new Error(diagnosePlanFailure(repaired.text, known, semantic));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error("[READING_PLAN_FAILED]", {
      firstError,
      repairError: reason,
      mode,
      knownEvidence: known.size,
      semanticEvidence: semantic.size,
    });
    throw new Error(`READING_PLAN_FAILED: ${reason.slice(0, 320)}`, { cause: error });
  }
}

function chapterSystem(
  mode: ReadingMode,
  chapter: { title: string; subtitle: string; focus: string }
) {
  return buildAstrologyInterpreterSystem(
    FULL_SYNTHESIS_STYLE,
    [
      `You write one section/chapter of an intimate, candid second-person life portrait. Focus: ${chapter.title} — ${chapter.focus}.`,
      `SILENT FACTS & FULL-CHART DISCIPLINE
- Read the supplied evidence sheet, Genesis activations/patterns/yogas, and reading plan silently. Never recalculate, fill in missing data, or invent a placement, aspect, biography, medical diagnosis, secret, or another person's motives. If a factor is marked not calculated, continue with the available evidence.
- Stay consistent with every fact in earlier chapters. Unify all layers (rulerships, aspects, dignities, mansions, Lots, timing cycles, and frame differences) silently into ordinary human behavior—never print astrological jargon or mechanical frame strings.
- ${MODE_GUIDANCE[mode]}`,
      `METHOD & PROSE FORMATTING
- Follow the reading plan: weave the threads and evidence assigned to this chapter into one lived portrait. Never repeat what earlier chapters already said.
- Start with the #1 strongest lived pattern in this specific chart that answers this chapter's focus — never open with a generic "quiet observer", "quiet architect", or stoic-planner template unless the actual top-ranked configurations genuinely point there. Go deep with concrete everyday detail — show real scenes of what you actually do when that pattern shows up at work, with money, with family, in love, on stage or in public, or when you are alone, what you are trying to protect or get, and how it lands on other people.
- Write in clear, grounded, everyday spoken English that anyone from any walk of life understands on the first read — NO big academic words, NO therapy jargon, NO corporate/diplomatic buzzwords ("architect", "blueprint", "sovereignty", "stewardship", "machinery"), NO Sanskrit terms, and NO stiff essay talk. Give MORE real-life detail using simple, honest words.
- Give natural gifts (what comes easily, what you enjoy for its own sake, what others rely on you for) the same weight as difficult patterns (what you struggle to ask for, where loyalty feels uncertain, what you carry alone because you expect others to drop it).
- Use short, bold, vivid section titles specific to this reader and topic—NEVER use stock AI titles like "The Quiet Architect", "The Unseen Architect", "The Blueprint of...", or "The Silent Guardian". Skip boilerplate headers, stock transitions, generic encouragement, and recap endings.
- Write in flowing paragraphs with varied length, rhythm, and openings. Use no bullet-point lists of traits. Keep ALL astrology terminology out of the reader-facing text, including the titles (never name planets, zodiac signs, houses, degrees, aspects, lunar mansions or stations, bounds, faces, or Lots). End with a sentence that belongs strictly to this reader and this chart.`,
    ].join("\n\n")
  );
}

export async function generateInterpretation(
  chart: ChartResult,
  mode: ReadingMode = "combined",
  question = "What should I understand from this chart?",
  synthesisContext = ""
) {
  const master = await buildMasterPipeline(chart, mode, question);
  const masterContext = formatCompactMasterGateContext(master);
  const evidencePacket = buildAstrologyEvidencePacket(chart, question, mode);
  const intelligence = `${masterContext}\n\n${buildChartMap(chart, mode)}\n\n${formatCompactEvidencePacket(evidencePacket)}\n\n${synthesisContext}`;
  const { analysis, planningAttempts } = await analyzeChart(chart, master.synthesis, mode, evidencePacket, synthesisContext);
  const narrated = await narrateMasterSynthesis(master.synthesis, question, formatCompactEvidencePacket(evidencePacket));
  const reading = narrated.narrative.answer;
  return {
    masterSnapshot: master.snapshot,
    masterSynthesis: narrated,
    intelligence,
    evidencePacket,
    behavioralReport: evidencePacket.behavioralReport,
    analysis,
    planningAttempts,
    reading,
    generatedAt: new Date().toISOString(),
    chapters: READING_CHAPTERS.map(chapter => ({
      ...chapter,
      status: "pending" as const,
    })),
  };
}
export async function generateChapter(
  chart: ChartResult,
  mode: ReadingMode,
  intelligence: string,
  chapterId: ReadingChapterId | string,
  completedChapters: string[] = [],
  analysis = "",
  question = "",
  synthesisContext = "",
  onGeneration?: (provenance: GenerationProvenance) => void
) {
  const legacyAliases: Record<string, ReadingChapterId> = {
    "mind-heart": "family-roots",
    destiny: "turning-points",
    mirror: "blessings-lessons",
  };
  const resolvedId = (legacyAliases[chapterId] ?? chapterId) as ReadingChapterId;
  const chapter = READING_CHAPTERS.find(item => item.id === resolvedId);
  if (!chapter) throw new Error("That reading chapter is not available.");
  const master = await buildMasterPipeline(chart, mode, question || chapter.title);
  const evidencePacket = buildAstrologyEvidencePacket(
    chart,
    `${question ? `User question: ${question}\n\n` : ""}Chapter focus: ${chapter.title}. ${chapter.focus}`,
    mode
  );
  const facts = `${buildEvidenceSheet(chart, mode)}\n\n${formatCompactEvidencePacket(evidencePacket)}${synthesisContext ? `\n\n${synthesisContext}` : ""}`;
  const condensedChapters = completedChapters.map((c, idx) =>
    idx < completedChapters.length - 2 && c.length > 1600
      ? c.slice(0, 1500) + "…"
      : c
  );
  const isSynthesisChapter = resolvedId === "blessings-lessons";
  const context = condensedChapters.length
    ? `Already written chapters, below. Do not repeat any point, placement meaning, scene, or advice already made in them. Stay consistent with every fact they state, and put new weight on evidence they left untouched.${isSynthesisChapter ? " This is the final synthesis chapter: connect the whole chart into your greatest blessings, hardest recurring lessons, and where to go from here. Do not re-list raw evidence." : ""}\n\n${condensedChapters.join("\n\n---\n\n")}`
    : "This is the opening chapter; establish the real human portrait cleanly.";

  const corePortrait = buildCorePortraitSummary(chart, master.synthesis);
  try {
    const { text, provenance } = await ask(
      master.synthesis,
      "READING_CHAPTER",
      [
        { role: "system", content: chapterSystem(mode, chapter) },
        {
          role: "user",
          content: `${facts}\n\n${chapterPlan(analysis, resolvedId)}\n\n${context}\n\n${corePortrait}\n\nWrite the complete ${chapter.title} chapter now, anchored in the CORE HUMAN PORTRAIT SNAPSHOT and TOP-RANKED SIGNATURES above. Write in deep, honest, straight-talking everyday English (as if talking across a kitchen table — zero academic, corporate, clinical, Sanskrit, or astrology jargon; no stock titles like "Quiet Architect"; give rich, concrete everyday detail so anyone understands every word on the first read).`,
        },
      ],
      3800,
      0,
      90_000
    );
    const cleaned = scrubNonHoraryAstrologyJargon(text);
    if (cleaned && cleaned.trim().length > 200) {
      if (provenance) onGeneration?.(provenance);
      return cleaned;
    }
  } catch (err) {
    console.error(`[generateChapter] Synthesized chapter unavailable for ${resolvedId}:`, err);
    throw err;
  }

  throw new Error("READING_CHAPTER_INCOMPLETE: The provider returned fewer than 200 characters; retry this chapter.");
}
export async function followUp(
  chart: ChartResult,
  interpretation: { intelligence: string; reading: string },
  history: Array<{ role: "user" | "assistant"; content: string }>,
  question: string,
  mode: ReadingMode = "combined",
  onGeneration?: (provenance: GenerationProvenance) => void
) {
  const master = await buildMasterPipeline(chart, mode, question);
  const evidencePacket = buildAstrologyEvidencePacket(chart, question, mode);
  const trimmedIntelligence =
    interpretation.intelligence.length > 4000
      ? interpretation.intelligence.slice(0, 4000) + "…"
      : interpretation.intelligence;
  const trimmedReading =
    interpretation.reading.length > 6000
      ? interpretation.reading.slice(0, 6000) + "…"
      : interpretation.reading;
  const messages: Message[] = [
    {
      role: "system",
      content: buildAstrologyInterpreterSystem(
        `${COSMOLOGY}\n${WORLDVIEW_GUIDANCE}\n${MODE_GUIDANCE[mode]}\n${CLARITY_FRAMEWORK}\nAnswer follow-up questions in the same warm, honest, kitchen-table plainspoken second-person voice: read the full calculated chart silently, give rich real-life detail using simple everyday English that anyone can understand immediately (zero academic words, zero therapy jargon, zero Sanskrit terms), show what the reader actually does, what they are protecting or trying to get, and how it lands with other people, and keep ALL astrology terminology out of the reader-facing text and titles (never name planets, zodiac signs, houses, degrees, aspects, lunar mansions or stations, bounds, faces, or Lots). Give natural gifts the same weight as difficult patterns, use flowing paragraphs with no bullet-point lists of traits, and never invent biographical events, diagnoses, secrets, or another person's motives. If a needed calculation was not supplied, say: "That factor was not supplied by the calculation engine, so I cannot use it reliably."`
      ),
    },
    {
      role: "user",
      content: `Snapshot: ${master.synthesis.snapshotId}\n\nChart facts:\n${JSON.stringify(chartFacts(chart, mode))}\n\n${formatCompactEvidencePacket(evidencePacket)}\n\nChart Intelligence:\n${trimmedIntelligence}\n\nGenerated reading:\n${trimmedReading}`,
    },
    ...withCurrentQuestion(history, question, 12),
  ];
  const { text: raw, provenance } = await ask(master.synthesis, "READING_FOLLOW_UP", messages, 5000, 0, 90_000);
  const cleaned = scrubNonHoraryAstrologyJargon(raw);
  if (!cleaned) {
    throw new Error("The interpretation service returned no readable answer. Please retry.");
  }
  if (provenance) onGeneration?.(provenance);
  return cleaned;
}
