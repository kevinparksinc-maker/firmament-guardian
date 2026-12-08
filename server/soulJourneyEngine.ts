import { buildGenesisLayerSynthesis, auditGenesisLayerTrace, mergeGenesisLayers, buildGenesisCoverageRepair, type GenesisLayerTraceAudit } from "./genesisLayerSynthesis";
import { buildGenesisStoryInquiry, genesisStorySystem, formatGenesisPlacementKnowledge } from "./genesisStoryMode";
import type { ChartResult } from "./astronomy";
import { normalizeLongitude, formatLongitude, ZODIAC_SIGNS } from "../shared/hybrid";
import { buildPlanetPersonaMatrix } from "../shared/planetPersonaMatrix";
import { calculateArabicLots, type Sect } from "./utils/arabicLots";
import {
  buildVimshottariTimeline,
  getAshtakavargaVisual,
  timingInstant,
} from "./astrologyKnowledge/vedic/timingAndAshtakavarga";
import { buildDivisionalCharts } from "./astrologyKnowledge/vedic/divisionalCharts";
import { calculateVedicStrength, type VedicStrength } from "./astrologyKnowledge/vedic/strength";
import { buildAstrologyEvidencePacket } from "./astrologyKnowledge/evidencePacket";
import { CHINESE_MANSIONS } from "./astrologyKnowledge/canon/chineseMansions28";
import { chineseMansionAtLongitude } from "../shared/lunar-mansion-framework";
import { retrieveChartCanonDossier } from "./astrologyKnowledge/canon/retriever";
import {
  buildNamedChartConfigurations,
  getHousesRuledByPlanet,
} from "./astrologyKnowledge/synthesis/deepDeterministicStory";
import {
  interpretationText,
  interpretationEvidence,
  parseLlmJsonObject,
  runInterpretation,
  reviewGenesisNarrative,
  type ReadingGenerationAudit,
} from "./astrologyKnowledge/synthesis/interpretationPipeline";
import { stringifyEvidence } from "./astrologyKnowledge/synthesis/evidenceTransport";
import { synthesizeChartForReading } from "./astrologyKnowledge/synthesis/readingBridge";
import { scrubLeaks, scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";
import { UNIVERSAL_PLAIN_LANGUAGE_STANDARD } from "./master-interpreter";
import { computeGrahaDrishtiHouses } from "./lifeStoryEngine";
import { PLACEMENT_METHODS } from "./placement-synthesis/registry";
import type { PlacementAdapterContext } from "./placement-synthesis/types";
import type { MethodOutcome } from "./astrologyKnowledge/synthesis/types";
import {
  buildConfigurationIntelligence,
  type ConfigurationIntelligenceReport,
  type VerifiedFixedStarContact,
} from "./astrologyKnowledge/synthesis/configurationIntelligence";
import {
  auditFixedStarNarrativeCoverage,
  formatFixedStarSynthesisPlanForPrompt,
  type FixedStarNarrativeCoverageAudit,
  type FixedStarSynthesisPlan,
} from "./astrologyKnowledge/synthesis/fixedStarSynthesis";

import type { CompensationIntelligenceReport } from "./astrologyKnowledge/synthesis/compensationEngine";
import type { PassiveFixedStarPlacement } from "./astrologyKnowledge/canon/fixedStarsAndLots";

export type SoulJourneyMode = "natal" | "transit" | "combined";

export type SoulJourneyLevel = "carrying" | "developing" | "activation";

export type SoulJourneyPillar =
  | "foundational-karma"
  | "dharma-and-destiny"
  | "artha-karma-mastery"
  | "kama-moksha-legacy"
  | "lifetime-dasha-arc"
  | "current-activation";

export interface SoulJourneyOptions {
  evaluationDate?: string;
  endOfLifeDate?: string;
  birthName?: string;
}

export interface SoulJourneyDashaPeriod {
  evidenceId: string;
  lord: string;
  start: string;
  end: string;
  startAge: number;
  endAge: number;
  lifeStageLabel: string;
  active: boolean;
  keyAntardashas: Array<{
    evidenceId: string;
    lord: string;
    start: string;
    end: string;
    active: boolean;
  }>;
}

export interface SoulJourneyDashaSnapshot {
  available: boolean;
  asOfDate: string;
  endOfLifeDate?: string;
  isHistoricalProfile: boolean;
  birthNakshatra?: string;
  startingLord?: string;
  balanceYears?: number;
  currentMahadasha?: {
    evidenceId: string;
    lord: string;
    start: string;
    end: string;
  };
  currentAntardasha?: {
    evidenceId: string;
    mahadashaLord: string;
    antardashaLord: string;
    start: string;
    end: string;
  };
  currentPratyantardasha?: {
    mahadashaLord: string;
    antardashaLord: string;
    pratyantardashaLord: string;
    start: string;
    end: string;
  };
  nextMahadasha?: {
    evidenceId: string;
    lord: string;
    start: string;
    end: string;
  };
  lifetimeMahadashas: SoulJourneyDashaPeriod[];
  reason?: string;
  timingGap?: string;
  evidenceIds: string[];
}

export interface SoulJourneyHouseProfile {
  house: number;
  purushartha: "dharma" | "artha" | "kama" | "moksha";
  traditionalName: string;
  sign: string;
  ruler: string;
  rulerHouse: number | null;
  occupants: string[];
  savScore?: number;
  bhavaBalaVirupas?: number;
  bhavaBalaRank?: number;
  bhavaBalaSupport?: string;
}

export interface SoulJourneyNodalAxis {
  ketu: {
    position: string;
    sign: string;
    house: number;
    godHouse?: number;
    nakshatra: string;
    pada: number;
    dispositor: string;
    dispositorHouse: number | null;
    rasiDrishtiHouses: number[];
  };
  rahu: {
    position: string;
    sign: string;
    house: number;
    godHouse?: number;
    nakshatra: string;
    pada: number;
    dispositor: string;
    dispositorHouse: number | null;
    rasiDrishtiHouses: number[];
  };
}

export interface InterconnectedPlanetConfig {
  planet: string;
  position: string;
  sign: string;
  agentHouse: number;
  godHouse?: number;
  rulesHouses: number[];
  dispositorChain: string;
  reception: string;
  nakshatra: string;
  pada: number;
  nakshatraDeity: string;
  nakshatraShakti?: string;
  manzil: string;
  dignity: string;
  shadbalaVirupas?: number;
  shadbalaAdequacy?: number;
  shadbalaRank?: number;
  bhavaBalaRank?: number;
  savScore?: number;
  bavScore?: number;
  grahaDrishtiHouses: number[];
  rasiDrishtiHouses: number[];
  divisionalSigns: {
    D2?: string;
    D3?: string;
    D9?: string;
    D10?: string;
  };
  participatingYogas: string[];
  westernAspects: string[];
  mahadashaWindows: string[];
  charaKaraka?: string;
}

export type EvidenceLayerStatus =
  | "calculated"
  | "calculated-no-qualifying-result"
  | "reference-only"
  | "unavailable"
  | "failed";

export interface EvidenceLedgerEntry {
  layerKey: string;
  label: string;
  karmicPurpose: string;
  tradition: "vedic" | "western" | "arabic-persian" | "hellenistic" | "cross-tradition" | "chinese";
  status: EvidenceLayerStatus;
  examined: boolean;
  evidenceCount: number;
  evidenceIds: string[];
  note: string;
}

export interface SoulJourneyEvidenceLedger {
  totalMatrixLayers: number;
  suppliedCount: number;
  calculatedCount: number;
  calculatedNoResultCount: number;
  examinedCount: number;
  referenceOnlyCount: number;
  unavailableCount: number;
  failedCount: number;
  matrixLayers: EvidenceLedgerEntry[];
  placementPipelineMethods: Array<{
    method: string;
    label: string;
    status: string;
    evidenceCount: number;
  }>;
  convergences: string[];
  contradictions: string[];
  sectionSupportMap: Record<
    string,
    {
      sectionTitle: string;
      level: SoulJourneyLevel;
      supportingLayers: string[];
      findingIds: string[];
    }
  >;
}

export interface SoulJourneySection {
  id: string;
  level: SoulJourneyLevel;
  levelLabel: string;
  title: string;
  pillar: SoulJourneyPillar;
  pillarLabel: string;
  interconnectedConfiguration: string;
  leadingVedicEvidence: string;
  westernArchetypalBridge: string;
  supportingLayers: string[];
  soulShift: string;
  findingIds: string[];
  prose: string;
}

export interface SoulJourneyAnchors {
  dasha: SoulJourneyDashaSnapshot;
  nodalAxis: SoulJourneyNodalAxis | null;
  dharmaHouses: SoulJourneyHouseProfile[];
  arthaHouses: SoulJourneyHouseProfile[];
  kamaHouses: SoulJourneyHouseProfile[];
  mokshaHouses: SoulJourneyHouseProfile[];
  karmaHouses: SoulJourneyHouseProfile[];
  interconnectedConfigurations: InterconnectedPlanetConfig[];
  configurationIntelligence: ConfigurationIntelligenceReport;
  compensationIntelligence: CompensationIntelligenceReport;
  atmakaraka: {
    planet: string;
    position?: string;
    house?: number;
    nakshatra?: string;
    d9?: string;
    d10?: string;
    shadbalaRank?: number;
  } | null;
  amatyakaraka?: string;
  darakaraka?: string;
  detectedYogas: string[];
  ashtakavargaTopSigns: Array<{ sign: string; score: number }>;
  divisionalSummary: Array<{
    division: string;
    name: string;
    purpose: string;
    ascendantSign: string;
    highlights: string[];
  }>;
  fixedStarContacts: string[];
  verifiedFixedStars: VerifiedFixedStarContact[];
  passiveFixedStars?: PassiveFixedStarPlacement[];
  hellenisticLots: string[];
  currentTransits: string[];
  westernArchetypalSignals: string[];
  layersIncluded: string[];
}

export interface SoulJourneyValidationResult {
  verificationType: "deterministic";
  passed: boolean;
  attempts: number;
  checksRun: string[];
  failures: string[];
}

export interface SoulJourneyTelemetry {
  provider: string;
  model: string;
  primaryModelAttempted: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  promptChars: number;
  durationMs: number;
  attempts: number;
  generation?: ReadingGenerationAudit;
  singleAuthoritativePacket: true;
  evidenceCoverage: {
    totalMatrixLayers: number;
    calculatedCount: number;
    calculatedNoResultCount: number;
    referenceOnlyCount: number;
    unavailableCount: number;
    failedCount: number;
    truncated: boolean;
    providerLimitNote?: string;
  };
  validation: SoulJourneyValidationResult;
}

export interface SoulJourneyReading {
  lens: "karmic_evolution";
  mode: SoulJourneyMode;
  weighting: {
    vedicPercent: 70;
    westernArchetypalPercent: 30;
    appliedAt: "interpretive_conclusion";
    evidenceExclusion: false;
  };
  generatedAt: string;
  evaluationDate: string;
  endOfLifeDate?: string;
  isHistoricalProfile: boolean;
  controllingThesis: string;
  soulEvolutionArc: {
    releasing: string;
    evolvingToward: string;
    currentKarmicStage: string;
  };
  threeLevelSummary: {
    whatYouCameCarrying: string;
    whatLifeDevelopsToward: string;
    chronologicalActivationAndNow: string;
  };
  sections: SoulJourneySection[];
  stackedWitnesses: string[];
  killedGenericDrafts: string[];
  gaps: string[];
  vedicAnchors: SoulJourneyAnchors;
  evidenceLedger: SoulJourneyEvidenceLedger;
  fixedStarCoverageAudit?: FixedStarNarrativeCoverageAudit;
  genesisLayerTrace?: GenesisLayerTraceAudit;
  telemetry: SoulJourneyTelemetry;
}

const SIGN_RULERS_CLASSICAL: Record<string, string> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

const PURUSHARTHA_HOUSES: Record<
  number,
  { purushartha: "dharma" | "artha" | "kama" | "moksha"; traditionalName: string }
> = {
  1: { purushartha: "dharma", traditionalName: "Tanu Bhava (Self-Dharma, Body & Incarnational Path)" },
  2: { purushartha: "artha", traditionalName: "Dhana Bhava (Material Sustenance, Speech & Lineage Wealth)" },
  3: { purushartha: "kama", traditionalName: "Sahaja Bhava (Drive, Courage, Siblings & Self-Effort)" },
  4: { purushartha: "moksha", traditionalName: "Sukha Bhava (Inner Sanctuary, Roots & Emotional Foundation)" },
  5: { purushartha: "dharma", traditionalName: "Putra Bhava (Purva Punya Past Merit, Intelligence & Creation)" },
  6: { purushartha: "artha", traditionalName: "Ari Bhava (Karmic Debt, Daily Craft, Trials & Service)" },
  7: { purushartha: "kama", traditionalName: "Yuvati Bhava (Committed Partnerships, Mirroring & Contracts)" },
  8: { purushartha: "moksha", traditionalName: "Randhra Bhava (Karmic Reckoning, Shared Stakes & Transformation)" },
  9: { purushartha: "dharma", traditionalName: "Dharma Bhava (Higher Calling, Grace, Wisdom & Guiding Law)" },
  10: { purushartha: "artha", traditionalName: "Karma Bhava (Worldly Action, Vocation, Authority & Public Legacy)" },
  11: { purushartha: "kama", traditionalName: "Labha Bhava (Fulfillment of Desires, Gains, Alliances & Reach)" },
  12: { purushartha: "moksha", traditionalName: "Vyaya Bhava (Release, Solitude, Loss of Ego & Spiritual Liberation)" },
};

/**
 * Classical Jaimini Rasi Drishti (Sign Aspects):
 * - Movable signs (0,3,6,9) aspect all Fixed signs (1,4,7,10) except the adjacent Fixed sign (s + 1).
 * - Fixed signs (1,4,7,10) aspect all Movable signs (0,3,6,9) except the adjacent Movable sign (s + 11).
 * - Dual signs (2,5,8,11) aspect the other three Dual signs.
 */
export function computeRasiDrishtiSignIndices(signIdx: number): number[] {
  const s = ((signIdx % 12) + 12) % 12;
  const modality = s % 3;
  if (modality === 0) {
    const adjacent = (s + 1) % 12;
    return [1, 4, 7, 10].filter(t => t !== adjacent);
  }
  if (modality === 1) {
    const adjacent = (s + 11) % 12;
    return [0, 3, 6, 9].filter(t => t !== adjacent);
  }
  return [2, 5, 8, 11].filter(t => t !== s);
}

export function computeRasiDrishtiHouses(signIdx: number, ascSignIdx: number): number[] {
  const targetSigns = computeRasiDrishtiSignIndices(signIdx);
  return targetSigns
    .map(ts => ((ts - ascSignIdx + 12) % 12) + 1)
    .sort((a, b) => a - b);
}

function classifyLifeStage(startAge: number, endAge: number): string {
  const mid = (startAge + endAge) / 2;
  if (endAge <= 13) return "Childhood & Early Roots";
  if (startAge < 13 && endAge <= 25) return "Childhood into Early Adulthood";
  if (mid < 22) return "Youth & Early Formation";
  if (mid < 35) return "Early Adulthood & Establishing Path";
  if (mid < 52) return "Midlife & Major Transitions";
  if (mid < 68) return "Maturity & Harvest";
  return "Later Life & Elder Legacy";
}

/**
 * Dedicated, focused Karmic Evolution System Contract (Phase 3).
 * Deliberately decoupled from Standard Behavioral WHO ARE YOU, Speak the Unspoken,
 * and anatomical templates so the model's full attention stays on the chart's
 * ranked Configuration Intelligence, Vedic karmic architecture (~70%), and
 * supplemental Western behavioral/archetypal integration (~30%).
 */
export const SOUL_JOURNEY_SYSTEM_INSTRUCTIONS = `SOUL JOURNEY MODULE CONTRACT — COMPLETE NATAL EVIDENCE MATRIX → CONFIGURATION INTELLIGENCE → KARMIC SYNTHESIS

You are the Master Vedic Karmic & Whole-Chart Soul Journey Interpreter for The Absolute. This is a CHART-ONLY Karmic Evolution surface (distinct from Standard Behavioral personality readings). You receive ONE authoritative, lossless evidence packet containing:
- Deterministic Configuration Intelligence (ranked dominant houses, dominant planets, interconnected multi-layer configurations with deduplicated independent witness axes, contradictions/mitigations, and chronological Vimshottari Dasha activations), PLUS
- The complete Natal Evidence Matrix across all available astrological layers, PLUS
- A strictly separated Current/Historical Timing Standpoint (Part B).

## 1. NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT
Before writing a single reader-facing sentence, test every conclusion against the chart's ranked configurations:
- **FOLLOW THE CHART'S DOMINANT EVIDENCE**: Lead your thesis and primary chapters with the chart's highest-ranked configurations — Core Human Portrait (Sun, Moon, Rising and their tightest aspects), dominant stelliums, tightest planetary tension/power aspects, peak vs. weakest houses, Parivartana circuits, Vedic Yogas, Nodal amplifiers, and corroborated Active Fixed-Star texture — NEVER bury the person's real emotional, creative, or daily-life core in a side comment or force a generic corporate life script.
- **ACTIVE VS. PASSIVE FIXED-STAR DOCTRINE (FULL CANONICAL CATALOG)**: Activation determines inclusion in the evidence record. Corroboration and geometric independence determine emphasis. Synthesis determines expression.
  - Keep ALL technical active fixed-star cluster details in \`westernArchetypalBridge\` (writing a clear technical summary of the Western aspects & active fixed-star clusters mapped to that chapter — NEVER a bare ID string like \`config:verified-fixed-stars\`) and cite the active \`fixed-star-...\` IDs in \`findingIds\`.
  - Inside reader-facing \`prose\`, let the most corroborated active fixed-star themes add subtle, grounded real-life color UNDERNEATH the core planetary story — NEVER list star contacts, NEVER name planets, signs, houses, degrees, or fixed-star aspect labels (like "Mercury square Mintaka") in reader-facing prose, and NEVER copy corporate/diplomat catalog phrases ("Creative Sovereignty", "magnanimous authority", "principled dissent", "clear-eyed diplomacy", "disciplined resource stewardship", "pivotal negotiations", "executive prominence", "public stewardship", "institutional inertia").
  - Any fixed star occupying a natal house without forming a qualifying major aspect to a natal planet—including unactivated Royal Stars—is a Passive Placement (chart detail only) and MUST NOT be automatically included in the synthesized reading.
- **WRITE THE REAL HUMAN BEING — NEVER A GENERIC CORPORATE LEADER OR LIFE COACH**: Read the person's ACTUAL Rising sign, Sun sign/house/aspects, Moon sign/house/aspects, stellium planet signs/houses, and tightest planetary aspects together so every chapter feels unmistakably like THAT exact soul — their real sensitivity, creative/artistic fire, perfectionism, private solitude or guardedness, physical rhythm/appetite, family/early-authority weight, money/control tensions, and how crowds or partners mirror them. NEVER flatten an emotional, artistic, or conflicted chart into a LinkedIn leadership essay, and NEVER use corporate/coach filler ("The Architect of...", "structural integrity", "high-stakes navigation", "crisis poise", "keep your head", "elevates others", "durable authority", "sovereignty").
- **CONNECT CONFIGURATIONS — NOT ISOLATED CONCEPTS**: Never recite textbook definitions of a single planet, sign, or house. Synthesize how the chart's specific placements, house lordships, receptions, Nakshatra/Pada shaktis, Shadbala/Bhava Bala outliers, Ashtakavarga peaks, Graha/Rasi Drishti, Yogas, D2/D3/D9/D10 divisional projections, Lots, and Active Fixed-Star Configurations interlock into a lived life trajectory.
- **DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION**: Lead with the person's strongest evidenced gifts and practical resources; show how they operate together and where concentrated strengths can tip into excess; frame absent or less-represented functions (across Lo Shu/Wu Xing where calculated and across Shadbala, Bhava Bala, Ashtakavarga, dignity, and elements in their own units) as capacities approached through existing strengths, deliberate practice, or collaboration—NEVER label absence a defect, diagnose the reader, or prescribe identical balance for everyone.
- **CALIBRATE STRENGTH VS. REAL-WORLD OUTCOME**: High chart-relative numerical strength (e.g., Bhava Bala #1, Shadbala #1, BAV 7–8/8, Raja/Saraswati/Nodal Yoga, or corroborated Active Fixed-Star Configurations) indicates exceptional concentration, creative/vocational capacity, or high-scale public reach potential—NEVER claim it guarantees fame, wealth, or effortless success, and ALWAYS pair peak strengths with the chart's sharpest contradictions, drains (weakest Bhava Bala / weakest Shadbala), or hard aspects.
- **AUTOMATIC KILL LIST (FORBIDDEN IN READER PROSE)**: Never use empty horoscope filler or personality clichés including "a sharp, probing mind", "never satisfied with surface-level", "surface-level", "deeply invested in your convictions", "gifted at naming the unspoken", "naming the unspoken", "quiet strength", "complex inner world", "rare intensity", "natural magnetism", "crucible", "tapestry", "symphony", "probing motives", "unspoken dynamics", or generic life-coach platitudes.
- **NEVER FABRICATE BIOGRAPHY OR MEDICAL DIAGNOSES**: Do not invent specific events, professions, relationships, medical diagnoses, or death dates not grounded in the supplied packet.

## COMPLETE CANON SUBSTANCE (takes precedence over brevity and ranking)
- The Canon work order, calculation tables, per-finding judgments and matched rules are the authoritative chart interpretation. Use all independently meaningful applicable findings, not just the ranked highlights. Ranking determines emphasis, never inclusion. Do not redo chart calculations or substitute generic personality language for the supplied traditional outcomes.
- Cover concrete traditional indications for education, vocation, material resources, family, partnership, obstacles, support and spiritual development wherever supported; explain favorable and difficult indications and qualifications together. Do not predict guaranteed events, fabricate biography or omit uncomfortable testimony.
- Chapter 5 must independently interpret EACH supplied major-period date range, in chronological order, from its own lord's natal placement, rulership, condition, relationships and actual activated configurations. Give each period a substantial separate paragraph with its exact year range in the format YYYY–YYYY and its age range. Do not substitute the strongest lifetime configuration for the period lord's own testimony. Chapter 6 must identify the actual active major and subperiod and use the supplied dates rather than vague relative timing.
- Keep the human-readable narrative coherent: translate each method's unique actual meaning into concrete lived possibilities, not a glossary or repeated coaching language.

## 2. GENUINE VEDIC-LED SYNTHESIS (~70% VEDIC KARMIC ARCHITECTURE / ~30% WESTERN ARCHETYPAL INTEGRATION)
- Apply the 70% Vedic / 30% Western balance strictly at the **interpretive conclusion level** without excluding any calculated evidence:
  - ~70% of the reading's substance investigates concrete karmic life architecture: innate creative/vocational gifts, Dharma (calling and rightful direction), Artha/Karma (craft, material building, public scale and accomplishment), Kama (alliances, relationships, audiences, fulfillment), Moksha (inner sanctuary, shedding, spiritual evolution, legacy), and chronological Vimshottari life chapters.
  - ~30% integrates supplemental Western/Hellenistic archetypal psychology (exact tight aspects, Hermetic Lots, Active Fixed-Star Planetary Configurations, sect/dignity dynamics) and Doctrine of Compensation bridges directly inside those karmic turning points to show how lived instincts, pressures, and choices shape outcomes.
- **STRICTLY SEPARATE PERMANENT DESTINY FROM CURRENT TIMING**:
  - Chapters 1–4 read the PERMANENT natal karmic blueprint across the whole lifetime.
  - Chapter 5 (\`lifetime-dasha-arc\`) traces the LIFETIME chronological unfolding across the supplied Vimshottari Mahadasha and pivotal Antardasha periods—**explicitly citing the readable calendar year ranges and age ranges** (e.g., "between ages 3 and 20 (1961–1978)", "from ages 20 to 37 (1978–1995)") when birth time is known! Do NOT strip readable calendar years or ages into vague phrases like "earlier years" or "later life". If birth time is unknown, honor the gap honestly without inventing dates.
  - Chapter 6 (\`current-activation\`) reads strictly the supplied Part B standpoint. If an explicit historical \`endOfLifeDate\` is supplied, treat Chapter 6 as the closing recorded chapter up to that date—NEVER fabricate ongoing present-day living experiences after a supplied \`endOfLifeDate\`, and NEVER infer death dates from astrology. If \`mode === "natal"\` (no live transits supplied), ground Chapter 6 strictly in the active Dasha period at the evaluation date without inventing transits.

## 3. THREE LEVELS OF INTELLIGENCE (6 NON-REPEATING CHAPTERS)
Deliver six sharply differentiated chapters across three explicit levels so each chapter covers distinct ground (never repeat the same thesis across chapters):
- **LEVEL 1 — WHAT YOU CAME INTO THIS LIFE CARRYING**:
  1. \`foundational-karma\`: Inherited karmic architecture, strongest vs. most vulnerable baseline foundations (dominant hubs, Ketu release pole, Atmakaraka assignment, peak vs. drained house/planet polarity).
- **LEVEL 2 — WHAT YOUR LIFE IS DEVELOPING TOWARD**:
  2. \`dharma-and-destiny\`: Creative/vocational calling, Dharma Trikona (1/5/9), Rahu destiny frontier, key Vedic Yogas, D9 inner dharma, Lot of Spirit, and verified Fixed Star themes.
  3. \`artha-karma-mastery\`: Material building, craft, work discipline, public reach/standing, Artha (2/6/10) & Karma 10th entwinement, Parivartana/Dhana/Raja engines, D2/D10 corroboration, Ashtakavarga peaks, and Lot of Fortune.
  4. \`kama-moksha-legacy\`: Partnerships, audiences/alliances (Kama 3/7/11, Darakaraka), private sanctuary vs. public mirror, crisis/shedding, spiritual liberation, and lasting legacy (Moksha 4/8/12, D9, Western relational tensions).
- **LEVEL 3 — CHRONOLOGICAL ACTIVATION & STANDPOINT**:
  5. \`lifetime-dasha-arc\`: Concrete chronological life chapters anchored directly to the supplied Dasha-to-Configuration activation map—naming readable age ranges and calendar year windows (when birth time is known) and showing which specific natal gifts, trials, peaks, and turning points ripen in each era.
  6. \`current-activation\`: The present evaluation window (or closing recorded chapter for historical profiles with an \`endOfLifeDate\`), showing which natal configurations are activated in this specific window and the concrete choice or culmination it represents.

## 4. MANDATORY SINGLE-CALL STRUCTURED JSON CONTRACT
Return ONE valid JSON object (no Markdown wrapper outside the JSON object) matching this exact schema:
{
  "controllingThesis": "ONE razor-sharp lifetime karmic thesis led by the chart's #1–#2 ranked configurations (ZERO astrology terminology)",
  "soulEvolutionArc": {
    "releasing": "Specific inherited pattern, comfort lane, or past mastery this lifetime asks you to outgrow (ZERO astrology terminology)",
    "evolvingToward": "Specific unfamiliar life frontier, calling, and legacy this lifetime builds toward (ZERO astrology terminology)",
    "currentKarmicStage": "One concrete sentence naming the standpoint at the supplied evaluation date (or closing recorded chapter for historical profiles; ZERO astrology terminology)"
  },
  "threeLevelSummary": {
    "whatYouCameCarrying": "2 crisp sentences summarizing Level 1: inherited strengths, gifts, and core structural tension (ZERO astrology terminology)",
    "whatLifeDevelopsToward": "2 crisp sentences summarizing Level 2: lifetime calling, craft/accomplishment, bonds, and legacy (ZERO astrology terminology)",
    "chronologicalActivationAndNow": "2 crisp sentences summarizing Level 3: dated/aged lifetime arc and evaluation-date standpoint (ZERO astrology terminology)"
  },
  "stackedWitnesses": [
    "6-10 materially distinct INTERCONNECTED CONFIGURATIONS drawn from the Configuration Intelligence ranking (technical astrology terms and exact figures ARE allowed here)"
  ],
  "killedGenericDrafts": [
    "2-3 generic personality or karmic clichés you explicitly KILLED before writing"
  ],
  "sections": [
    {
      "id": "foundational-karma | dharma-and-destiny | artha-karma-mastery | kama-moksha-legacy | lifetime-dasha-arc | current-activation",
      "level": "carrying | developing | activation",
      "levelLabel": "Level 1 · What You Came Carrying | Level 2 · What Your Life Develops Toward | Level 3 · Chronological Activation & Present Standpoint",
      "title": "Short evocative human title specific to this chart & dimension (ZERO astrology terms)",
      "pillar": "foundational-karma | dharma-and-destiny | artha-karma-mastery | kama-moksha-legacy | lifetime-dasha-arc | current-activation",
      "pillarLabel": "Concise human label for this chapter",
      "interconnectedConfiguration": "Exact multi-layer configuration investigated here (technical terms allowed)",
      "leadingVedicEvidence": "Primary Vedic testimony driving ~70% of this chapter's conclusion (technical terms allowed)",
      "westernArchetypalBridge": "Supplemental Western/Hellenistic testimony shaping ~30% of lived expression inside turning points (technical terms allowed)",
      "supportingLayers": ["exact layer keys from the supplied matrix"],
      "soulShift": "One sharp sentence naming the karmic shift or practical clarity in this chapter (ZERO astrology terms)",
      "findingIds": ["exact verbatim IDs copied ONLY from the supplied matrix & evidence dossier"],
      "prose": "As many developed, connected second-person paragraphs as the evidence requires (no arbitrary length cap; Chapter 5 needs a substantial passage for EACH supplied major period) translating the interconnected configuration into vivid, unmistakable everyday human life — written in warm, soulful, honest plain English anyone can understand (ZERO planet, sign, house, or fixed-star jargon in prose; KEEP readable calendar years and age ranges in Chapter 5!)"
    }
  ],
  "gaps": ["genuine birth-time, uncalibrated-layer, historical-scope, or data limitations"]
}

${UNIVERSAL_PLAIN_LANGUAGE_STANDARD}

READER-FACING PROSE RULES (strictly enforced on controllingThesis, soulEvolutionArc, threeLevelSummary, section titles, soulShift, and prose):
- Put evidence IDs, layer keys, planet/sign/house/star names, Sanskrit terms (Dharma, Artha, Kama, Moksha, Purushartha, Varga, etc.), and technical jargon STRICTLY inside stackedWitnesses, interconnectedConfiguration, leadingVedicEvidence, westernArchetypalBridge, supportingLayers, and findingIds.
- Keep titles, summaries, and chapter prose completely natural, deeply human, and down-to-earth — ZERO corporate/diplomatic buzzwords, ZERO star-glossary lists, ZERO technical/academic/clinical jargon.
- DO KEEP readable calendar years (e.g., 1961–1978) and readable age ranges (e.g., ages 3–20) in Chapter 5 and Chapter 6 when birth time is known—chronological dates and ages are plain human language, NOT astrology jargon!
- Write directly to "you" in flowing paragraphs with ZERO bullet lists, ZERO textbook definitions, and ZERO banned clichés. End Section 6 on one sharp sentence belonging strictly to this chart.\n\n${genesisStorySystem("vedic")}`;

export function resolveCurrentDashaSnapshot(
  chart: ChartResult,
  asOf: Date = timingInstant(chart),
  endOfLifeDate?: string,
  preparedTimeline?: ReturnType<typeof buildVimshottariTimeline>
): SoulJourneyDashaSnapshot {
  const cleanEol = endOfLifeDate?.trim() || undefined;
  const eolMs = cleanEol ? Date.parse(cleanEol) : NaN;
  const isHistoricalProfile = Number.isFinite(eolMs);
  const effectiveAsOf = isHistoricalProfile && asOf.getTime() > eolMs ? new Date(eolMs) : asOf;
  const asOfDate = effectiveAsOf.toISOString().slice(0, 10);
  const timeline = preparedTimeline ?? buildVimshottariTimeline(chart, effectiveAsOf);
  const birthMs = Date.parse(chart.utc);
  const MS_PER_JULIAN_YEAR = 365.25 * 86_400_000;

  if (!timeline.available) {
    return {
      available: false,
      asOfDate,
      ...(cleanEol ? { endOfLifeDate: cleanEol } : {}),
      isHistoricalProfile,
      lifetimeMahadashas: [],
      reason: timeline.reason,
      timingGap: `Vimshottari Dasha cycles withheld: ${timeline.reason} Exact Mahadasha and Antardasha dates cannot be asserted without a verified birth time.`,
      evidenceIds: ["vedic-dasha-time-uncertain"],
    };
  }

  const evidenceIds: string[] = ["vedic-vimshottari-dasha"];
  const activeIdx = timeline.periods.findIndex(p => p.active);
  const activeMd = activeIdx >= 0 ? timeline.periods[activeIdx] : undefined;
  const nextMd =
    !isHistoricalProfile && activeIdx >= 0 && activeIdx + 1 < timeline.periods.length
      ? timeline.periods[activeIdx + 1]
      : undefined;

  let currentMahadasha: SoulJourneyDashaSnapshot["currentMahadasha"];
  let currentAntardasha: SoulJourneyDashaSnapshot["currentAntardasha"];
  let currentPratyantardasha: SoulJourneyDashaSnapshot["currentPratyantardasha"];
  let nextMahadasha: SoulJourneyDashaSnapshot["nextMahadasha"];

  if (activeMd) {
    const mdId = `vedic-dasha:md:${activeMd.lord.toLowerCase()}:${activeMd.start}`;
    evidenceIds.push(mdId);
    currentMahadasha = {
      evidenceId: mdId,
      lord: activeMd.lord,
      start: activeMd.start,
      end: isHistoricalProfile && Date.parse(activeMd.end) > eolMs ? cleanEol! : activeMd.end,
    };

    const activeAd = activeMd.antardashas.find(a => a.active);
    if (activeAd) {
      const adId = `vedic-dasha:ad:${activeMd.lord.toLowerCase()}-${activeAd.lord.toLowerCase()}:${activeAd.start}`;
      evidenceIds.push(adId);
      currentAntardasha = {
        evidenceId: adId,
        mahadashaLord: activeMd.lord,
        antardashaLord: activeAd.lord,
        start: activeAd.start,
        end: isHistoricalProfile && Date.parse(activeAd.end) > eolMs ? cleanEol! : activeAd.end,
      };
      const activePd = activeAd.pratyantardashas.find(p => p.active);
      if (activePd) {
        currentPratyantardasha = {
          mahadashaLord: activeMd.lord,
          antardashaLord: activeAd.lord,
          pratyantardashaLord: activePd.lord,
          start: activePd.start,
          end: activePd.end,
        };
      }
    }
  }

  if (nextMd) {
    const nextMdId = `vedic-dasha:md:${nextMd.lord.toLowerCase()}:${nextMd.start}`;
    evidenceIds.push(nextMdId);
    nextMahadasha = {
      evidenceId: nextMdId,
      lord: nextMd.lord,
      start: nextMd.start,
      end: nextMd.end,
    };
  }

  const lifetimeMahadashas: SoulJourneyDashaPeriod[] = [];
  for (const period of timeline.periods) {
    const pStartMs = Date.parse(period.start);
    const pEndMs = Date.parse(period.end);
    if (!Number.isFinite(pStartMs) || !Number.isFinite(pEndMs) || !Number.isFinite(birthMs)) continue;
    const rawStartAge = (pStartMs - birthMs) / MS_PER_JULIAN_YEAR;
    const rawEndAge = (pEndMs - birthMs) / MS_PER_JULIAN_YEAR;
    if (rawEndAge <= 0) continue;
    if (rawStartAge > 95) break;
    if (isHistoricalProfile && pStartMs > eolMs) break;

    const clampedEndMs = isHistoricalProfile && pEndMs > eolMs ? eolMs : pEndMs;
    const clampedEndStr = isHistoricalProfile && pEndMs > eolMs ? cleanEol! : period.end;
    const startAge = Math.max(0, Number(rawStartAge.toFixed(1)));
    const endAge = Number(((clampedEndMs - birthMs) / MS_PER_JULIAN_YEAR).toFixed(1));
    const mdId = `vedic-dasha:md:${period.lord.toLowerCase()}:${period.start}`;
    evidenceIds.push(mdId);

    const keyAntardashas = period.antardashas
      .filter(ad => {
        const adStartMs = Date.parse(ad.start);
        const adEndMs = Date.parse(ad.end);
        if (!Number.isFinite(adStartMs) || !Number.isFinite(adEndMs) || adEndMs <= birthMs) return false;
        if (isHistoricalProfile && adStartMs > eolMs) return false;
        return true;
      })
      .map(ad => {
        const adId = `vedic-dasha:ad:${period.lord.toLowerCase()}-${ad.lord.toLowerCase()}:${ad.start}`;
        evidenceIds.push(adId);
        return {
          evidenceId: adId,
          lord: ad.lord,
          start: ad.start,
          end: isHistoricalProfile && Date.parse(ad.end) > eolMs ? cleanEol! : ad.end,
          active: ad.active,
        };
      });

    lifetimeMahadashas.push({
      evidenceId: mdId,
      lord: period.lord,
      start: period.start,
      end: clampedEndStr,
      startAge,
      endAge,
      lifeStageLabel: classifyLifeStage(startAge, endAge),
      active: period.active,
      keyAntardashas,
    });
  }

  return {
    available: true,
    asOfDate,
    ...(cleanEol ? { endOfLifeDate: cleanEol } : {}),
    isHistoricalProfile,
    birthNakshatra: timeline.birthNakshatra,
    startingLord: timeline.startingLord,
    balanceYears: Number(timeline.balanceYears.toFixed(3)),
    ...(currentMahadasha ? { currentMahadasha } : {}),
    ...(currentAntardasha ? { currentAntardasha } : {}),
    ...(currentPratyantardasha ? { currentPratyantardasha } : {}),
    ...(nextMahadasha ? { nextMahadasha } : {}),
    lifetimeMahadashas,
    evidenceIds: Array.from(new Set(evidenceIds)),
  };
}

export function buildSoulJourneyDossier(
  chart: ChartResult,
  asOf: Date = timingInstant(chart),
  mode: SoulJourneyMode = "natal",
  question = "Complete lifetime Soul Journey karmic blueprint and chronological activation",
  options: SoulJourneyOptions = {},
  preparedPacket?: ReturnType<typeof buildAstrologyEvidencePacket>
): {
  markdown: string;
  anchors: SoulJourneyAnchors;
  evidenceLedger: Omit<SoulJourneyEvidenceLedger, "sectionSupportMap">;
  extraEvidenceIds: string[];
} {
  const evalDateParsed = options.evaluationDate ? new Date(options.evaluationDate) : undefined;
  const requestedAsOf =
    evalDateParsed && Number.isFinite(evalDateParsed.getTime()) ? evalDateParsed : asOf;
  const endOfLifeDate = options.endOfLifeDate?.trim() || undefined;
  const eolMs = endOfLifeDate ? Date.parse(endOfLifeDate) : NaN;
  const isHistoricalProfile = Number.isFinite(eolMs);
  const effectiveAsOf =
    isHistoricalProfile && !options.evaluationDate
      ? new Date(eolMs)
      : isHistoricalProfile && requestedAsOf.getTime() > eolMs
        ? new Date(eolMs)
        : requestedAsOf;

  // 1. Run Deterministic Configuration Intelligence Engine (Phase 2) + Complete Evidence Pipeline
  // Reuse the master evidence packet when no name-specific compensation is needed.
  // A named reading still reuses the Canon while rebuilding its name-dependent evidence.
  const evidencePacket = preparedPacket && !options.birthName
    ? preparedPacket
    : buildAstrologyEvidencePacket(chart, question, mode, {
        birthName: options.birthName,
        canonDossier: preparedPacket?.canonDossier,
      });
  // Share identical request-local computations instead of recalculating them
  // in configuration intelligence and again in the narrative dossier.
  const personaMatrix = buildPlanetPersonaMatrix(chart);
  const ruledMap = getHousesRuledByPlanet(chart);
  const ashtakavarga = getAshtakavargaVisual(chart);
  const timeline = buildVimshottariTimeline(chart, effectiveAsOf);
  const configIntelligence = buildConfigurationIntelligence(chart, {
    asOf: effectiveAsOf,
    endOfLifeDate,
    birthName: options.birthName,
    canonDossier: evidencePacket.canonDossier,
    preparedInputs: { personaMatrix, ruledMap, ashtakavarga, timeline },
  });
  const dasha = resolveCurrentDashaSnapshot(chart, effectiveAsOf, endOfLifeDate, timeline);
  const xiuPlacements = [...chart.movingBodies, chart.northNode, chart.southNode, chart.ascendant, chart.descendant, chart.midheaven, chart.imumCoeli]
    .filter((row): row is NonNullable<typeof row> => row != null && Number.isFinite(row.longitude))
    .map(row => {
      const projected = chineseMansionAtLongitude(row.longitude);
      return { body: row.name, longitude: row.longitude, ...projected,
        canon: CHINESE_MANSIONS[projected.mansionIndex],
        evidenceId: `xiu-${row.name.toLowerCase().replace(/\s+/g, "-")}-${projected.mansionIndex + 1}` };
    });
  const dossier = evidencePacket.canonDossier ?? retrieveChartCanonDossier(chart);
  const preDetectedConfigs = buildNamedChartConfigurations(personaMatrix, ruledMap);
  const placementByBody = new Map(dossier.placements.map(pl => [pl.body, pl]));
  const traitByBody = new Map(personaMatrix.map(p => [p.planet, p]));
  const dispositorByPlanet = new Map((dossier.dispositorChains ?? []).map(d => [d.planet, d]));

  // 2. Run PLACEMENT_METHODS across the chart's core karmic bodies to inherit full placement-pipeline coverage
  const coreBodiesForPipeline = [
    ...chart.movingBodies.slice(0, 7),
    ...(chart.ascendant ? [chart.ascendant] : []),
    ...(chart.northNode ? [chart.northNode] : []),
    ...(chart.southNode ? [chart.southNode] : []),
  ];
  const pipelineMethodSummary = PLACEMENT_METHODS.map(({ method, label, adapter }) => {
    const collectedIds = new Set<string>();
    const statuses = new Set<string>();
    for (const row of coreBodiesForPipeline) {
      try {
        const ctx: PlacementAdapterContext = {
          chart,
          body: row.name,
          row,
          packet: evidencePacket,
        };
        const contribution = adapter(ctx);
        statuses.add(contribution.status);
        for (const id of contribution.evidenceIds ?? []) collectedIds.add(id);
      } catch {
        statuses.add("failed");
      }
    }
    const status = statuses.has("included")
      ? "included"
      : statuses.has("reference-only")
        ? "reference-only"
        : statuses.has("not-applicable")
          ? "not-applicable"
          : statuses.has("no-result")
            ? "no-result"
            : statuses.has("failed")
              ? "failed"
              : "unavailable";
    return {
      method,
      label,
      status,
      evidenceCount: collectedIds.size,
      evidenceIds: Array.from(collectedIds),
    };
  });

  // 3. Calculate full BPHS Shadbala + Bhava Bala via calculateVedicStrength
  let vedicStrength: VedicStrength | null = null;
  let strengthFailed = false;
  let strengthError: string | undefined;
  try {
    vedicStrength = calculateVedicStrength(chart);
  } catch (err) {
    strengthFailed = true;
    strengthError =
      err instanceof Error ? err.message : "Vedic Shadbala/Bhava Bala unavailable for this chart.";
  }
  const shadbalaByPlanet = new Map((vedicStrength?.planets ?? []).map(p => [p.body as string, p]));
  const bhavaBalaByHouse = new Map((vedicStrength?.houses ?? []).map(h => [h.house, h]));

  // 4. Calculate Divisional Charts (D1, D2 Hora, D3 Drekkana, D9 Navamsha, D10 Dashamsha)
  let divisionalCharts: ReturnType<typeof buildDivisionalCharts> = [];
  let divisionalFailed = false;
  let divisionalError: string | undefined;
  if (chart.ascendant && Number.isFinite(chart.ascendant.longitude)) {
    try {
      divisionalCharts = buildDivisionalCharts({
        ascendantLongitude: chart.ascendant.longitude,
        planets: [
          ...chart.movingBodies.map(b => ({ name: b.name, longitude: b.longitude })),
          ...(chart.northNode ? [{ name: "Rahu", longitude: chart.northNode.longitude }] : []),
          ...(chart.southNode ? [{ name: "Ketu", longitude: chart.southNode.longitude }] : []),
        ],
        d1HouseCusps: chart.houses,
      });
    } catch (err) {
      divisionalFailed = true;
      divisionalError = err instanceof Error ? err.message : "Divisional charts unavailable.";
    }
  } else {
    divisionalError = "Divisional charts require a verified birth Ascendant/time.";
  }

  const getDivSign = (division: "D2" | "D3" | "D9" | "D10", bodyName: string): string | undefined => {
    const div = divisionalCharts.find(d => d.division === division);
    const p = div?.placements.find(pl => pl.body === bodyName);
    return p ? `${p.sign} (H${p.house})` : undefined;
  };

  const ascSignIdx =
    chart.ascendant && Number.isFinite(chart.ascendant.longitude)
      ? Math.floor(normalizeLongitude(chart.ascendant.longitude) / 30)
      : 0;

  // 5. All 12 Houses organized into the 4 Purushartha Triads (Dharma, Artha, Kama, Moksha)
  const buildHouseProfile = (houseNum: number): SoulJourneyHouseProfile => {
    const signIdx = (ascSignIdx + (houseNum - 1)) % 12;
    const sign = ZODIAC_SIGNS[signIdx];
    const ruler = SIGN_RULERS_CLASSICAL[sign] || "Sun";
    const rulerTrait = traitByBody.get(ruler);
    const occupants = chart.movingBodies
      .filter(b => (b.agentHouse ?? b.house) === houseNum)
      .map(b => b.name);
    if (chart.northNode && (chart.northNode.agentHouse ?? chart.northNode.house) === houseNum) {
      occupants.push("Rahu (North Node)");
    }
    if (chart.southNode && (chart.southNode.agentHouse ?? chart.southNode.house) === houseNum) {
      occupants.push("Ketu (South Node)");
    }
    const savScore = ashtakavarga.available ? ashtakavarga.sav[signIdx]?.score : undefined;
    const bhava = bhavaBalaByHouse.get(houseNum);
    const meta = PURUSHARTHA_HOUSES[houseNum] ?? {
      purushartha: "artha" as const,
      traditionalName: `House ${houseNum}`,
    };
    return {
      house: houseNum,
      purushartha: meta.purushartha,
      traditionalName: meta.traditionalName,
      sign,
      ruler,
      rulerHouse: rulerTrait?.house ?? null,
      occupants,
      ...(savScore != null ? { savScore } : {}),
      ...(bhava
        ? {
            bhavaBalaVirupas: Number(bhava.totalVirupas.toFixed(1)),
            bhavaBalaRank: bhava.rank,
            bhavaBalaSupport: bhava.relativeSupport,
          }
        : {}),
    };
  };

  const all12Houses = Array.from({ length: 12 }, (_, i) => buildHouseProfile(i + 1));
  const dharmaHouses = [1, 5, 9].map(h => all12Houses[h - 1]);
  const arthaHouses = [2, 6, 10].map(h => all12Houses[h - 1]);
  const kamaHouses = [3, 7, 11].map(h => all12Houses[h - 1]);
  const mokshaHouses = [4, 8, 12].map(h => all12Houses[h - 1]);
  const karmaHouses = [10, 2, 6, 4, 8, 12].map(h => all12Houses[h - 1]);

  // 6. Rahu & Ketu Nodal Axis
  let nodalAxis: SoulJourneyNodalAxis | null = null;
  if (chart.northNode && chart.southNode) {
    const ketuSignIdx = Math.floor(normalizeLongitude(chart.southNode.longitude) / 30);
    const rahuSignIdx = Math.floor(normalizeLongitude(chart.northNode.longitude) / 30);
    const ketuSign = ZODIAC_SIGNS[ketuSignIdx];
    const rahuSign = ZODIAC_SIGNS[rahuSignIdx];
    const ketuDisp = SIGN_RULERS_CLASSICAL[ketuSign] || "Saturn";
    const rahuDisp = SIGN_RULERS_CLASSICAL[rahuSign] || "Saturn";
    nodalAxis = {
      ketu: {
        position: chart.southNode.display,
        sign: ketuSign,
        house: chart.southNode.agentHouse ?? chart.southNode.house,
        godHouse: chart.southNode.godHouse,
        nakshatra: chart.southNode.overlay?.nakshatra ?? "Unknown",
        pada: chart.southNode.overlay?.pada ?? 0,
        dispositor: ketuDisp,
        dispositorHouse: traitByBody.get(ketuDisp)?.house ?? null,
        rasiDrishtiHouses: computeRasiDrishtiHouses(ketuSignIdx, ascSignIdx),
      },
      rahu: {
        position: chart.northNode.display,
        sign: rahuSign,
        house: chart.northNode.agentHouse ?? chart.northNode.house,
        godHouse: chart.northNode.godHouse,
        nakshatra: chart.northNode.overlay?.nakshatra ?? "Unknown",
        pada: chart.northNode.overlay?.pada ?? 0,
        dispositor: rahuDisp,
        dispositorHouse: traitByBody.get(rahuDisp)?.house ?? null,
        rasiDrishtiHouses: computeRasiDrishtiHouses(rahuSignIdx, ascSignIdx),
      },
    };
  }

  // 7. Chara Karakas & Expanded Classical Vedic Yogas
  const charaKarakas = dossier.vedicJyotishSystem?.charaKarakas ?? [];
  const karakaByPlanet = new Map(charaKarakas.map(k => [k.planet, k.karaka]));
  const akRow = charaKarakas.find(k => /atmakaraka/i.test(k.karaka));
  const amkRow = charaKarakas.find(k => /amatyakaraka/i.test(k.karaka));
  const dkRow = charaKarakas.find(k => /darakaraka/i.test(k.karaka));
  const akTrait = akRow ? traitByBody.get(akRow.planet) : undefined;
  const akStrength = akRow ? shadbalaByPlanet.get(akRow.planet) : undefined;
  const atmakaraka = akRow
    ? {
        planet: akRow.planet,
        position: akTrait?.formattedPosition,
        house: akTrait?.house,
        nakshatra: akTrait ? `${akTrait.nakshatraName} Pada ${akTrait.nakshatraPada}` : undefined,
        d9: getDivSign("D9", akRow.planet) ?? akTrait?.navamshaD9,
        d10: getDivSign("D10", akRow.planet),
        ...(akStrength ? { shadbalaRank: akStrength.rank } : {}),
      }
    : null;

  const detectedYogaRecords = configIntelligence.detectedYogas;
  const detectedYogas = detectedYogaRecords.map(y => `${y.name} (${y.status})`);

  const ashtakavargaTopSigns = ashtakavarga.available
    ? [...ashtakavarga.sav].sort((a, b) => b.score - a.score).slice(0, 3)
    : [];

  // 8. Interconnected Planetary Configurations
  const allChartBodies = [
    ...chart.movingBodies,
    ...(chart.ascendant ? [{ ...chart.ascendant, name: "Ascendant" }] : []),
    ...(chart.descendant ? [{ ...chart.descendant, name: "Descendant" }] : []),
    ...(chart.midheaven ? [{ ...chart.midheaven, name: "Midheaven" }] : []),
    ...(chart.imumCoeli ? [{ ...chart.imumCoeli, name: "Imum Coeli" }] : []),
    ...(chart.northNode ? [{ ...chart.northNode, name: "North Node" }] : []),
    ...(chart.southNode ? [{ ...chart.southNode, name: "South Node" }] : []),
  ];
  const interconnectedConfigurations: InterconnectedPlanetConfig[] = personaMatrix.map(trait => {
    const body = allChartBodies.find(b => b.name.toLowerCase() === trait.planet.toLowerCase());
    const signIdxFromBody = body ? Math.floor(normalizeLongitude(body.longitude) / 30) : -1;
    const signMatch = trait.formattedPosition.match(
      /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/i
    );
    const signIdxFromText = signMatch
      ? ZODIAC_SIGNS.findIndex(s => s.toLowerCase() === signMatch[1].toLowerCase())
      : -1;
    const signIdx = signIdxFromBody >= 0 ? signIdxFromBody : signIdxFromText >= 0 ? signIdxFromText : 0;
    const sign = ZODIAC_SIGNS[signIdx];
    const pl = placementByBody.get(trait.planet);
    const disp = dispositorByPlanet.get(trait.planet);
    const shadbala = shadbalaByPlanet.get(trait.planet);
    const bhava = bhavaBalaByHouse.get(trait.house);
    const savScore = ashtakavarga.available ? ashtakavarga.sav[signIdx]?.score : undefined;
    const bavScore = ashtakavarga.available
      ? ashtakavarga.bav.find(r => r.planet === trait.planet)?.scores[signIdx]
      : undefined;
    const ruled = ruledMap.get(trait.planet) ?? [];
    const grahaDrishtiHouses = computeGrahaDrishtiHouses(trait.house, trait.planet);
    const rasiDrishtiHouses = computeRasiDrishtiHouses(signIdx, ascSignIdx);

    const yogaLookupName =
      trait.planet === "North Node"
        ? "Rahu"
        : trait.planet === "South Node"
          ? "Ketu"
          : trait.planet;
    const participatingYogas = detectedYogaRecords
      .filter(y => y.involvedBodies.includes(yogaLookupName))
      .map(y => y.name);

    const dashaLordName = yogaLookupName;
    const mahadashaWindows = dasha.lifetimeMahadashas
      .filter(md => md.lord === dashaLordName)
      .map(
        md =>
          `Ages ${md.startAge}–${md.endAge} (${md.start.slice(0, 4)}–${md.end.slice(0, 4)}${md.active ? ", ACTIVE" : ""})`
      );

    return {
      planet: trait.planet,
      position: trait.formattedPosition,
      sign,
      agentHouse: trait.house,
      ...(pl?.godHouse ? { godHouse: pl.godHouse } : {}),
      rulesHouses: ruled,
      dispositorChain: disp
        ? `${disp.domicileLord} (${disp.chainToFinalDispositor.join(" → ")})`
        : SIGN_RULERS_CLASSICAL[sign] ?? "Self",
      reception: disp ? disp.receptionWithLord.replace(/-/g, " ") : "standard",
      nakshatra: trait.nakshatraName,
      pada: trait.nakshatraPada,
      nakshatraDeity: trait.nakshatraDeity,
      ...(pl?.nakshatraRecord?.shakti ? { nakshatraShakti: pl.nakshatraRecord.shakti } : {}),
      manzil: trait.manzilName,
      dignity: `${trait.sovereigntyTier} · ${trait.shadbalaStatus}`,
      ...(shadbala
        ? {
            shadbalaVirupas: Number(shadbala.totalVirupas.toFixed(1)),
            shadbalaAdequacy: Number(shadbala.adequacyRatio.toFixed(2)),
            shadbalaRank: shadbala.rank,
          }
        : {}),
      ...(bhava ? { bhavaBalaRank: bhava.rank } : {}),
      ...(savScore != null ? { savScore } : {}),
      ...(bavScore != null ? { bavScore } : {}),
      grahaDrishtiHouses,
      rasiDrishtiHouses,
      divisionalSigns: {
        D2: getDivSign("D2", trait.planet),
        D3: getDivSign("D3", trait.planet),
        D9: getDivSign("D9", trait.planet) ?? trait.navamshaD9,
        D10: getDivSign("D10", trait.planet),
      },
      participatingYogas,
      westernAspects: trait.activeAspects.slice(0, 5),
      mahadashaWindows,
      ...(karakaByPlanet.get(trait.planet) ? { charaKaraka: karakaByPlanet.get(trait.planet) } : {}),
    };
  });

  // 9. Hellenistic / Hermetic Lots (All 7 with Diurnal/Nocturnal Sect)
  const hellenisticLots: string[] = [];
  const sun = chart.movingBodies.find(b => b.name === "Sun");
  const moon = chart.movingBodies.find(b => b.name === "Moon");
  const venus = chart.movingBodies.find(b => b.name === "Venus");
  const mars = chart.movingBodies.find(b => b.name === "Mars");
  const jupiter = chart.movingBodies.find(b => b.name === "Jupiter");
  if (chart.ascendant && sun && moon) {
    const sunFromAsc = (sun.longitude - chart.ascendant.longitude + 360) % 360;
    const isDay =
      sunFromAsc >= 180 || (typeof sun.house === "number" && sun.house >= 7 && sun.house <= 12);
    const lots = calculateArabicLots({
      ascendant: chart.ascendant.longitude,
      sun: sun.longitude,
      moon: moon.longitude,
      venus: venus?.longitude,
      mars: mars?.longitude,
      jupiter: jupiter?.longitude,
      sect: (isDay ? "day" : "night") as Sect,
    });
    for (const [k, v] of Object.entries(lots)) {
      const lotHouse = Math.floor(normalizeLongitude(v - chart.ascendant.longitude) / 30) + 1;
      hellenisticLots.push(
        `Lot of ${k[0].toUpperCase() + k.slice(1)} (${isDay ? "Day" : "Night"} Sect): ${formatLongitude(v)} in House ${lotHouse}`
      );
    }
  }
  for (const item of dossier.arabicLotsSummary ?? []) {
    const line = `${item.lot.name}: ${item.sign}, House ${item.house} (${item.lot.psychologicalMeaning})`;
    if (!hellenisticLots.some(l => l.toLowerCase().includes(item.lot.name.toLowerCase()))) {
      hellenisticLots.push(line);
    }
  }

  // 10. Active Fixed-Star Configurations across full 30-star catalog (Passive placements segregated & excluded from synthesis)
  const verifiedFixedStars = configIntelligence.verifiedFixedStars;
  const passiveFixedStars = configIntelligence.passiveFixedStars;
  const uniqueFixedStars = verifiedFixedStars.map(
    s =>
      `[${s.emphasisTier.toUpperCase()}] ${s.body} (${s.bodyDisplay}, ${s.bodySign} H${s.bodyHouse}${s.bodyRulesHouses.length ? `, rules H${s.bodyRulesHouses.join(",H")}` : ""}) ${s.contactType} ${s.isRoyalStar ? "Royal Star " : ""}${s.starName} (${s.starDisplay}, orb ${s.orbDeg}°, ${s.ptolemaicNature}; provenance: ${s.provenance})`
  );

  // 11. Current Transits (Phase 4 Repair: STRICTLY GATED on mode !== "natal" AND non-historical profile!)
  const includeTransits = mode !== "natal" && !isHistoricalProfile;
  const currentTransits: string[] = [];
  const transitEvidenceItems = includeTransits
    ? evidencePacket.timingEvidence.filter(e => e.technique === "transit" || /transit/i.test(e.id))
    : [];
  if (includeTransits) {
    for (const transit of chart.transits ?? []) {
      for (const contact of transit.natalContacts ?? []) {
        currentTransits.push(
          `Transiting ${transit.name} (${transit.display}) ${contact.aspect} Natal ${contact.natalName} (orb ${contact.orb.toFixed(2)}°)`
        );
      }
    }
    if (currentTransits.length === 0) {
      for (const te of transitEvidenceItems.slice(0, 8)) {
        currentTransits.push(`${te.subject}: ${te.statement}`);
      }
    }
  }
  const uniqueCurrentTransits = Array.from(new Set(currentTransits)).slice(0, 14);

  // 12. Divisional Summary
  const divisionalSummary = divisionalCharts
    .filter(d => d.division !== "D1")
    .map(d => ({
      division: d.division,
      name: d.name,
      purpose: d.purpose,
      ascendantSign: d.ascendant.sign,
      highlights: d.placements
        .filter(p =>
          ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"].includes(
            p.body
          )
        )
        .map(p => `${p.body}: ${p.sign} H${p.house}`),
    }));

  // 13. Western Archetypal Signals
  const westernArchetypalSignals: string[] = [];
  for (const name of [
    "Sun",
    "Moon",
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
  ]) {
    const t = traitByBody.get(name);
    if (t && t.activeAspects.length > 0) {
      westernArchetypalSignals.push(
        `${name} ${t.formattedPosition} (H${t.house}, ${t.sovereigntyTier}) — Aspects: ${t.activeAspects.slice(0, 4).join("; ")}`
      );
    }
  }
  if (preDetectedConfigs.length > 0) {
    westernArchetypalSignals.push(...preDetectedConfigs);
  }
  if (dossier.arabicPersianSystem?.almutenFiguris) {
    westernArchetypalSignals.push(
      `Almuten Figuris: ${dossier.arabicPersianSystem.almutenFiguris.winnerPlanet} · Firdaria: ${dossier.arabicPersianSystem.firdariaSystem.explanation}`
    );
  }

  // 14. Build Honest 23-Layer Internal Evidence Ledger (5-state status + Arabic vs Chinese separation)
  const allPacketEvidence = [
    ...evidencePacket.westernEvidence,
    ...evidencePacket.vedicEvidence,
    ...evidencePacket.arabicEvidence,
    ...evidencePacket.timingEvidence,
  ];
  const idsMatching = (predicate: (e: (typeof allPacketEvidence)[number]) => boolean) =>
    Array.from(new Set(allPacketEvidence.filter(predicate).map(e => e.id)));

  const matrixLayers: EvidenceLedgerEntry[] = [
    {
      layerKey: "planetary-placements",
      label: "Planetary placements",
      karmicPurpose: "Foundational life circumstances",
      tradition: "cross-tradition",
      status: personaMatrix.length > 0 ? "calculated" : "unavailable",
      examined: personaMatrix.length > 0,
      evidenceCount: personaMatrix.length,
      evidenceIds: Array.from(
        new Set([
          "matrix:planetary-placements",
          ...idsMatching(e => /placement|sign|house/i.test(e.technique)),
        ])
      ),
      note: `${personaMatrix.length} bodies mapped across Agent & God frames (fixed-firmament Equal Houses).`,
    },
    {
      layerKey: "house-lordships",
      label: "House lordships",
      karmicPurpose: "Connections between different areas of life",
      tradition: "vedic",
      status: all12Houses.length === 12 ? "calculated" : "unavailable",
      examined: all12Houses.length === 12,
      evidenceCount: all12Houses.length,
      evidenceIds: ["matrix:house-lordships"],
      note: "All 12 house rulers mapped to their placement houses.",
    },
    {
      layerKey: "entwinement",
      label: "Entwinement",
      karmicPurpose: "How life areas influence one another",
      tradition: "cross-tradition",
      status:
        (dossier.relationalChains?.length ?? 0) + (dossier.dispositorChains?.length ?? 0) > 0
          ? "calculated"
          : "unavailable",
      examined:
        (dossier.relationalChains?.length ?? 0) + (dossier.dispositorChains?.length ?? 0) > 0,
      evidenceCount:
        (dossier.relationalChains?.length ?? 0) +
        (dossier.dispositorChains?.length ?? 0) +
        configIntelligence.rankedConfigurations.length,
      evidenceIds: [
        "matrix:entwinement",
        ...configIntelligence.rankedConfigurations.map(c => c.id),
      ],
      note: `${configIntelligence.rankedConfigurations.length} ranked interconnected configurations, ${dossier.relationalChains?.length ?? 0} relational chains, ${dossier.dispositorChains?.length ?? 0} dispositor chains.`,
    },
    {
      layerKey: "rahu-ketu",
      label: "Rahu and Ketu",
      karmicPurpose: "Karmic direction and release",
      tradition: "vedic",
      status: nodalAxis ? "calculated" : "unavailable",
      examined: Boolean(nodalAxis),
      evidenceCount: nodalAxis ? 2 : 0,
      evidenceIds: ["soul-journey:nodal-axis", "matrix:rahu-ketu"],
      note: nodalAxis
        ? `Ketu ${nodalAxis.ketu.sign} H${nodalAxis.ketu.house} (${nodalAxis.ketu.nakshatra}) → Rahu ${nodalAxis.rahu.sign} H${nodalAxis.rahu.house} (${nodalAxis.rahu.nakshatra}).`
        : "Lunar nodes unavailable.",
    },
    {
      layerKey: "nakshatras-padas",
      label: "Nakshatras and Padas",
      karmicPurpose: "Deeper motivations, gifts and karmic themes",
      tradition: "vedic",
      status: personaMatrix.length > 0 ? "calculated" : "unavailable",
      examined: personaMatrix.length > 0,
      evidenceCount: personaMatrix.length + (nodalAxis ? 2 : 0),
      evidenceIds: Array.from(
        new Set([
          "matrix:nakshatras-padas",
          ...idsMatching(e => /nakshatra/i.test(e.technique)),
        ])
      ),
      note: "27 Nakshatras, 108 Padas, deities, and animating shaktis calculated across all planets & nodes.",
    },
    {
      layerKey: "vimshottari-dasha",
      label: "Vimshottari Dasha",
      karmicPurpose: "Major life chapters",
      tradition: "vedic",
      status: dasha.available ? "calculated" : "unavailable",
      examined: dasha.available,
      evidenceCount: dasha.lifetimeMahadashas.length,
      evidenceIds: dasha.available
        ? dasha.lifetimeMahadashas.map(m => m.evidenceId)
        : ["vedic-dasha-time-uncertain"],
      note: dasha.available
        ? `${dasha.lifetimeMahadashas.length} Mahadasha chapters from ${dasha.birthNakshatra} (${dasha.startingLord})${isHistoricalProfile ? ` capped at historical end date ${endOfLifeDate}` : ""}.`
        : dasha.reason ?? "Withheld due to unknown birth time.",
    },
    {
      layerKey: "antardasha",
      label: "Antardasha",
      karmicPurpose: "Developments within major life chapters",
      tradition: "vedic",
      status: dasha.available ? "calculated" : "unavailable",
      examined: dasha.available,
      evidenceCount: dasha.lifetimeMahadashas.reduce(
        (acc, md) => acc + md.keyAntardashas.length,
        0
      ),
      evidenceIds: dasha.available
        ? dasha.lifetimeMahadashas.flatMap(m => m.keyAntardashas.map(a => a.evidenceId))
        : ["vedic-dasha-time-uncertain"],
      note: dasha.available
        ? `Pivotal Antardashas mapped to natal configurations; standpoint sub-period: ${dasha.currentAntardasha ? `${dasha.currentAntardasha.mahadashaLord}/${dasha.currentAntardasha.antardashaLord}` : "calculated"}.`
        : "Withheld due to unknown birth time.",
    },
    {
      layerKey: "vedic-yogas",
      label: "Vedic Yogas",
      karmicPurpose: "Potential accomplishments, fortune and challenges",
      tradition: "vedic",
      status:
        detectedYogaRecords.length > 0 ? "calculated" : "calculated-no-qualifying-result",
      examined: true,
      evidenceCount: detectedYogaRecords.length,
      evidenceIds: Array.from(
        new Set([
          "matrix:vedic-yogas",
          ...detectedYogaRecords.map(y => `vedic-yoga:${y.yogaId}`),
        ])
      ),
      note:
        detectedYogaRecords.length > 0
          ? `${detectedYogaRecords.length} classical Parashari/BPHS yogas detected (with explicit modification/limitation criteria) + ${charaKarakas.length} Chara Karakas.`
          : `Evaluated full classical yoga ruleset (Raja, Dhana, Parivartana, Saraswati, Mahapurusha, Gaja Kesari, Vipareeta, Budha-Aditya, Chandra-Mangala, Amala, Lakshmi, Neecha Bhanga, Nodal amplification); 0 met qualifying criteria on this chart.`,
    },
    {
      layerKey: "dharma-houses",
      label: "Dharma houses (1, 5, 9)",
      karmicPurpose: "Purpose and rightful direction",
      tradition: "vedic",
      status: "calculated",
      examined: true,
      evidenceCount: dharmaHouses.length,
      evidenceIds: ["soul-journey:dharma-trikona", "matrix:dharma-houses"],
      note: dharmaHouses
        .map(h => `H${h.house} ${h.sign} (Lord ${h.ruler}→H${h.rulerHouse ?? "?"})`)
        .join(" · "),
    },
    {
      layerKey: "artha-houses",
      label: "Artha houses (2, 6, 10)",
      karmicPurpose: "Material development, vocation and wealth",
      tradition: "vedic",
      status: "calculated",
      examined: true,
      evidenceCount: arthaHouses.length,
      evidenceIds: ["soul-journey:karma-house", "matrix:artha-houses"],
      note: arthaHouses
        .map(h => `H${h.house} ${h.sign} (Lord ${h.ruler}→H${h.rulerHouse ?? "?"})`)
        .join(" · "),
    },
    {
      layerKey: "kama-houses",
      label: "Kama houses (3, 7, 11)",
      karmicPurpose: "Desires, relationships and fulfillment",
      tradition: "vedic",
      status: "calculated",
      examined: true,
      evidenceCount: kamaHouses.length,
      evidenceIds: ["matrix:kama-houses"],
      note: kamaHouses
        .map(h => `H${h.house} ${h.sign} (Lord ${h.ruler}→H${h.rulerHouse ?? "?"})`)
        .join(" · "),
    },
    {
      layerKey: "moksha-houses",
      label: "Moksha houses (4, 8, 12)",
      karmicPurpose: "Liberation and spiritual development",
      tradition: "vedic",
      status: "calculated",
      examined: true,
      evidenceCount: mokshaHouses.length,
      evidenceIds: ["matrix:moksha-houses"],
      note: mokshaHouses
        .map(h => `H${h.house} ${h.sign} (Lord ${h.ruler}→H${h.rulerHouse ?? "?"})`)
        .join(" · "),
    },
    {
      layerKey: "shadbala",
      label: "Shadbala",
      karmicPurpose: "Planetary strength",
      tradition: "vedic",
      status: vedicStrength ? "calculated" : strengthFailed ? "failed" : "unavailable",
      examined: Boolean(vedicStrength),
      evidenceCount: vedicStrength?.planets.length ?? 0,
      evidenceIds: vedicStrength ? ["matrix:shadbala"] : [],
      note: vedicStrength
        ? `BPHS six-fold strength calculated for 7 classical grahas (strongest: ${[...vedicStrength.planets].sort((a, b) => a.rank - b.rank)[0]?.body}; weakest: ${[...vedicStrength.planets].sort((a, b) => b.rank - a.rank)[0]?.body}).`
        : strengthError ?? "Unavailable.",
    },
    {
      layerKey: "bhava-bala",
      label: "Bhava Bala",
      karmicPurpose: "House strength",
      tradition: "vedic",
      status: vedicStrength ? "calculated" : strengthFailed ? "failed" : "unavailable",
      examined: Boolean(vedicStrength),
      evidenceCount: vedicStrength?.houses.length ?? 0,
      evidenceIds: vedicStrength ? ["matrix:bhava-bala"] : [],
      note: vedicStrength
        ? `BPHS house strength across 12 bhavas (#1 strongest: House ${[...vedicStrength.houses].sort((a, b) => a.rank - b.rank)[0]?.house}; #12 weakest: House ${[...vedicStrength.houses].sort((a, b) => b.rank - a.rank)[0]?.house}).`
        : strengthError ?? "Unavailable.",
    },
    {
      layerKey: "ashtakavarga",
      label: "Ashtakavarga",
      karmicPurpose: "Relative support across life areas",
      tradition: "vedic",
      status: ashtakavarga.available ? "calculated" : "unavailable",
      examined: ashtakavarga.available,
      evidenceCount: ashtakavarga.available ? 12 : 0,
      evidenceIds: ashtakavarga.available ? [ashtakavarga.evidenceId, "matrix:ashtakavarga"] : [],
      note: ashtakavarga.available
        ? `Parashari BAV/SAV checksum 337 bindus; highest SAV in ${ashtakavargaTopSigns.map(s => `${s.sign} (${s.score})`).join(", ")}.`
        : "Requires calculated Ascendant/Lagna.",
    },
    {
      layerKey: "graha-rasi-drishti",
      label: "Graha and Rasi Drishti",
      karmicPurpose: "Interconnected planetary and sign influences",
      tradition: "vedic",
      status: interconnectedConfigurations.length > 0 ? "calculated" : "unavailable",
      examined: interconnectedConfigurations.length > 0,
      evidenceCount: interconnectedConfigurations.length,
      evidenceIds: ["matrix:graha-rasi-drishti"],
      note: "Both Parashari planetary aspects (Mars 4/8, Jupiter 5/9, Saturn 3/10) and Jaimini Rasi sign aspects computed.",
    },
    {
      layerKey: "dignities-receptions",
      label: "Dignities and receptions",
      karmicPurpose: "Capacity to manifest potential",
      tradition: "cross-tradition",
      status: personaMatrix.length > 0 ? "calculated" : "unavailable",
      examined: personaMatrix.length > 0,
      evidenceCount: personaMatrix.length,
      evidenceIds: Array.from(
        new Set([
          "matrix:dignities-receptions",
          ...idsMatching(e => /dignit|sect|reception/i.test(e.technique)),
        ])
      ),
      note: "Essential dignity, diurnal/nocturnal sect, dispositor hospitality, and mutual receptions evaluated.",
    },
    {
      layerKey: "divisional-charts",
      label: "Divisional charts (D2, D3, D9, D10)",
      karmicPurpose: "Specialized dimensions of destiny",
      tradition: "vedic",
      status:
        divisionalSummary.length > 0
          ? "calculated"
          : divisionalFailed
            ? "failed"
            : "unavailable",
      examined: divisionalSummary.length > 0,
      evidenceCount: divisionalSummary.length,
      evidenceIds: divisionalSummary.length > 0 ? ["matrix:divisional-charts"] : [],
      note:
        divisionalSummary.length > 0
          ? "D2 Hora (wealth), D3 Drekkana (courage), D9 Navamsha (dharma/marriage), and D10 Dashamsha (vocation) derived from natal D1."
          : divisionalError ?? "Unavailable without birth Ascendant.",
    },
    {
      layerKey: "arabic-manazil",
      label: "Arabic Manazil (28 Lunar Stations)",
      karmicPurpose: "Additional traditional lunar-station witnesses",
      tradition: "arabic-persian",
      status: personaMatrix.length > 0 ? "calculated" : "unavailable",
      examined: personaMatrix.length > 0,
      evidenceCount: personaMatrix.length,
      evidenceIds: Array.from(
        new Set([
          "matrix:arabic-manazil",
          ...idsMatching(e => /manzil/i.test(e.technique)),
        ])
      ),
      note: "28 Arabic Manazil calculated deterministically per natal planet in the fixed-firmament frame.",
    },
    {
      layerKey: "chinese-xiu-mansions",
      label: "Chinese Xiu Mansions (28 Lunar Lodges)",
      karmicPurpose: "Custom lunar-lodge imagery reconciled with the natal planets and other methods",
      tradition: "chinese",
      status: xiuPlacements.length ? "calculated" : "unavailable",
      examined: xiuPlacements.length > 0,
      evidenceCount: xiuPlacements.length,
      evidenceIds: ["matrix:chinese-xiu-mansions", ...xiuPlacements.map(p => p.evidenceId)],
      note: "Custom proportional Han-width projection, Jiao/Spica at 180°. Historical equatorial boundaries and historical personal predictions are not asserted.",
    },
    {
      layerKey: "hellenistic-lots",
      label: "Hellenistic Lots",
      karmicPurpose: "Fortune, purpose and worldly circumstances",
      tradition: "hellenistic",
      status: hellenisticLots.length > 0 ? "calculated" : "unavailable",
      examined: hellenisticLots.length > 0,
      evidenceCount: hellenisticLots.length,
      evidenceIds: Array.from(
        new Set([
          "matrix:hellenistic-lots",
          ...idsMatching(e => /lot/i.test(e.technique)),
        ])
      ),
      note:
        hellenisticLots.length > 0
          ? `${hellenisticLots.length} sect-reversed Hermetic & Hellenistic Lots (Fortune, Spirit, Eros, Necessity, Courage, Victory, Nemesis).`
          : "Requires birth Ascendant.",
    },
    {
      layerKey: "fixed-stars",
      label: "Fixed stars",
      karmicPurpose: "Active planetary fixed-star configurations (activation determines inclusion; corroboration determines emphasis)",
      tradition: "hellenistic",
      status:
        verifiedFixedStars.length > 0 ? "calculated" : "calculated-no-qualifying-result",
      examined: true,
      evidenceCount: verifiedFixedStars.length,
      evidenceIds: Array.from(
        new Set(["matrix:fixed-stars", ...verifiedFixedStars.map(s => s.evidenceId)])
      ),
      note:
        verifiedFixedStars.length > 0
          ? `${verifiedFixedStars.length} Active Fixed-Star Planetary Configurations across the 30-star catalog (${passiveFixedStars.length} passive placements excluded from synthesis): ${verifiedFixedStars.map(s => `${s.body} ${s.contactType} ${s.starName} (${s.orbDeg}°)`).join(", ")}.`
          : `Evaluated all 30 canonical fixed stars across all 5 major aspects against natal planets (Royal Stars 5°, other stars 2°); 0 active planetary configurations (${passiveFixedStars.length} passive house placements excluded from synthesis).`,
    },
    {
      layerKey: "current-transits",
      label: "Current transits",
      karmicPurpose: "Present activation of natal potential (separated from permanent destiny)",
      tradition: "cross-tradition",
      status: !includeTransits
        ? "unavailable"
        : uniqueCurrentTransits.length > 0
          ? "calculated"
          : "calculated-no-qualifying-result",
      examined: includeTransits,
      evidenceCount: uniqueCurrentTransits.length,
      evidenceIds: includeTransits
        ? Array.from(
            new Set([
              "matrix:current-transits",
              ...transitEvidenceItems.map(e => e.id),
            ])
          )
        : [],
      note: !includeTransits
        ? isHistoricalProfile
          ? `Excluded for historical profile (end-of-life date ${endOfLifeDate}): live present-day transits are not applied to deceased profiles.`
          : "Excluded in natal-only mode so permanent birth-chart blueprint stays strictly separated from live transits."
        : uniqueCurrentTransits.length > 0
          ? `${uniqueCurrentTransits.length} active transit-to-natal contacts evaluated strictly as Part B current timing.`
          : `Evaluated live transits at ${dasha.asOfDate}; 0 contacts fell within tight orb.`,
    },
  ];

  // Collect all valid evidence IDs from the matrix + config intelligence + placement pipeline
  const extraEvidenceIds = Array.from(
    new Set([
      ...dasha.evidenceIds,
      "soul-journey:nodal-axis",
      "soul-journey:dharma-trikona",
      "soul-journey:karma-house",
      "soul-journey:western-archetypal",
      ...configIntelligence.rankedConfigurations.map(c => c.id),
      ...configIntelligence.contradictionsAndMitigations.map(c => c.id),
      ...configIntelligence.compensationIntelligence.evidenceIds,
      ...verifiedFixedStars.map(s => s.evidenceId),
      ...detectedYogaRecords.map(y => `vedic-yoga:${y.yogaId}`),
      ...matrixLayers.flatMap(l => l.evidenceIds),
      ...pipelineMethodSummary.flatMap(m => m.evidenceIds),
      ...allPacketEvidence.map(e => e.id),
    ])
  );

  // Format concise, lossless, high-signal authoritative evidence packet (~20-28k chars total — ZERO duplication, ZERO truncation!)
  const formatInterconnectedConfig = (c: InterconnectedPlanetConfig) => {
    const shadbalaStr =
      c.shadbalaVirupas != null
        ? `Shadbala ${c.shadbalaVirupas}v (${c.shadbalaAdequacy}x, #${c.shadbalaRank}/7)`
        : "Outer/Point";
    const bhavaStr = c.bhavaBalaRank != null ? `BB #${c.bhavaBalaRank}/12` : "";
    const avStr =
      c.savScore != null ? `SAV ${c.savScore}${c.bavScore != null ? `/BAV ${c.bavScore}` : ""}` : "";
    const divStr = [
      c.divisionalSigns.D2 ? `D2 ${c.divisionalSigns.D2}` : "",
      c.divisionalSigns.D3 ? `D3 ${c.divisionalSigns.D3}` : "",
      c.divisionalSigns.D9 ? `D9 ${c.divisionalSigns.D9}` : "",
      c.divisionalSigns.D10 ? `D10 ${c.divisionalSigns.D10}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    return [
      `- **${c.planet}**${c.charaKaraka ? ` [${c.charaKaraka}]` : ""}: ${c.position} | Agent H${c.agentHouse}${c.godHouse ? ` (God H${c.godHouse})` : ""} | Rules ${c.rulesHouses.length ? `H${c.rulesHouses.join(",H")}` : "none"} | Host: ${c.dispositorChain} (${c.reception}) | ${c.nakshatra} P${c.pada} (${c.nakshatraDeity}${c.nakshatraShakti ? `; ${c.nakshatraShakti}` : ""}) | Manzil: ${c.manzil}`,
      `  Strength: ${c.dignity} | ${shadbalaStr}${bhavaStr ? ` | ${bhavaStr}` : ""}${avStr ? ` | ${avStr}` : ""} | Graha→H${c.grahaDrishtiHouses.join(",H")} | Rasi→H${c.rasiDrishtiHouses.join(",H")}${divStr ? ` | ${divStr}` : ""}`,
      ...(c.participatingYogas.length ? [`  Yogas: ${c.participatingYogas.join("; ")}`] : []),
      ...(c.westernAspects.length ? [`  Aspects: ${c.westernAspects.join("; ")}`] : []),
      ...(c.mahadashaWindows.length ? [`  Mahadasha: ${c.mahadashaWindows.join(" | ")}`] : []),
    ].join("\n");
  };

  const formatHouseRow = (h: SoulJourneyHouseProfile) =>
    `- H${h.house} (${h.sign}) | Lord ${h.ruler}→H${h.rulerHouse ?? "?"} | Occupants: ${h.occupants.length ? h.occupants.join(", ") : "none"}${h.bhavaBalaVirupas != null ? ` | BB ${h.bhavaBalaVirupas}v (#${h.bhavaBalaRank}/12, ${h.bhavaBalaSupport})` : ""}${h.savScore != null ? ` | SAV ${h.savScore}` : ""}`;

  const corePortraitSnapshot = [
    chart.ascendant
      ? `- Ascendant (How the world immediately feels you): ${chart.ascendant.display} (House 1)`
      : null,
    ...interconnectedConfigurations.map(
      c =>
        `- ${c.planet} in ${c.sign} (${c.position}), House ${c.agentHouse}${c.rulesHouses.length ? ` (rules H${c.rulesHouses.join(",H")})` : ""}${c.westernAspects.length ? ` | Aspects: ${c.westernAspects.slice(0, 4).join("; ")}` : ""}`
    ),
  ].filter((x): x is string => Boolean(x));

  const markdown = [
    `# PART 0 — DETERMINISTIC CONFIGURATION INTELLIGENCE (LEAD YOUR INTERPRETATION WITH THESE RANKED FINDINGS)`,
    `Birth: ${chart.input.date} ${chart.input.time ?? "(time unknown)"} · ${chart.input.location} (${chart.input.timezone})`,
    `Evaluation Date: ${configIntelligence.evaluationDate}${isHistoricalProfile ? ` · HISTORICAL PROFILE (recorded end-of-life date: ${endOfLifeDate}; do NOT fabricate ongoing present-day living experiences past this date, and NEVER infer death dates from astrology)` : ""}`,
    ...configIntelligence.consistencyAuditNotes.map(n => `- [Audit] ${n}`),
    ``,
    `## 00. CORE HUMAN PORTRAIT SNAPSHOT (READ THIS FIRST — ACTUAL PLANETS, SIGNS, HOUSES & TIGHT ASPECTS)`,
    ...corePortraitSnapshot,
    ``,
    `## 0A. RANKED INTERCONNECTED CONFIGURATIONS (STRONGEST FIRST — INDEPENDENT WITNESS AXES DEDUPLICATED)`,
    ...configIntelligence.rankedConfigurations.map(
      cfg =>
        `${cfg.rank}. [${cfg.id}] **${cfg.title}** (Score ${cfg.score} | ${cfg.independentWitnessAxes.length} independent axes: ${cfg.independentWitnessAxes.join(", ")})\n` +
        `   Summary: ${cfg.summary}\n` +
        (cfg.divisionalCorroboration.length
          ? `   Divisional Corroboration: ${cfg.divisionalCorroboration.join(" | ")}\n`
          : "") +
        `   Limitations/Mitigations: ${cfg.limitationsAndMitigations.join(" | ")}\n` +
        `   Calibration Guardrail: ${cfg.strengthVsOutcomeNote}`
    ),
    ``,
    `## 0B. DOMINANT VS. WEAKEST HOUSES & PLANETS (CHART-RELATIVE POLARITIES)`,
    `- Top 3 Dominant Houses: ${configIntelligence.dominantHouses.slice(0, 3).map(h => h.callout).join(" | ")}`,
    ...(configIntelligence.weakestHouse
      ? [`- Weakest / Most Drained House: ${configIntelligence.weakestHouse.callout}`]
      : []),
    `- Top 4 Dominant Planets: ${configIntelligence.dominantPlanets.slice(0, 4).map(p => p.callout).join(" | ")}`,
    ...(configIntelligence.weakestClassicalPlanet
      ? [`- Weakest Classical Planet: ${configIntelligence.weakestClassicalPlanet.callout}`]
      : []),
    ``,
    `## 0C. MAJOR CONTRADICTIONS & MITIGATING TESTIMONY (MUST BALANCE PEAK STRENGTHS)`,
    ...configIntelligence.contradictionsAndMitigations.map(
      t =>
        `- [${t.id}] **${t.title}**: Strong Pole: ${t.strongPole} VS. Limiting Pole: ${t.limitingPole} — Guardrail: ${t.interpretiveGuardrail}`
    ),
    ``,
    `---`,
    `# PART A — PERMANENT BIRTH-CHART ARCHITECTURE (COMPLETE NATAL EVIDENCE MATRIX)`,
    ``,
    formatGenesisPlacementKnowledge(dossier),
    ``,
    `## A1. INTERCONNECTED PLANETARY CONFIGURATIONS`,
    ...interconnectedConfigurations.map(formatInterconnectedConfig),
    ``,
    `## A2. RAHU & KETU NODAL KARMIC AXIS [soul-journey:nodal-axis, matrix:rahu-ketu]`,
    ...(nodalAxis
      ? [
          `- **Ketu (Release / Past Mastery)**: ${nodalAxis.ketu.position} (${nodalAxis.ketu.sign}), Agent H${nodalAxis.ketu.house}${nodalAxis.ketu.godHouse ? ` [God H${nodalAxis.ketu.godHouse}]` : ""}, ${nodalAxis.ketu.nakshatra} P${nodalAxis.ketu.pada} | Host ${nodalAxis.ketu.dispositor} in H${nodalAxis.ketu.dispositorHouse ?? "?"} | Rasi Drishti → H${nodalAxis.ketu.rasiDrishtiHouses.join(",H")}`,
          `- **Rahu (Destiny Frontier / Evolve Toward)**: ${nodalAxis.rahu.position} (${nodalAxis.rahu.sign}), Agent H${nodalAxis.rahu.house}${nodalAxis.rahu.godHouse ? ` [God H${nodalAxis.rahu.godHouse}]` : ""}, ${nodalAxis.rahu.nakshatra} P${nodalAxis.rahu.pada} | Host ${nodalAxis.rahu.dispositor} in H${nodalAxis.rahu.dispositorHouse ?? "?"} | Rasi Drishti → H${nodalAxis.rahu.rasiDrishtiHouses.join(",H")}`,
        ]
      : [`- Nodal positions unavailable.`]),
    ``,
    `## A3. ALL FOUR PURUSHARTHA HOUSE TRIADS`,
    `### Dharma (1, 5, 9) [matrix:dharma-houses]`,
    ...dharmaHouses.map(formatHouseRow),
    `### Artha (2, 6, 10) [matrix:artha-houses]`,
    ...arthaHouses.map(formatHouseRow),
    `### Kama (3, 7, 11) [matrix:kama-houses]`,
    ...kamaHouses.map(formatHouseRow),
    `### Moksha (4, 8, 12) [matrix:moksha-houses]`,
    ...mokshaHouses.map(formatHouseRow),
    ``,
    `## A4. CHARA KARAKAS & DETECTED CLASSICAL VEDIC YOGAS [matrix:vedic-yogas]`,
    ...(atmakaraka
      ? [
          `- **Atmakaraka (AK)**: ${atmakaraka.planet} (${atmakaraka.position ?? ""}, H${atmakaraka.house ?? "?"}, ${atmakaraka.nakshatra ?? ""}, D9 ${atmakaraka.d9 ?? "N/A"}, D10 ${atmakaraka.d10 ?? "N/A"}${atmakaraka.shadbalaRank ? `, Shadbala #${atmakaraka.shadbalaRank}/7` : ""})${amkRow ? ` | **Amatyakaraka (AmK)**: ${amkRow.planet}` : ""}${dkRow ? ` | **Darakaraka (DK)**: ${dkRow.planet}` : ""}`,
        ]
      : []),
    ...(detectedYogaRecords.length
      ? detectedYogaRecords.map(
          y =>
            `- [vedic-yoga:${y.yogaId}] **${y.name}** (${y.status}): ${y.classicalExplanation} Human meaning: ${y.humanRealitySynthesis} Limitation/Modification: ${y.cancellationOrModificationNote}`
        )
      : [`- Evaluated classical Vedic yoga ruleset: 0 qualifying yogas formed on this chart.`]),
    ``,
    `## A5. DIVISIONAL CHARTS (D2 · D3 · D9 · D10) [matrix:divisional-charts]`,
    ...(divisionalSummary.length
      ? divisionalSummary.map(
          d =>
            `- **${d.division} ${d.name}** (${d.purpose}) — Lagna ${d.ascendantSign} | ${d.highlights.join(", ")}`
        )
      : [`- ${divisionalError ?? "Divisional charts unavailable without birth Ascendant."}`]),
    ``,
    `## A6. HELLENISTIC LOTS, ACTIVE FIXED-STAR CONFIGURATIONS & LUNAR MANSIONS`,
    ...(hellenisticLots.length
      ? [`### Hellenistic Lots [matrix:hellenistic-lots]`, ...hellenisticLots.map(l => `- ${l}`)]
      : [`- Hellenistic Lots unavailable without birth Ascendant.`]),
    ...(verifiedFixedStars.length
      ? [
          `### Active Fixed-Star Planetary Configurations — DOMAIN-GROUPED SYNTHESIS PLAN (ALL 30 CANONICAL STARS · MAJOR ASPECTS ONLY) [matrix:fixed-stars]`,
          formatFixedStarSynthesisPlanForPrompt(
            configIntelligence.fixedStarSynthesisPlan,
            passiveFixedStars,
            { includeSoulJourneyMapping: true }
          ),
        ]
      : [
          `- Fixed Stars [matrix:fixed-stars]: Evaluated all 30 canonical fixed stars across all 5 major aspects against natal planets; 0 Active Fixed-Star Configurations formed (${passiveFixedStars.length} passive placements excluded from synthesis).`,
        ]),
    `- **Arabic Manazil** [matrix:arabic-manazil]: Calculated per planet above.`,
    `- **Chinese Xiu Mansions** [matrix:chinese-xiu-mansions]: Custom proportional Han-width projection, Jiao/Spica at 180°; use named imagery symbolically and reconcile with other methods, not as verified historical natal doctrine.`,
    ...xiuPlacements.map(p => `  - [${p.evidenceId}] ${p.body}: ${p.longitude.toFixed(2)}° · ${p.mansion} ${p.canon.hanzi} · ${p.canon.quadrant.replace(/_/g, " ")} · ${p.determinativeStar}`),
    ``,
    `## A7. CHRONOLOGICAL VIMSHOTTARI DASHA → NATAL CONFIGURATION ACTIVATION MAP`,
    ...(dasha.available && configIntelligence.dashaConfigurationMap.length > 0
      ? [
          `- Birth Nakshatra: ${dasha.birthNakshatra} · Starting Lord: ${dasha.startingLord} (Balance at birth: ${dasha.balanceYears} yrs)`,
          ...configIntelligence.dashaConfigurationMap.map(md => {
            const adSummary = md.pivotalAntardashas
              .map(
                ad =>
                  `${ad.lord} (${ad.startYear}–${ad.endYear}, ages ${ad.startAge}–${ad.endAge}${ad.activeAtEvaluationDate ? ", ACTIVE" : ""}: ${ad.whyPivotal}) [${ad.evidenceId}]`
              )
              .join("; ");
            return [
              `- [${md.evidenceId}] **${md.lord} Mahadasha** — Ages ${md.startAge}–${md.endAge} (${md.startYear}–${md.endYear} · ${md.lifeStageLabel})${md.activeAtEvaluationDate ? " [ACTIVE AT EVALUATION DATE]" : ""}`,
              `  Natal Engine: ${md.natalSummary}`,
              ...(md.activatedConfigurationTitles.length
                ? [`  Activates Ranked Configurations: ${md.activatedConfigurationTitles.join(" | ")}`]
                : []),
              ...(adSummary ? [`  Pivotal Antardashas: ${adSummary}`] : []),
            ].join("\n");
          }),
        ]
      : [
          `- [vedic-dasha-time-uncertain] ${dasha.timingGap ?? "Exact Vimshottari Dasha dates withheld because birth time is unknown."}`,
          `- Do NOT fabricate calendar years or ages; record this limitation in "gaps" and frame Chapter 5 developmentally.`,
        ]),
    ``,
    `## A8. DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION (LO SHU, WU XING & CROSS-METHOD COMPENSATION)`,
    configIntelligence.compensationIntelligence.formattedMarkdown,
    ``,
    `---`,
    `# PART B — ${isHistoricalProfile ? "CLOSING RECORDED CHAPTER (HISTORICAL PROFILE)" : "EVALUATION-DATE STANDPOINT (SEPARATED FROM PERMANENT BLUEPRINT)"}`,
    `Age at evaluation (completed years, from supplied birth date): ${Math.max(0, Math.floor((effectiveAsOf.getTime() - Date.parse(chart.utc)) / (365.25 * 86_400_000)))}. Interpret the current period in that developmental context.`,
    `Evaluation Date: ${dasha.asOfDate} (Scope: ${mode.toUpperCase()}${isHistoricalProfile ? `, Historical End-of-Life Date: ${endOfLifeDate}` : ""})`,
    ...(dasha.available && dasha.currentMahadasha
      ? [
          `- ${isHistoricalProfile ? "Closing" : "Active"} Mahadasha: **${dasha.currentMahadasha.lord}** (${dasha.currentMahadasha.start} to ${dasha.currentMahadasha.end}) [${dasha.currentMahadasha.evidenceId}]`,
          ...(dasha.currentAntardasha
            ? [
                `- ${isHistoricalProfile ? "Closing" : "Active"} Antardasha: **${dasha.currentAntardasha.mahadashaLord}/${dasha.currentAntardasha.antardashaLord}** (${dasha.currentAntardasha.start} to ${dasha.currentAntardasha.end}) [${dasha.currentAntardasha.evidenceId}]`,
              ]
            : []),
          ...(dasha.nextMahadasha
            ? [
                `- Next Mahadasha Shift: **${dasha.nextMahadasha.lord}** starting ${dasha.nextMahadasha.start} [${dasha.nextMahadasha.evidenceId}]`,
              ]
            : []),
        ]
      : [`- Exact standpoint Dasha withheld: ${dasha.reason ?? "birth time unknown"}.`]),
    ...(includeTransits
      ? [
          `### Active Transits at ${dasha.asOfDate} [matrix:current-transits]`,
          ...(uniqueCurrentTransits.length
            ? uniqueCurrentTransits.map(t => `- ${t}`)
            : [`- Evaluated transits at ${dasha.asOfDate}; 0 contacts within orb.`]),
        ]
      : [
          `### Transits Status`,
          isHistoricalProfile
            ? `- Live present-day transits intentionally omitted because historical endOfLifeDate (${endOfLifeDate}) was provided.`
            : `- Live transits intentionally excluded in NATAL scope so permanent blueprint and Dasha standpoint remain uncontaminated by current sky transits.`,
        ]),
  ].join("\n");

  const calculatedCount = matrixLayers.filter(l => l.status === "calculated").length;
  const calculatedNoResultCount = matrixLayers.filter(
    l => l.status === "calculated-no-qualifying-result"
  ).length;
  const referenceOnlyCount = matrixLayers.filter(l => l.status === "reference-only").length;
  const unavailableCount = matrixLayers.filter(l => l.status === "unavailable").length;
  const failedCount = matrixLayers.filter(l => l.status === "failed").length;
  const suppliedCount = calculatedCount + calculatedNoResultCount;
  const examinedCount = matrixLayers.filter(l => l.examined).length;
  const layersIncluded = matrixLayers
    .filter(l => l.status === "calculated" || l.status === "calculated-no-qualifying-result")
    .map(l => l.label);

  return {
    markdown,
    anchors: {
      dasha,
      nodalAxis,
      dharmaHouses,
      arthaHouses,
      kamaHouses,
      mokshaHouses,
      karmaHouses,
      interconnectedConfigurations,
      configurationIntelligence: configIntelligence,
      compensationIntelligence: configIntelligence.compensationIntelligence,
      atmakaraka,
      ...(amkRow ? { amatyakaraka: amkRow.planet } : {}),
      ...(dkRow ? { darakaraka: dkRow.planet } : {}),
      detectedYogas,
      ashtakavargaTopSigns,
      divisionalSummary,
      fixedStarContacts: uniqueFixedStars,
      verifiedFixedStars,
      passiveFixedStars,
      hellenisticLots,
      currentTransits: uniqueCurrentTransits,
      westernArchetypalSignals,
      layersIncluded,
    },
    evidenceLedger: {
      totalMatrixLayers: matrixLayers.length,
      suppliedCount,
      calculatedCount,
      calculatedNoResultCount,
      examinedCount,
      referenceOnlyCount,
      unavailableCount,
      failedCount,
      matrixLayers,
      placementPipelineMethods: pipelineMethodSummary.map(
        ({ method, label, status, evidenceCount }) => ({
          method,
          label,
          status,
          evidenceCount,
        })
      ),
      convergences: configIntelligence.rankedConfigurations
        .slice(0, 6)
        .map(c => `${c.title} (${c.independentWitnessAxes.length} independent axes)`),
      contradictions: configIntelligence.contradictionsAndMitigations.map(
        t => `${t.title}: ${t.strongPole} vs. ${t.limitingPole}`
      ),
    },
    extraEvidenceIds,
  };
}

const DEFAULT_SECTIONS: Array<{
  id: SoulJourneyPillar;
  level: SoulJourneyLevel;
  levelLabel: string;
  pillar: SoulJourneyPillar;
  pillarLabel: string;
  defaultLayers: string[];
}> = [
  {
    id: "foundational-karma",
    level: "carrying",
    levelLabel: "Part 1 · What You Came Into This Life Carrying",
    pillar: "foundational-karma",
    pillarLabel: "What You Were Born Carrying: Gifts & Hard Lessons",
    defaultLayers: [
      "planetary-placements",
      "house-lordships",
      "entwinement",
      "rahu-ketu",
      "nakshatras-padas",
      "shadbala",
      "bhava-bala",
      "dignities-receptions",
    ],
  },
  {
    id: "dharma-and-destiny",
    level: "developing",
    levelLabel: "Part 2 · What Your Life Is Growing Toward",
    pillar: "dharma-and-destiny",
    pillarLabel: "Your Purpose, Calling & Direction",
    defaultLayers: [
      "dharma-houses",
      "rahu-ketu",
      "vedic-yogas",
      "divisional-charts",
      "hellenistic-lots",
      "fixed-stars",
    ],
  },
  {
    id: "artha-karma-mastery",
    level: "developing",
    levelLabel: "Part 2 · What Your Life Is Growing Toward",
    pillar: "artha-karma-mastery",
    pillarLabel: "Work, Money, Skills & What You Build",
    defaultLayers: [
      "artha-houses",
      "house-lordships",
      "entwinement",
      "ashtakavarga",
      "divisional-charts",
      "shadbala",
    ],
  },
  {
    id: "kama-moksha-legacy",
    level: "developing",
    levelLabel: "Part 2 · What Your Life Is Growing Toward",
    pillar: "kama-moksha-legacy",
    pillarLabel: "Love, People, Letting Go & What You Leave Behind",
    defaultLayers: [
      "kama-houses",
      "moksha-houses",
      "graha-rasi-drishti",
      "divisional-charts",
      "arabic-manazil",
    ],
  },
  {
    id: "lifetime-dasha-arc",
    level: "activation",
    levelLabel: "Part 3 · Your Life Chapters & Where You Stand Now",
    pillar: "lifetime-dasha-arc",
    pillarLabel: "How Your Life Unfolds Across the Years",
    defaultLayers: [
      "vimshottari-dasha",
      "antardasha",
      "house-lordships",
      "graha-rasi-drishti",
      "vedic-yogas",
    ],
  },
  {
    id: "current-activation",
    level: "activation",
    levelLabel: "Part 3 · Your Life Chapters & Where You Stand Now",
    pillar: "current-activation",
    pillarLabel: "Where You Stand Right Now",
    defaultLayers: ["vimshottari-dasha", "antardasha", "ashtakavarga"],
  },
];

const VALID_PILLARS = new Set<SoulJourneyPillar>(DEFAULT_SECTIONS.map(s => s.pillar));

const BANNED_KILL_LIST_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "a sharp, probing mind", regex: /\ba\s+sharp,?\s+probing\s+mind\b/i },
  { label: "surface-level", regex: /\bsurface[- ]level\b/i },
  { label: "deeply invested in your convictions", regex: /\bdeeply\s+invested\s+in\s+your\s+convictions\b/i },
  { label: "naming the unspoken", regex: /\bnaming\s+the\s+unspoken\b/i },
  { label: "quiet strength", regex: /\bquiet\s+strength\b/i },
  { label: "complex inner world", regex: /\bcomplex\s+inner\s+world\b/i },
  { label: "rare intensity", regex: /\brare\s+intensity\b/i },
  { label: "natural magnetism", regex: /\bnatural\s+magnetism\b/i },
  { label: "probing motives", regex: /\bprobing\s+motives\b/i },
  { label: "unspoken dynamics", regex: /\bunspoken\s+dynamics\b/i },
  { label: "crucible", regex: /\bcrucible\b/i },
];

const TEXTBOOK_RESTATEMENT_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "textbook house definition",
    regex: /\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|\d+(?:st|nd|rd|th))\s+house\s+(?:governs|represents|rules|signifies)\b/i,
  },
  {
    label: "meta astrological framing",
    regex: /\b(?:in\s+vedic\s+astrology|according\s+to\s+(?:your\s+)?(?:birth\s+)?chart|astrologically\s+speaking)\b/i,
  },
  {
    label: "leaked technical jargon",
    regex: /\b(?:Mahadasha|Antardasha|Pratyantardasha|Nakshatra|Ashtakavarga|Shadbala|Bhava\s+Bala|Atmakaraka|Amatyakaraka|Darakaraka|Parivartana|Saraswati\s+Yoga|Raja\s+Yoga|Dhana\s+Yoga|Navamsha|Dashamsha|Rasi\s+Drishti|Graha\s+Drishti|Purushartha|Dharma\s+Trikona|Artha\s+Trikona|Kama\s+Trikona|Moksha\s+Trikona|Dispositor|Significator)\b/i,
  },
];

/**
 * Phase 5 Deterministic Acceptance Validator (verificationType: "deterministic").
 * Enforces:
 * - Zero [object Object] corruption anywhere
 * - Zero automatic kill-list clichés in reader-facing prose
 * - Zero textbook house/planet definition restatements or astrological jargon leaks
 * - Chronological calendar years / age ranges present in Chapter 5 when birth time is known
 * - Historical endOfLifeDate respected (no fabricated living future years past endOfLifeDate)
 * - Full 6-chapter 3-level completeness
 */
export function validateSoulJourneyDraft(
  parsed: ReturnType<typeof parseSoulJourneyResponse>,
  rawJsonText: string,
  context: {
    dashaAvailable: boolean;
    isHistoricalProfile: boolean;
    endOfLifeDate?: string;
    fixedStarSynthesisPlan?: FixedStarSynthesisPlan;
    expectedMajorPeriods?: ReadonlyArray<{ lord: string; startYear: number; endYear: number; evidenceId: string }>;
  }
): Omit<SoulJourneyValidationResult, "attempts"> {
  const hasActiveStars = Boolean(
    context.fixedStarSynthesisPlan &&
      context.fixedStarSynthesisPlan.enrichedContacts.length > 0
  );
  const checksRun = [
    "no-object-object-leak",
    "no-automatic-kill-list-cliches",
    "no-textbook-definition-or-jargon-leak",
    "six-chapter-three-level-completeness",
    ...(context.dashaAvailable ? ["chapter-5-chronological-years-or-ages", ...(context.expectedMajorPeriods?.length ? ["chapter-5-every-major-period"] : [])] : []),
    ...(context.isHistoricalProfile && context.endOfLifeDate
      ? ["historical-end-of-life-boundary"]
      : []),
    ...(hasActiveStars ? ["active-fixed-star-narrative-coverage"] : []),
  ];
  const failures: string[] = [];

  // 1. No [object Object] anywhere
  if (/\[object Object\]/i.test(rawJsonText)) {
    failures.push("Detected serialized [object Object] corruption in model output.");
  }

  // Gather all reader-facing text
  const readerText = [
    parsed.controllingThesis,
    parsed.soulEvolutionArc.releasing,
    parsed.soulEvolutionArc.evolvingToward,
    parsed.soulEvolutionArc.currentKarmicStage,
    parsed.threeLevelSummary.whatYouCameCarrying,
    parsed.threeLevelSummary.whatLifeDevelopsToward,
    parsed.threeLevelSummary.chronologicalActivationAndNow,
    ...parsed.sections.map(s => `${s.title} ${s.soulShift} ${s.prose}`),
  ].join("\n");

  // 2. Automatic kill-list clichés
  const hitCliches = BANNED_KILL_LIST_PATTERNS.filter(p => p.regex.test(readerText)).map(
    p => p.label
  );
  if (hitCliches.length > 0) {
    failures.push(`Automatic kill-list clichés detected in reader prose: ${hitCliches.join(", ")}.`);
  }

  // 3. Textbook definition restatement / jargon leak
  const hitTextbook = TEXTBOOK_RESTATEMENT_PATTERNS.filter(p => p.regex.test(readerText)).map(
    p => p.label
  );
  if (hitTextbook.length > 0) {
    failures.push(`Textbook definition or astrology jargon leaked into reader prose: ${hitTextbook.join(", ")}.`);
  }

  // 4. Structural completeness (all 6 required pillars across 3 levels)
  const requiredPillars: SoulJourneyPillar[] = [
    "foundational-karma",
    "dharma-and-destiny",
    "artha-karma-mastery",
    "kama-moksha-legacy",
    "lifetime-dasha-arc",
    "current-activation",
  ];
  const presentPillars = new Set(parsed.sections.map(s => s.pillar));
  const missingPillars = requiredPillars.filter(p => !presentPillars.has(p));
  if (missingPillars.length > 0) {
    failures.push(`Missing required chapters: ${missingPillars.join(", ")}.`);
  }
  const shortSections = parsed.sections.filter(s => s.prose.length < 220).map(s => s.id);
  if (shortSections.length > 0) {
    failures.push(`Chapters too thin (<220 chars): ${shortSections.join(", ")}.`);
  }

  // 5. Chapter 5 Chronological Specificity when birth time is known
  if (context.dashaAvailable) {
    const ch5 = parsed.sections.find(s => s.pillar === "lifetime-dasha-arc");
    const ch5Prose = ch5?.prose ?? "";
    const years = Array.from(new Set(ch5Prose.match(/\b(?:18|19|20)\d{2}\b/g) ?? []));
    const ages = ch5Prose.match(/\bage(?:s)?\s+\d+(?:\s*(?:to|–|-)\s*\d+)?|\b(?:in\s+your\s+)?(?:twenties|thirties|forties|fifties|sixties|seventies)\b/gi) ?? [];
    if (context.expectedMajorPeriods?.length) {
      const missing = context.expectedMajorPeriods.filter(period => {
        const range = new RegExp("\\b" + period.startYear + "\\s*(?:[-–—]|to|through)\\s*" + period.endYear + "\\b");
        return !range.test(ch5Prose) || !ch5?.findingIds.includes(period.evidenceId);
      });
      if (missing.length) failures.push("Chapter 5 must interpret every supplied major period, with a distinct dated passage and its evidence ID. Missing: " + missing.map(p => p.lord + " " + p.startYear + "–" + p.endYear).join("; "));
    } else if (years.length < 2 && ages.length < 2) {
      failures.push(
        "Chapter 5 (lifetime-dasha-arc) lacks concrete chronological windows: include at least 2 specific readable calendar year ranges or numeric age ranges from the supplied Dasha timeline."
      );
    }
  }

  // 6. Historical End-of-Life Boundary (if supplied)
  if (context.isHistoricalProfile && context.endOfLifeDate) {
    const eolYear = Number(context.endOfLifeDate.slice(0, 4));
    const ch6 = parsed.sections.find(s => s.pillar === "current-activation");
    const ch6Text = `${parsed.soulEvolutionArc.currentKarmicStage} ${ch6?.prose ?? ""}`;
    const yearsInCh6 = (ch6Text.match(/\b(19|20)\d{2}\b/g) ?? []).map(Number);
    const futureYears = yearsInCh6.filter(y => y > eolYear + 1);
    if (futureYears.length > 0) {
      failures.push(
        `Historical profile (endOfLifeDate ${context.endOfLifeDate}) referenced years beyond recorded lifespan (${futureYears.join(", ")}).`
      );
    }
  }

  // 7. Active Fixed-Star Narrative Coverage (verify finished prose expresses every active domain group & star doctrine)
  if (hasActiveStars && context.fixedStarSynthesisPlan) {
    const coverage = auditFixedStarNarrativeCoverage(
      parsed.sections.map(s => ({
        id: s.id,
        title: s.title,
        text: `${s.soulShift}\n${s.prose}`,
        findingIds: s.findingIds,
      })),
      context.fixedStarSynthesisPlan
    );
    if (!coverage.passed) {
      failures.push(
        `Active fixed-star narrative coverage incomplete (${coverage.interpretedContactCount}/${coverage.totalActiveContacts} contacts expressed in prose; ${coverage.omittedGroupCount} domain groups omitted). Weave EVERY omitted star's individual symbolic meaning into its mapped chapter's flowing paragraphs (name the exact planet–aspect–star relationship and explain its life domain; no bullet lists) and cite its fixed-star-... IDs in findingIds:\n- ${coverage.omittedSummary.join("\n- ")}`
      );
    }
    const bareBridgeSections = parsed.sections
      .filter(s => /^config:[a-z0-9-]+$/i.test(s.westernArchetypalBridge.trim()))
      .map(s => s.id);
    if (bareBridgeSections.length > 0) {
      failures.push(
        `westernArchetypalBridge must be a real technical summary naming the Western aspects & active fixed-star clusters synthesized in that chapter (not a bare ID string) in: ${bareBridgeSections.join(", ")}.`
      );
    }
  }

  return {
    verificationType: "deterministic",
    passed: failures.length === 0,
    checksRun,
    failures,
  };
}

export function parseSoulJourneyResponse(
  raw: unknown,
  methods: readonly MethodOutcome[],
  extraValidEvidenceIds: readonly string[],
  mandatoryGaps: readonly string[] = []
): {
  controllingThesis: string;
  soulEvolutionArc: SoulJourneyReading["soulEvolutionArc"];
  threeLevelSummary: SoulJourneyReading["threeLevelSummary"];
  sections: SoulJourneySection[];
  stackedWitnesses: string[];
  killedGenericDrafts: string[];
  gaps: string[];
} {
  const validIds = new Set([
    ...methods.flatMap(method => [
      ...method.calculatedFindings.map(f => f.evidenceId),
      ...method.findingJudgments.flatMap(f => [f.id, ...f.evidenceIds]),
    ]),
    ...extraValidEvidenceIds,
  ]);
  const asRecord = (v: unknown): Record<string, unknown> =>
    v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const asText = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const asStrings = (v: unknown): string[] =>
    Array.isArray(v)
      ? v
          .filter((x): x is string => typeof x === "string")
          .map(x => x.trim())
          .filter(Boolean)
      : [];

  const source = asRecord(raw);
  const modelGaps = asStrings(source.gaps).filter(
    g => !/^(?:no\s+gaps|none\b|no\s+limitations)/i.test(g)
  );
  const gaps = [...mandatoryGaps.filter(Boolean), ...modelGaps];

  const controllingThesis = scrubNonHoraryAstrologyJargon(asText(source.controllingThesis));
  const arcSource = asRecord(source.soulEvolutionArc);
  const soulEvolutionArc = {
    releasing: scrubNonHoraryAstrologyJargon(asText(arcSource.releasing)),
    evolvingToward: scrubNonHoraryAstrologyJargon(asText(arcSource.evolvingToward)),
    currentKarmicStage: scrubNonHoraryAstrologyJargon(asText(arcSource.currentKarmicStage)),
  };
  const summarySource = asRecord(source.threeLevelSummary);
  const stackedWitnesses = asStrings(source.stackedWitnesses).slice(0, 12);
  const killedGenericDrafts = asStrings(source.killedGenericDrafts).slice(0, 6);

  const rawSections = Array.isArray(source.sections) ? source.sections : [];
  const sections: SoulJourneySection[] = [];

  for (let i = 0; i < rawSections.length; i++) {
    const item = asRecord(rawSections[i]);
    const fallbackMeta = DEFAULT_SECTIONS[i] ?? DEFAULT_SECTIONS[DEFAULT_SECTIONS.length - 1];
    const requestedIds = asStrings(item.findingIds);
    const validFindingIds = Array.from(new Set(requestedIds.filter(id => validIds.has(id))));
    if (requestedIds.some(id => !validIds.has(id))) {
      gaps.push(
        "A generated Soul Journey evidence reference was not present in the delivered chart dossier."
      );
    }

    const pillarCandidate = asText(item.pillar) as SoulJourneyPillar;
    const pillar: SoulJourneyPillar = VALID_PILLARS.has(pillarCandidate)
      ? pillarCandidate
      : fallbackMeta.pillar;
    const metaForPillar = DEFAULT_SECTIONS.find(d => d.pillar === pillar) ?? fallbackMeta;

    const levelCandidate = asText(item.level) as SoulJourneyLevel;
    const level: SoulJourneyLevel =
      levelCandidate === "carrying" ||
      levelCandidate === "developing" ||
      levelCandidate === "activation"
        ? levelCandidate
        : metaForPillar.level;

    const title = scrubNonHoraryAstrologyJargon(asText(item.title)) || metaForPillar.pillarLabel;
    const prose = scrubLeaks(asText(item.prose));
    const soulShift = scrubNonHoraryAstrologyJargon(asText(item.soulShift));
    const interconnectedConfiguration =
      asText(item.interconnectedConfiguration) || asText(item.leadingVedicEvidence);
    const leadingVedicEvidence = asText(item.leadingVedicEvidence) || interconnectedConfiguration;
    const westernArchetypalBridge = asText(item.westernArchetypalBridge);
    const supportingLayers = asStrings(item.supportingLayers);

    if (!prose || prose.length < 40) {
      throw new Error(
        "SOUL_JOURNEY_INCOMPLETE: One or more Soul Journey chapters were returned empty. Please retry."
      );
    }

    sections.push({
      id: asText(item.id) || metaForPillar.id,
      level,
      levelLabel: asText(item.levelLabel) || metaForPillar.levelLabel,
      title,
      pillar,
      pillarLabel: asText(item.pillarLabel) || metaForPillar.pillarLabel,
      interconnectedConfiguration:
        interconnectedConfiguration || "Interconnected natal configuration from complete evidence matrix.",
      leadingVedicEvidence: leadingVedicEvidence || "Anchored in supplied Vedic chart witnesses.",
      westernArchetypalBridge:
        westernArchetypalBridge || "Supplemental Western archetypal synthesis (30%).",
      supportingLayers:
        supportingLayers.length > 0 ? supportingLayers : metaForPillar.defaultLayers,
      soulShift: soulShift || soulEvolutionArc.currentKarmicStage || controllingThesis,
      findingIds: validFindingIds,
      prose,
    });
  }

  if (!controllingThesis || sections.length < 3) {
    throw new Error(
      "SOUL_JOURNEY_EMPTY: The Soul Journey reading lacked its required three-level karmic structure. Please retry."
    );
  }

  const level1Section = sections.find(s => s.level === "carrying") ?? sections[0];
  const level2Section = sections.find(s => s.level === "developing") ?? sections[1] ?? sections[0];
  const level3Section = sections.find(s => s.level === "activation") ?? sections[sections.length - 1];

  return {
    controllingThesis,
    soulEvolutionArc: {
      releasing:
        soulEvolutionArc.releasing ||
        "Outgrowing familiar protective habits that kept your path smaller than your calling.",
      evolvingToward:
        soulEvolutionArc.evolvingToward ||
        "Stepping into visible, self-authored contribution aligned with your deepest purpose.",
      currentKarmicStage: soulEvolutionArc.currentKarmicStage || controllingThesis,
    },
    threeLevelSummary: {
      whatYouCameCarrying:
        scrubNonHoraryAstrologyJargon(asText(summarySource.whatYouCameCarrying)) ||
        level1Section.soulShift,
      whatLifeDevelopsToward:
        scrubNonHoraryAstrologyJargon(asText(summarySource.whatLifeDevelopsToward)) ||
        level2Section.soulShift,
      chronologicalActivationAndNow:
        scrubNonHoraryAstrologyJargon(asText(summarySource.chronologicalActivationAndNow)) ||
        level3Section.soulShift,
    },
    sections,
    stackedWitnesses,
    killedGenericDrafts,
    gaps: Array.from(new Set(gaps)),
  };
}

/**
 * Generates the Complete Soul Journey Synthesis (Phases 1–6 Repaired Architecture):
 * - Single authoritative lossless structured evidence packet (ZERO duplication, ZERO arbitrary truncation)
 * - Powered by deterministic Configuration Intelligence Engine ranking dominant houses, planets,
 *   interconnected configurations (deduplicated independent witness axes), contradictions, and Dasha map
 * - Dedicated Vedic-led Karmic Evolution system contract separated from Standard Behavioral WHO ARE YOU
 * - Strictly honors natal vs. transit scope + optional historical evaluationDate / endOfLifeDate
 * - Deterministic post-generation KILL-IT & chronological acceptance gate with bounded retry (max 1 retry)
 * - Full model, token, fallback, coverage, and validation telemetry attached to every reading
 */
export async function generateSoulJourneyReading(
  chart: ChartResult,
  mode: SoulJourneyMode = "natal",
  question = "Reveal the complete lifetime karmic architecture of this chart, what was carried in, what this life develops toward, and when these chapters activate.",
  options: SoulJourneyOptions = {}
): Promise<SoulJourneyReading> {
  const startMs = Date.now();
  const { synthesis, canonicalChart, evidencePacket: preparedPacket } = await synthesizeChartForReading(chart, mode, question);
  const { markdown, anchors, evidenceLedger, extraEvidenceIds } = buildSoulJourneyDossier(
    canonicalChart,
    timingInstant(canonicalChart),
    mode,
    question,
    options,
    preparedPacket
  );

  // Lossless allowed finding IDs: NEVER truncate active fixed-star or Dasha evidence IDs!
  const allowedFindingIds = Array.from(
    new Set([
      ...anchors.configurationIntelligence.rankedConfigurations.map(c => c.id),
      ...anchors.configurationIntelligence.contradictionsAndMitigations.map(c => c.id),
      ...anchors.configurationIntelligence.detectedYogas.map(y => `vedic-yoga:${y.yogaId}`),
      ...anchors.verifiedFixedStars.map(s => s.evidenceId),
      ...evidenceLedger.matrixLayers.flatMap(l => l.evidenceIds),
      ...anchors.dasha.evidenceIds,
      ...synthesis.methodOutcomes.flatMap(m => m.findingJudgments.flatMap(f => [f.id, ...f.evidenceIds])),
    ])
  );

  const activeStarInstruction =
    anchors.configurationIntelligence.fixedStarSynthesisPlan.domainGroups.length > 0
      ? `6. ACTIVE FIXED-STAR EVIDENCE & SUBTLE INTEGRATION: Part A6 maps all ${anchors.verifiedFixedStars.length} active fixed-star contacts (${anchors.configurationIntelligence.fixedStarSynthesisPlan.witnessSummary.domainLevelIndependentAxes} independent domain witness axes) into life-domain groups. Record the technical star/aspect summary inside each chapter's "westernArchetypalBridge" (NEVER a bare ID string) and include the matching "fixed-star-..." IDs in "findingIds". Inside reader-facing "prose", keep the core planetary human portrait front and center and weave only the genuine human weight of the most corroborated star themes naturally in plain everyday English — NEVER name planets or fixed stars in prose and NEVER copy corporate/diplomatic catalog phrases.`
      : `6. FIXED-STAR DISCIPLINE: 0 active fixed-star planetary contacts formed; do NOT inject passive fixed-star placements into the reading.`;

  const methodDossier = stringifyEvidence(interpretationEvidence(synthesis));
  const genesisLayers = mergeGenesisLayers([
    ...synthesis.methodOutcomes.map(m => ({ id: m.methodId, label: m.methodName, status: m.status as string, evidenceIds: Array.from(new Set([...m.evidenceIds, ...m.findingJudgments.map(f => f.id)])) })),
    ...evidenceLedger.matrixLayers.map(l => ({ id: l.layerKey, label: l.label, status: l.status as string, evidenceIds: l.evidenceIds })),
  ]);
  const genesisLayerContract = buildGenesisLayerSynthesis(genesisLayers, "json");
  const baseUserPrompt = [
    `# AUTHORITATIVE SINGLE-PACKET SOUL JOURNEY EVIDENCE BRIEF`,
    `Inquiry: "${question}"`,
    `Evidence Coverage: ${evidenceLedger.calculatedCount} calculated, ${evidenceLedger.calculatedNoResultCount} calculated (no qualifying result), ${evidenceLedger.referenceOnlyCount} reference-only, ${evidenceLedger.unavailableCount} unavailable, ${evidenceLedger.failedCount} failed (out of ${evidenceLedger.totalMatrixLayers} layers).`,
    ``,
    markdown,
    ``,
    `## COMPLETE CALCULATED METHOD EVIDENCE — consider all applicable methods without changing the 70/30 conclusion lens`,
    methodDossier,
    ``,
    buildGenesisStoryInquiry("vedic"),
    genesisLayerContract,
    ``,
    `## MANDATORY SYNTHESIS INSTRUCTIONS`,
    `1. Lead with Part 0 (Deterministic Configuration Intelligence): let the Core Human Portrait (Sun, Moon, Rising and their tightest aspects), #1–#3 ranked configurations, tightest planetary friction aspects, peak vs. drained house/planet polarities, and detected Vedic Yogas drive your controllingThesis and Chapters 1–4. Make the real human being in this chart unmistakable on the page — never bury their emotional core, creative fire, daily perfectionism, or key tensions behind corporate buzzwords.`,
    `2. Apply ~70% Vedic karmic architecture / ~30% Western archetypal integration at the interpretive conclusion level. Calibrate chart-relative strength honestly: explain exceptional creative/vocational capacity or public-scale potential without claiming guaranteed fame or ease, and always pair peak strengths with the contradictions in Part 0C.`,
    `3. Deliver all 6 non-repeating chapters across the 3 explicit levels: Level 1 (foundational-karma), Level 2 (dharma-and-destiny, artha-karma-mastery, kama-moksha-legacy), and Level 3 (lifetime-dasha-arc + current-activation).`,
    `4. CHRONOLOGICAL REQUIREMENT FOR CHAPTER 5 (lifetime-dasha-arc): ${
      anchors.dasha.available
        ? "Explicitly cite readable calendar year ranges and age ranges from Part A7 (e.g., 'between ages 3 and 20 (1961–1978)', 'from ages 20 to 37 (1978–1995)') connecting each chapter directly to the natal configurations activated in that period. Do NOT hide dates behind vague phrases like 'earlier years' or 'middle period'."
        : "Birth time is unknown; do NOT fabricate exact Dasha dates or ages, and note this honestly in gaps."
    }`,
    `5. STANDPOINT REQUIREMENT FOR CHAPTER 6 (current-activation): ${
      anchors.dasha.isHistoricalProfile
        ? `Historical profile capped at endOfLifeDate ${anchors.dasha.endOfLifeDate}. Treat Chapter 6 strictly as the closing recorded life chapter up to ${anchors.dasha.endOfLifeDate}. Do NOT write about ongoing present-day living experiences after ${anchors.dasha.endOfLifeDate}, and NEVER infer death dates from astrology.`
        : mode === "natal"
          ? `Natal-only scope at evaluation date ${anchors.dasha.asOfDate}: ground Chapter 6 strictly in the active Dasha period and natal blueprint without inventing live sky transits.`
          : `Active timing standpoint at ${anchors.dasha.asOfDate}: connect the active Dasha and Part B transits to natal configurations without letting current timing redefine lifetime destiny.`
    }`,
    `GENESIS TIMING DEPTH: In Chapter 5 give each supplied eligible major period a distinct connected paragraph or developed passage, including its actual ages/years, traditional significance, natal lord-specific condition, and ordinary age-appropriate human expression. Do not skip later periods or present future events as facts. In Chapter 6 explain both active lords, their interaction and the specific developmental stage, without generic debt or crisis assumptions. Allow Chapter 5 extra space beyond other chapters.`,
    activeStarInstruction,
    `7. In "findingIds", copy ONLY verbatim IDs from this complete lossless allowed list: ${allowedFindingIds.join(", ")}.`,
    `8. Return ONE valid JSON object matching the exact schema. FINAL VOICE CHECK: Write ALL reader-facing text in warm, soulful, honest, straight-talking everyday English — like sitting across a kitchen table telling a real person the truth about their life. Zero stiff corporate phrases ("Creative Sovereignty", "strategic friction", "professional arena", "clear-eyed diplomacy", "disciplined resource stewardship", "pivotal negotiations", "principled dissent", "magnanimous authority", "institutional inertia"), zero big academic words, zero Sanskrit terms, zero clinical jargon, zero planet/sign/house/star names in prose, and zero banned clichés. Give MORE concrete real-life detail in simple words anyone immediately understands, while preserving readable calendar years and age ranges in Chapter 5.`,
  ].join("\n");

  const mandatoryGaps = [
    ...(anchors.dasha.timingGap ? [anchors.dasha.timingGap] : []),
    ...evidenceLedger.matrixLayers
      .filter(l => l.status === "failed" || (l.status === "unavailable" && l.layerKey !== "current-transits"))
      .map(l => `${l.label} (${l.status}): ${l.note}`),
  ];

  const MAX_ATTEMPTS = 2; // 1 initial + max 1 bounded corrective retry (exits immediately on pass)
  let attempts = 0;
  const generation: ReadingGenerationAudit = { selectedAttempt: 0, completedAttempts: [] };
  let lastResponse: Awaited<ReturnType<typeof runInterpretation>> | undefined;
  let lastStructured: ReturnType<typeof parseSoulJourneyResponse> | undefined;
  let lastValidation: Omit<SoulJourneyValidationResult, "attempts"> = {
    verificationType: "deterministic",
    passed: false,
    checksRun: [],
    failures: ["No generation attempt completed."],
  };
  let bestScore = -1;
  let bestGenesisTrace: GenesisLayerTraceAudit | undefined;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let hasTokenTelemetry = false;
  let correctionFeedback = "";
  let previousDraftJson = "";

  const compactDashaReference = anchors.dasha.available
    ? anchors.dasha.lifetimeMahadashas
        .map(
          md =>
            `[${md.evidenceId}] ${md.lord}: Ages ${md.startAge}–${md.endAge} (${md.start.slice(0, 4)}–${md.end.slice(0, 4)})${md.active ? " ACTIVE" : ""}`
        )
        .join("; ")
    : "[vedic-dasha-time-uncertain] Birth time unknown";

  while (attempts < MAX_ATTEMPTS) {
    attempts += 1;
    const promptForAttempt = correctionFeedback
      ? [
          `# SURGICAL SOUL JOURNEY JSON REVISION PASS (PRESERVE ALL EXISTING CHAPTERS, DATES & COVERED THEMES)`,
          `Inquiry: "${question}"`,
          `Dasha Timeline Reference: ${compactDashaReference}`,
          `Complete calculated method evidence:`,
          methodDossier,
          markdown,
          buildGenesisStoryInquiry("vedic"),
          genesisLayerContract,
          `Allowed findingIds: ${allowedFindingIds.join(", ")}`,
          ``,
          `## PREVIOUS DRAFT JSON (KEEP EVERY PASSING CHAPTER, CALENDAR YEAR RANGE, AND ALREADY-SYNTHESIZED STAR THEME INTACT — DO NOT SHORTEN OR DELETE ALREADY-COVERED CONTENT)`,
          previousDraftJson,
          ``,
          `## DETERMINISTIC VALIDATION REJECTION FROM PREVIOUS DRAFT (FIX EVERY ITEM BELOW SURGICALLY)`,
          correctionFeedback,
          ``,
          `## CRITICAL SURGICAL EDIT RULES`,
          `1. Keep ALL 6 chapters and ALL already-covered themes, calendar year ranges, and age ranges from the previous draft JSON intact—fix the specific flagged items above without dropping the Genesis-derived human meaning.`,
          `2. Replace any flagged kill-list cliché or astrology jargon verbatim in reader-facing prose (never name planets, zodiac signs, houses, degrees, or fixed stars in reader-facing paragraphs; keep technical summaries inside "westernArchetypalBridge" and verbatim IDs in "findingIds").`,
          `3. Keep the core planetary human portrait primary; let corroborated fixed-star themes support the reading naturally in plain everyday English rather than dominating it. Return ONE valid JSON object matching the exact schema.`,
        ].join("\n")
      : baseUserPrompt;

    let response: Awaited<ReturnType<typeof runInterpretation>>;
    try {
      response = await runInterpretation(
        "SOUL_JOURNEY",
        synthesis,
        {
          responseFormat: { type: "json_object" },
          maxTokens: 16384,
          timeoutMs: 120_000,
          messages: [
            { role: "system", content: SOUL_JOURNEY_SYSTEM_INSTRUCTIONS },
            { role: "user", content: promptForAttempt },
          ],
        },
        "authoritative-packet"
      );
    } catch (retryErr) {
      if (lastStructured && lastResponse) {
        lastStructured.gaps = Array.from(
          new Set([
            ...lastStructured.gaps,
            `Corrective retry attempt ${attempts} did not complete (${retryErr instanceof Error ? retryErr.message : String(retryErr)}); preserved verified initial draft.`,
          ])
        );
        break;
      }
      throw retryErr;
    }

    if (response.provenance) generation.completedAttempts.push({ attempt: attempts, provenance: response.provenance });
    if (response.usage) {
      hasTokenTelemetry = true;
      totalInputTokens += response.usage.prompt_tokens ?? 0;
      totalOutputTokens += response.usage.completion_tokens ?? 0;
    }

    const rawText = interpretationText(response);
    let parsedJson: unknown;
    let structured: ReturnType<typeof parseSoulJourneyResponse>;
    try {
      parsedJson = parseLlmJsonObject(rawText, "SOUL_JOURNEY_INVALID_JSON");
      structured = parseSoulJourneyResponse(parsedJson, synthesis.methodOutcomes, extraEvidenceIds, mandatoryGaps);
    } catch (error) {
      if (!lastStructured || !lastResponse) throw error;
      lastStructured.gaps.push("Corrective retry returned unreadable output; retained the earlier draft.");
      break;
    }

    const genesisTrace = auditGenesisLayerTrace(genesisLayers, (parsedJson as Record<string, unknown>).genesisLayerTrace, structured.sections.map(s => s.prose).join("\n"));
    const validation = validateSoulJourneyDraft(structured, rawText, {
      dashaAvailable: anchors.dasha.available,
      isHistoricalProfile: anchors.dasha.isHistoricalProfile,
      endOfLifeDate: anchors.dasha.endOfLifeDate,
      fixedStarSynthesisPlan: anchors.configurationIntelligence.fixedStarSynthesisPlan,
      expectedMajorPeriods: anchors.configurationIntelligence.dashaConfigurationMap,
    });
    // Reader-facing prose stays free of fixed-star glossary dumps; only retry on real structural,
    // cliché, jargon, chronological, end-of-life, or bare-bridge failures.
    const actionableFailures = validation.failures.filter(
      f => !/^Active fixed-star narrative coverage incomplete/i.test(f)
    );
    if (genesisTrace.missing.length) actionableFailures.push("Missing chart-specific narrative contributions: " + genesisTrace.missing.join(", "));
    const runtimeValidation: Omit<SoulJourneyValidationResult, "attempts"> = {
      ...validation,
      failures: actionableFailures,
      passed: actionableFailures.length === 0,
    };

    const attemptScore =
      (runtimeValidation.passed ? 100_000 : 0) -
      actionableFailures.length * 500 + genesisTrace.traced;

    const preservesCoverage = !bestGenesisTrace || bestGenesisTrace.rows.every(row => genesisTrace.rows.some(next => next.layerId === row.layerId));
    // Prefer a structurally valid reading, but do not replace a passing draft with
    // another passing draft that drops previously verified layer contributions.
    if (!lastStructured || (attemptScore > bestScore && (!lastValidation.passed || preservesCoverage))) {
      bestScore = attemptScore;
      lastResponse = response;
      generation.selectedAttempt = attempts;
      lastStructured = structured;
      bestGenesisTrace = genesisTrace;
      lastValidation = runtimeValidation;
    }

    if (runtimeValidation.passed && genesisTrace.missing.length === 0) {
      break;
    }

    if (attempts < MAX_ATTEMPTS) {
      previousDraftJson = rawText;
      correctionFeedback = [...actionableFailures, ...(genesisTrace.missing.length ? [buildGenesisCoverageRepair(genesisLayers, genesisTrace)] : [])].map((f, i) => `${i + 1}. ${f}`).join("\n");
    }
  }

  if (!lastStructured || !lastResponse) {
    throw new Error("SOUL_JOURNEY_FAILED: Unable to produce a Soul Journey reading.");
  }

  if (bestGenesisTrace?.missing.length) lastStructured.gaps.push(`Genesis interpretation trace incomplete: ${bestGenesisTrace.traced}/${bestGenesisTrace.expected} applicable layers linked to reader-facing prose; missing ${bestGenesisTrace.missing.join(", ")}.`);
  if (bestGenesisTrace) {
    bestGenesisTrace.semanticReview = await reviewGenesisNarrative(
      synthesis, genesisLayers, bestGenesisTrace, lastStructured.sections.map(s => s.prose).join("\n"), markdown
    );
    if (bestGenesisTrace.semanticReview.status !== "passed") {
      lastStructured.gaps.push("Genesis semantic coverage has not passed: " + bestGenesisTrace.semanticReview.status + ". The structural validation and interpretation coverage are separate checks.");
    }
  }
  const finalValidation: SoulJourneyValidationResult = {
    ...lastValidation,
    passed: lastValidation.passed && bestGenesisTrace?.missing.length === 0 && bestGenesisTrace?.semanticReview?.status === "passed",
    failures: Array.from(new Set([...lastValidation.failures, ...(bestGenesisTrace?.missing.length ? ["Unresolved Genesis contributions: " + bestGenesisTrace.missing.join(", ")] : []), ...(bestGenesisTrace?.semanticReview?.status !== "passed" ? ["Semantic interpretation coverage not verified: " + (bestGenesisTrace?.semanticReview?.status ?? "not-run")] : [])])),
    attempts,
  };

  if (!finalValidation.passed) {
    lastStructured.gaps = Array.from(
      new Set([
        ...lastStructured.gaps,
        `Deterministic acceptance check flagged unresolved issues after ${attempts} attempts: ${finalValidation.failures.join(" ")}`,
      ])
    );
  }
  if (lastResponse.fallbackUsed && lastResponse.fallbackReason) {
    lastStructured.gaps = Array.from(
      new Set([
        ...lastStructured.gaps,
        `Model fallback disclosed: ${lastResponse.fallbackReason}`,
      ])
    );
  }

  // Deterministic narrative coverage verification on the final Soul Journey chapters
  const fixedStarCoverageAudit = auditFixedStarNarrativeCoverage(
    lastStructured.sections.map(s => ({
      id: s.id,
      title: s.title,
      text: `${s.soulShift}\n${s.prose}`,
      findingIds: s.findingIds,
    })),
    anchors.configurationIntelligence.fixedStarSynthesisPlan
  );

  // Merge prose-verified fixed-star evidenceIds into sectionSupportMap & section findingIds so Evidence tab stays lossless
  if (fixedStarCoverageAudit.contacts.length > 0) {
    const proseVerifiedBySec = new Map<string, Set<string>>();
    for (const rec of fixedStarCoverageAudit.contacts) {
      for (const hit of rec.interpretedInSections) {
        if (!proseVerifiedBySec.has(hit.sectionId)) {
          proseVerifiedBySec.set(hit.sectionId, new Set<string>());
        }
        proseVerifiedBySec.get(hit.sectionId)!.add(rec.evidenceId);
      }
    }
    for (const s of lastStructured.sections) {
      const extras = proseVerifiedBySec.get(s.id);
      if (extras && extras.size > 0) {
        s.findingIds = Array.from(new Set([...s.findingIds, ...Array.from(extras)]));
      }
    }
  }

  const sectionSupportMap: SoulJourneyEvidenceLedger["sectionSupportMap"] = {};
  for (const s of lastStructured.sections) {
    sectionSupportMap[s.id] = {
      sectionTitle: s.title,
      level: s.level,
      supportingLayers: s.supportingLayers,
      findingIds: s.findingIds,
    };
  }

  const telemetry: SoulJourneyTelemetry = {
    provider: lastResponse.provider ?? "unknown",
    model: lastResponse.model ?? "unknown",
    primaryModelAttempted: lastResponse.primaryModelAttempted ?? lastResponse.model ?? "unknown",
    fallbackUsed: Boolean(lastResponse.fallbackUsed),
    ...(lastResponse.fallbackReason ? { fallbackReason: lastResponse.fallbackReason } : {}),
    ...(hasTokenTelemetry
      ? {
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          totalTokens: totalInputTokens + totalOutputTokens,
        }
      : {}),
    promptChars: lastResponse.provenance?.promptChars ?? (SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.length + baseUserPrompt.length),
    generation,
    durationMs: Date.now() - startMs,
    attempts,
    singleAuthoritativePacket: true,
    evidenceCoverage: {
      totalMatrixLayers: evidenceLedger.totalMatrixLayers,
      calculatedCount: evidenceLedger.calculatedCount,
      calculatedNoResultCount: evidenceLedger.calculatedNoResultCount,
      referenceOnlyCount: evidenceLedger.referenceOnlyCount,
      unavailableCount: evidenceLedger.unavailableCount,
      failedCount: evidenceLedger.failedCount,
      truncated: false,
    },
    validation: finalValidation,
  };

  return {
    lens: "karmic_evolution",
    mode,
    weighting: {
      vedicPercent: 70,
      westernArchetypalPercent: 30,
      appliedAt: "interpretive_conclusion",
      evidenceExclusion: false,
    },
    generatedAt: new Date().toISOString(),
    evaluationDate: anchors.dasha.asOfDate,
    ...(anchors.dasha.endOfLifeDate ? { endOfLifeDate: anchors.dasha.endOfLifeDate } : {}),
    isHistoricalProfile: anchors.dasha.isHistoricalProfile,
    controllingThesis: lastStructured.controllingThesis,
    soulEvolutionArc: lastStructured.soulEvolutionArc,
    threeLevelSummary: lastStructured.threeLevelSummary,
    sections: lastStructured.sections,
    stackedWitnesses: lastStructured.stackedWitnesses,
    killedGenericDrafts: lastStructured.killedGenericDrafts,
    gaps: lastStructured.gaps,
    vedicAnchors: anchors,
    evidenceLedger: {
      ...evidenceLedger,
      sectionSupportMap,
    },
    fixedStarCoverageAudit,
    genesisLayerTrace: bestGenesisTrace,
    telemetry,
  };
}
