import { GENESIS_QUESTIONS } from "./genesisLifeStoryInquiry";
import type { retrieveChartCanonDossier } from "./astrologyKnowledge/canon/retriever";

export type GenesisStoryLens = "western" | "vedic";
export const GENESIS_STORY_VERSION = "genesis-72-v2";

/** Shared investigation, not a scripted reading or a second AI request. */
export function genesisStorySystem(lens: GenesisStoryLens): string {
  const emphasis = lens === "western"
    ? "STANDARD BEHAVIORAL / WESTERN STORY: lead with the inner human portrait, developmental roots, relationships, gifts, contradictions and lived meaning. All supplied traditions may corroborate or qualify it; do not impose the 70/30 Vedic conclusion weighting on this lens."
    : "KARMIC EVOLUTION / VEDIC STORY: retain the 70% Vedic / 30% Western conclusion weighting. Explain concrete traditional indications, opportunities, material circumstances and timing as well as inner experience. Do not translate every Vedic indication into a psychological lesson.";
  return `GENESIS — MANDATORY 72-QUESTION STORY INVESTIGATION (${GENESIS_STORY_VERSION})
${emphasis}
This is the controlling narrative-depth and lens instruction; preserve existing evidence, output-schema, safety and timing constraints. The AI remains the author. The 72 questions supplied in the user evidence brief are the primary internal inquiry framework, not a questionnaire to print, not optional reference material, and not 72 independent readings.
Before drafting, investigate every question against the supplied chart, including apparently contradictory testimony. Internally map each question to specific relevant evidence, a grounded interpretation or an explicit no-support decision. Connect related answers across sections into a coherent human portrait. Every applicable method must add its specific traditional human meaning to the finished prose; use the cross-layer composition contract, not only a technical evidence list. Consider all supplied applicable methods, not merely the highest-ranked house or configuration. A high-ranked configuration is an anchor, never a reason to suppress other independent gifts or domains. Revisit a shared placement where it genuinely connects childhood, adulthood, intimacy, work or purpose; do not repeat the same interpretation.
For each significant finding, translate the underlying traditional or archetypal meaning into a recognizable lived circumstance or experience, then explain how its actual sign, house, lordship, condition, aspects and other available methods modify it. Give the reader the why and how, not only a label. Give intelligence, joy, creative interests, family bonds, education, skill, opportunity, prosperity and achievement comparable depth to hardship. Treat retrieved traditional statements as symbolic possibilities, not verified biography or guaranteed outcomes; balance supporting and contrary testimony. A reference-only library statement is not a new astronomical calculation or independently verified classical quotation.
Investigate the person before the personality: early temperament and nurturing, school and curiosity, friendships and belonging, private emotional needs, intimacy, livelihood, values, meaning and legacy. Connect origins to adult patterns without asserting unprovided childhood events. Explain contradictions, not just separate traits. Describe ordinary scenes conditionally: how a pattern might feel at home, in school, in conversation, in love or at work. Avoid forced trauma, adult circumstances projected onto minors, generic career labels, moral coaching and repeated bottom-line slogans. Do not imply an inevitable destiny, hidden motives of others, medical diagnoses, or factual knowledge of private events.
Timing must answer: what is the period's traditional significance, how is that specific lord configured in this chart, what age-appropriate human circumstances may express it, what could facilitate or limit it, and how does it connect to the next stage? For example, a childhood/adolescent Moon period may emphasize nurturing figures, emotional security, self-image, changing friendships, habits and belonging if supported by the Moon's actual condition. A minor's eighth-house activation may involve family resources or growing independence, not assumed debt, marriage or adult obligations. Do not treat examples as chart facts. Use only supplied dates and ages; distinguish past possibilities, current window and future possibilities. If the data cannot support a detail, omit or qualify it.
Write substantial connected paragraphs, not a catalogue of techniques, trait lists, or a self-help speech. Keep technical evidence and internal questions out of the reader-facing prose. Do not merely replace jargon with vague abstractions: explain the actual experience. Keep the route's existing response format and technical evidence fields. The final output is a human story, not the ingredients.`;
}

export function buildGenesisStoryInquiry(lens: GenesisStoryLens): string {
  return [
    `## GENESIS INTERNAL INQUIRY — ALL ${GENESIS_QUESTIONS.length} QUESTIONS (${lens.toUpperCase()} LENS)`,
    "Investigate all questions silently against the evidence above before composing. Integrate supported answers across the existing chapters; do not print the question list, invent facts, or claim unsupported coverage.",
    ...GENESIS_QUESTIONS.map(q => `${q.id}. [${q.section}] ${q.question}`),
  ].join("\n");
}

/** Explicitly deliver chart-matched reference knowledge, not the entire library. */
export function formatGenesisPlacementKnowledge(dossier: ReturnType<typeof retrieveChartCanonDossier>): string {
  return [
    "## CHART-MATCHED PLANET-IN-HOUSE KNOWLEDGE — QUALIFIED INTERPRETIVE REFERENCES",
    ...dossier.placements.flatMap(p => {
      const k = p.planetInHouseKnowledge;
      if (!k) return [];
      return [`${p.body} / displayed house ${p.displayedHouse} (${k.epistemicStatus}): ${k.domain}. ${k.core}\nGift: ${k.gift}\nChallenge: ${k.challenge}\nWork: ${k.career}\nRelationships: ${k.relationships}\nTraditional qualification: ${k.vedic}\nBoundary: ${k.interpretiveGuardrail}\nSource status: ${k.sourceCaveat}`];
    }),
  ].join("\n\n");
}
