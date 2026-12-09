import { GENESIS_QUESTIONS } from "./genesisLifeStoryInquiry";
import { HUMAN_LIFETIME_PRIORITY } from "./lifeStoryExperience";
import type { retrieveChartCanonDossier } from "./astrologyKnowledge/canon/retriever";

export type GenesisStoryLens = "western" | "vedic";
export const GENESIS_STORY_VERSION = "genesis-72-v2";

/** Shared investigation, not a scripted reading or a second AI request. */
export function genesisStorySystem(lens: GenesisStoryLens): string {
  return lens === "western" ? "Standard Behavioral lens: emphasize character, development and relationships while integrating the distinct traditional indications of every applicable method." : "Karmic Evolution lens: emphasize traditional life circumstances and timing (70% Vedic / 30% Western), with every applicable method contributing.";
}

export function buildGenesisStoryInquiry(lens: GenesisStoryLens): string {
  return [
    `## GENESIS INTERNAL INQUIRY — ALL ${GENESIS_QUESTIONS.length} QUESTIONS (${lens.toUpperCase()} LENS)`,
    HUMAN_LIFETIME_PRIORITY,
    "Investigate all questions silently against the evidence above before composing. Integrate supported answers across the existing chapters in distinct developed human passages; do not print the question list, invent facts, or claim unsupported coverage.",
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
