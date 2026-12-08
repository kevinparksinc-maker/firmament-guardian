import type { ChartResult, ChartRow } from "../../astronomy";
import { formatLongitude, normalizeLongitude, ZODIAC_SIGNS } from "../../../shared/hybrid";
import { buildPlanetPersonaMatrix, type PlanetPersonaTrait } from "../../../shared/planetPersonaMatrix";
import { retrieveChartCanonDossier } from "../canon/retriever";
import {
  classifyChartFixedStars,
  type FixedStarAspectType,
  type PassiveFixedStarPlacement,
} from "../canon/fixedStarsAndLots";
import { getHousesRuledByPlanet } from "./deepDeterministicStory";
import { calculateVedicStrength, type VedicStrength } from "../vedic/strength";
import {
  buildVimshottariTimeline,
  getAshtakavargaVisual,
  timingInstant,
} from "../vedic/timingAndAshtakavarga";
import { buildDivisionalCharts } from "../vedic/divisionalCharts";
import type { DetectedVedicYoga } from "../canon/types";
import {
  buildCompensationIntelligence,
  type CompensationIntelligenceReport,
} from "./compensationEngine";
import {
  buildFixedStarSynthesisPlan,
  type FixedStarCouplingType,
  type FixedStarSynthesisPlan,
} from "./fixedStarSynthesis";

export type FixedStarEmphasisTier = "primary" | "supporting" | "standalone-active";

export interface VerifiedFixedStarContact {
  classification: "active";
  evidenceId: string;
  body: string;
  bodyDisplay: string;
  bodySign: string;
  bodyHouse: number;
  bodyFunction: string;
  bodyDignity: string;
  bodyRulesHouses: number[];
  starName: string;
  starLongitude: number;
  starDisplay: string;
  starHouse: number;
  constellation: string;
  orbDeg: number;
  contactType: FixedStarAspectType;
  aspectNature: string;
  isRoyalStar: boolean;
  ptolemaicNature: string;
  traditionalMeaning: string;
  gift: string;
  nemesis: string;
  provenance: string;
  corroboratingConfigurations: string[];
  contradictingOrLimitingFactors: string[];
  corroborationScore: number;
  emphasisTier: FixedStarEmphasisTier;
  synthesisGroupId?: string;
  geometricClusterId?: string;
  geometricClusterLabel?: string;
  couplingType?: FixedStarCouplingType;
  coupledWithEvidenceIds?: string[];
}

export interface RankedHouseSignal {
  house: number;
  sign: string;
  ruler: string;
  rulerHouse: number | null;
  occupants: string[];
  bhavaBalaVirupas?: number;
  bhavaBalaRank?: number;
  bhavaBalaSupport?: string;
  savScore?: number;
  score: number;
  rank: number;
  callout: string;
}

export interface RankedPlanetSignal {
  planet: string;
  sign: string;
  house: number;
  rulesHouses: number[];
  charaKaraka?: string;
  shadbalaVirupas?: number;
  shadbalaAdequacy?: number;
  shadbalaRank?: number;
  bavScore?: number;
  savScore?: number;
  d9Sign?: string;
  d10Sign?: string;
  tightAspectCount: number;
  yogaCount: number;
  score: number;
  rank: number;
  callout: string;
}

export interface RankedConfiguration {
  id: string;
  rank: number;
  title: string;
  category:
    | "stellium-hub"
    | "luminary-core"
    | "exact-aspect-engine"
    | "parivartana-circuit"
    | "nodal-amplifier"
    | "yoga-cluster"
    | "peak-planet-hub"
    | "fixed-star-exact-aspect";
  score: number;
  bodies: string[];
  houses: number[];
  independentWitnessAxes: string[];
  evidenceIds: string[];
  summary: string;
  divisionalCorroboration: string[];
  limitationsAndMitigations: string[];
  strengthVsOutcomeNote: string;
}

export interface ContradictionMitigation {
  id: string;
  title: string;
  strongPole: string;
  limitingPole: string;
  evidenceIds: string[];
  interpretiveGuardrail: string;
}

export interface DashaConfigurationActivation {
  evidenceId: string;
  lord: string;
  start: string;
  end: string;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  lifeStageLabel: string;
  activeAtEvaluationDate: boolean;
  withinRecordedLifespan: boolean;
  natalSummary: string;
  activatedConfigurationIds: string[];
  activatedConfigurationTitles: string[];
  pivotalAntardashas: Array<{
    evidenceId: string;
    lord: string;
    start: string;
    end: string;
    startYear: number;
    endYear: number;
    startAge: number;
    endAge: number;
    activeAtEvaluationDate: boolean;
    whyPivotal: string;
  }>;
}

export interface ConfigurationIntelligenceReport {
  evaluationDate: string;
  endOfLifeDate?: string;
  isHistoricalProfile: boolean;
  dominantHouses: RankedHouseSignal[];
  weakestHouse?: RankedHouseSignal;
  dominantPlanets: RankedPlanetSignal[];
  weakestClassicalPlanet?: RankedPlanetSignal;
  rankedConfigurations: RankedConfiguration[];
  contradictionsAndMitigations: ContradictionMitigation[];
  dashaConfigurationMap: DashaConfigurationActivation[];
  verifiedFixedStars: VerifiedFixedStarContact[];
  passiveFixedStars: PassiveFixedStarPlacement[];
  fixedStarSynthesisPlan: FixedStarSynthesisPlan;
  detectedYogas: DetectedVedicYoga[];
  compensationIntelligence: CompensationIntelligenceReport;
  consistencyAuditNotes: string[];
}

export interface ConfigurationIntelligenceOptions {
  asOf?: Date;
  endOfLifeDate?: string;
  birthName?: string;
  canonDossier?: ReturnType<typeof retrieveChartCanonDossier>;
  /** Request-local inputs calculated once from the same chart and evaluation instant. */
  preparedInputs?: {
    personaMatrix: ReturnType<typeof buildPlanetPersonaMatrix>;
    ruledMap: ReturnType<typeof getHousesRuledByPlanet>;
    ashtakavarga: ReturnType<typeof getAshtakavargaVisual>;
    timeline: ReturnType<typeof buildVimshottariTimeline>;
  };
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

const HOUSE_TOPIC_SHORT: Record<number, string> = {
  1: "Self, Vitality & Path",
  2: "Resources, Voice & Lineage",
  3: "Drive, Craft & Siblings",
  4: "Home, Roots & Sanctuary",
  5: "Creation, Performance & Merit",
  6: "Daily Discipline, Service & Trials",
  7: "Public Mirror, Partnerships & Contracts",
  8: "Crisis, Shared Stakes & Transformation",
  9: "Dharma, Philosophy & Reach",
  10: "Vocation, Authority & Public Standing",
  11: "Audiences, Gains & Networks",
  12: "Solitude, Loss & Liberation",
};

const MS_PER_JULIAN_YEAR = 365.25 * 86_400_000;

function classifyLifeStage(startAge: number, endAge: number): string {
  const mid = (startAge + endAge) / 2;
  if (endAge <= 13) return "Childhood & Early Roots";
  if (startAge < 13 && endAge <= 25) return "Childhood into Early Adulthood";
  if (mid < 22) return "Youth & Early Formation";
  if (mid < 35) return "Early Adulthood & Establishing Path";
  if (mid < 52) return "Midlife & Peak Responsibility";
  if (mid < 68) return "Maturity & Harvest";
  return "Later Life & Elder Legacy";
}

function parseAspectOrb(aspectLine: string): number {
  const m = aspectLine.match(/\(([0-9.]+)°(?:\s*orb)?\)/i);
  return m ? Number(m[1]) : 99;
}

export function isHardAspect(aspectLine: string): boolean {
  return /\b(square|opposition)\b/i.test(aspectLine);
}

const PLANET_CORE_FUNCTION: Record<string, string> = {
  Sun: "core identity, pride, life force & how you shine",
  Moon: "emotional heart, private needs, vulnerability, memory & inner sanctuary",
  Mercury: "mind, voice, curiosity, timing & how you express ideas",
  Venus: "love, beauty, artistry, charm & what you cherish",
  Mars: "physical energy, rhythm, appetite, anger, grit & raw drive",
  Jupiter: "faith, reach, generosity, teaching & big-picture growth",
  Saturn: "discipline, heavy responsibility, early limits, endurance & time-tested craft",
  Uranus: "electric originality, breaking molds, sudden sparks & fierce freedom",
  Neptune: "imagination, deep empathy, longing, illusion & spiritual sensitivity",
  Pluto: "obsessive depth, relentless perfectionism, power struggles & total reinvention",
};

/**
 * Extracts ALL Active Fixed-Star Configurations across the entire canonical 30-star catalog
 * and all 5 established major aspects (conjunction, sextile, square, trine, opposition)
 * to natal planets within established orbs (5° Royal Stars, 2° other catalogued stars).
 * Passive house placements (including unactivated Royal Stars) are excluded here.
 */
export function extractVerifiedFixedStars(chart: ChartResult): VerifiedFixedStarContact[] {
  const classified = classifyChartFixedStars(chart);
  return classified.activeConfigurations.map(fc => ({
    classification: "active",
    evidenceId: fc.evidenceId,
    body: fc.body,
    bodyDisplay: fc.bodyDisplay,
    bodySign: fc.bodySign,
    bodyHouse: fc.bodyHouse,
    bodyFunction: PLANET_CORE_FUNCTION[fc.body] ?? `${fc.body} natal planetary function`,
    starName: fc.starName,
    starLongitude: fc.starLongitude,
    starDisplay: fc.starDisplay,
    starHouse: fc.starHouse,
    constellation: fc.constellation,
    orbDeg: fc.orbDeg,
    contactType: fc.aspect,
    aspectNature: fc.aspectNature,
    isRoyalStar: fc.isRoyalStar,
    ptolemaicNature: fc.ptolemaicPlanetaryNature,
    traditionalMeaning: fc.traditionalMeaning,
    gift: fc.giftWhenIntegrated,
    nemesis: fc.nemesisOrTest,
    provenance: fc.provenance,
    bodyDignity: "chart-evaluated",
    bodyRulesHouses: [],
    corroboratingConfigurations: [],
    contradictingOrLimitingFactors: [],
    corroborationScore: 0,
    emphasisTier: "standalone-active" as FixedStarEmphasisTier,
  }));
}

/**
 * Phase 2: Deterministic Configuration Intelligence Engine.
 * Sits between astronomical calculation and AI synthesis, ranking dominant houses,
 * dominant planets, interconnected multi-layer configurations (with deduplicated
 * independent witness axes), contradictions/mitigations, and Dasha activations.
 */
export function buildConfigurationIntelligence(
  chart: ChartResult,
  options: ConfigurationIntelligenceOptions = {}
): ConfigurationIntelligenceReport {
  const endOfLifeDate = options.endOfLifeDate?.trim() || undefined;
  const endOfLifeMs = endOfLifeDate ? Date.parse(endOfLifeDate) : NaN;
  const isHistoricalProfile = Number.isFinite(endOfLifeMs);

  // If historical endOfLifeDate is supplied and no explicit evaluationDate overrides it,
  // anchor evaluation to endOfLifeDate so current transits/future Dashas aren't treated as ongoing lived present.
  const effectiveAsOf =
    options.asOf ??
    (isHistoricalProfile ? new Date(endOfLifeMs) : timingInstant(chart));
  const evaluationDate = effectiveAsOf.toISOString().slice(0, 10);

  const personaMatrix = options.preparedInputs?.personaMatrix ?? buildPlanetPersonaMatrix(chart);
  const traitByBody = new Map<string, PlanetPersonaTrait>(
    personaMatrix.map(t => [t.planet, t])
  );
  const dossier = options.canonDossier ?? retrieveChartCanonDossier(chart);
  const ruledMap = options.preparedInputs?.ruledMap ?? getHousesRuledByPlanet(chart);
  const ashtakavarga = options.preparedInputs?.ashtakavarga ?? getAshtakavargaVisual(chart);
  const detectedYogas = dossier.vedicJyotishSystem?.detectedYogas ?? [];
  const charaKarakas = dossier.vedicJyotishSystem?.charaKarakas ?? [];
  const karakaByPlanet = new Map(charaKarakas.map(k => [k.planet, k.karaka]));

  let vedicStrength: VedicStrength | null = null;
  try {
    vedicStrength = calculateVedicStrength(chart);
  } catch {
    vedicStrength = null;
  }
  const shadbalaByPlanet = new Map((vedicStrength?.planets ?? []).map(p => [p.body as string, p]));
  const bhavaBalaByHouse = new Map((vedicStrength?.houses ?? []).map(h => [h.house, h]));

  let divisionalCharts: ReturnType<typeof buildDivisionalCharts> = [];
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
    } catch {
      divisionalCharts = [];
    }
  }
  const getDivPlacement = (division: "D2" | "D3" | "D9" | "D10", body: string) => {
    const d = divisionalCharts.find(x => x.division === division);
    return d?.placements.find(p => p.body === body);
  };

  const ascSignIdx =
    chart.ascendant && Number.isFinite(chart.ascendant.longitude)
      ? Math.floor(normalizeLongitude(chart.ascendant.longitude) / 30)
      : 0;

  const classifiedFixedStars = classifyChartFixedStars(chart);
  const passiveFixedStars = classifiedFixedStars.passivePlacements;
  const verifiedFixedStars = extractVerifiedFixedStars(chart);

  // Consistency Audit Notes (Phase 1 audit: flag any Equal-House vs sign-house cusp nuance transparently)
  const consistencyAuditNotes: string[] = [
    `Fixed-firmament frame preserved (worldview: ${chart.worldview}; Equal Houses from Ascendant; no tropical/sidereal/whole-sign substitution).`,
  ];
  const boundaryPlanets: string[] = [];
  for (const b of chart.movingBodies.slice(0, 7)) {
    const signIdx = Math.floor(normalizeLongitude(b.longitude) / 30);
    const signHouse = ((signIdx - ascSignIdx + 12) % 12) + 1;
    const eqHouse = b.agentHouse ?? b.house;
    if (eqHouse !== signHouse) {
      boundaryPlanets.push(`${b.name} (${ZODIAC_SIGNS[signIdx]}: Equal H${eqHouse}, Sign-House H${signHouse})`);
    }
  }
  if (boundaryPlanets.length > 0) {
    consistencyAuditNotes.push(
      `Equal-House cusp boundary placements (preserved faithfully): ${boundaryPlanets.join("; ")}.`
    );
  }

  // 1. Rank all 12 Houses
  const rawHouses: Omit<RankedHouseSignal, "rank">[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const signIdx = (ascSignIdx + idx) % 12;
    const sign = ZODIAC_SIGNS[signIdx];
    const ruler = SIGN_RULERS_CLASSICAL[sign] ?? "Sun";
    const rulerTrait = traitByBody.get(ruler);
    const occupants = chart.movingBodies
      .filter(b => (b.agentHouse ?? b.house) === house)
      .map(b => b.name);
    if (chart.northNode && (chart.northNode.agentHouse ?? chart.northNode.house) === house) {
      occupants.push("Rahu");
    }
    if (chart.southNode && (chart.southNode.agentHouse ?? chart.southNode.house) === house) {
      occupants.push("Ketu");
    }
    const bhava = bhavaBalaByHouse.get(house);
    const savScore = ashtakavarga.available ? ashtakavarga.sav[signIdx]?.score : undefined;

    // Composite deterministic structural dominance score
    let score = 0;
    if (bhava) {
      score += (13 - bhava.rank) * 3.0; // Up to 36 pts for #1 Bhava Bala
      if (bhava.rank === 1) score += 8;
      if (bhava.rank === 12) score -= 10;
    }
    if (savScore != null) {
      score += (savScore - 28) * 1.1; // Above/below 28 bindu average
    }
    score += occupants.length * 7;
    if (occupants.length >= 3) score += 14; // Stellium concentration bonus
    if ([1, 4, 7, 10].includes(house)) score += 6; // Kendra structural anchor
    if ([5, 9].includes(house)) score += 5; // Trikona dharmic anchor
    const yogaHits = detectedYogas.filter(y => y.housesInvolved.includes(house)).length;
    score += Math.min(yogaHits * 4, 16);

    const tags: string[] = [];
    if (bhava?.rank === 1) tags.push(`#1 strongest Bhava Bala (${bhava.totalVirupas.toFixed(1)}v)`);
    else if (bhava?.rank === 12) tags.push(`#12 weakest Bhava Bala (${bhava.totalVirupas.toFixed(1)}v)`);
    else if (bhava && bhava.rank <= 3) tags.push(`Top-3 Bhava Bala (#${bhava.rank}, ${bhava.totalVirupas.toFixed(1)}v)`);
    if (occupants.length >= 3) tags.push(`${occupants.length}-body stellium (${occupants.join(", ")})`);
    else if (occupants.length > 0) tags.push(`occupied by ${occupants.join(", ")}`);
    if (savScore != null && savScore >= 32) tags.push(`high SAV ${savScore}`);
    if (savScore != null && savScore <= 22) tags.push(`low SAV ${savScore}`);
    if (yogaHits > 0) tags.push(`${yogaHits} Vedic yoga link${yogaHits > 1 ? "s" : ""}`);

    return {
      house,
      sign,
      ruler,
      rulerHouse: rulerTrait?.house ?? null,
      occupants,
      ...(bhava
        ? {
            bhavaBalaVirupas: Number(bhava.totalVirupas.toFixed(1)),
            bhavaBalaRank: bhava.rank,
            bhavaBalaSupport: bhava.relativeSupport,
          }
        : {}),
      ...(savScore != null ? { savScore } : {}),
      score: Number(score.toFixed(1)),
      callout: `H${house} ${sign} (${HOUSE_TOPIC_SHORT[house]}): ${tags.join("; ") || "moderate baseline support"}`,
    };
  });

  const dominantHouses: RankedHouseSignal[] = [...rawHouses]
    .sort((a, b) => b.score - a.score)
    .map((h, i) => ({ ...h, rank: i + 1 }));

  const weakestHouse =
    [...dominantHouses].sort(
      (a, b) =>
        (b.bhavaBalaRank ?? 6) - (a.bhavaBalaRank ?? 6) || a.score - b.score
    )[0];

  // 2. Rank Planets
  const classical7Set = new Set(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]);
  const rawPlanets: Omit<RankedPlanetSignal, "rank">[] = personaMatrix
    .filter(t => !/Ascendant|Descendant|Midheaven|Imum Coeli|Node/i.test(t.planet))
    .map(trait => {
      const body = chart.movingBodies.find(b => b.name === trait.planet);
      const signIdx = body ? Math.floor(normalizeLongitude(body.longitude) / 30) : 0;
      const sign = ZODIAC_SIGNS[signIdx];
      const rulesHouses = ruledMap.get(trait.planet) ?? [];
      const shadbala = shadbalaByPlanet.get(trait.planet);
      const charaKaraka = karakaByPlanet.get(trait.planet);
      const savScore = ashtakavarga.available ? ashtakavarga.sav[signIdx]?.score : undefined;
      const bavScore = ashtakavarga.available
        ? ashtakavarga.bav.find(r => r.planet === trait.planet)?.scores[signIdx]
        : undefined;
      const d9 = getDivPlacement("D9", trait.planet);
      const d10 = getDivPlacement("D10", trait.planet);
      const tightAspectCount = trait.activeAspects.filter(a => parseAspectOrb(a) <= 2.5).length;
      const yogaCount = detectedYogas.filter(y => y.involvedBodies.includes(trait.planet)).length;

      let score = 0;
      if (shadbala) {
        score += (8 - shadbala.rank) * 4.0 + shadbala.adequacyRatio * 8;
        if (shadbala.rank === 1) score += 8;
      } else {
        score += 10; // Outer planet baseline
      }
      if (charaKaraka?.startsWith("Atmakaraka")) score += 12;
      else if (charaKaraka?.startsWith("Amatyakaraka")) score += 9;
      else if (charaKaraka?.startsWith("Darakaraka")) score += 5;
      if (rulesHouses.includes(1)) score += 7;
      if (rulesHouses.includes(10)) score += 7;
      if (rulesHouses.some(h => [5, 9].includes(h))) score += 5;
      if ([1, 4, 7, 10].includes(trait.house)) score += 5;
      if ([5, 9].includes(trait.house)) score += 4;
      if (bavScore != null && bavScore >= 6) score += (bavScore - 4) * 3;
      if (bavScore != null && bavScore <= 2) score -= 4;
      score += Math.min(tightAspectCount * 3, 12);
      score += Math.min(yogaCount * 4, 16);
      if (d9 && [1, 4, 5, 7, 9, 10].includes(d9.house)) score += 3;
      if (d10 && [1, 4, 7, 10].includes(d10.house)) score += 3;

      const calloutParts: string[] = [];
      if (charaKaraka) calloutParts.push(charaKaraka);
      if (shadbala) calloutParts.push(`Shadbala #${shadbala.rank}/7 (${shadbala.adequacyRatio.toFixed(2)}x)`);
      if (rulesHouses.length) calloutParts.push(`rules H${rulesHouses.join(",H")}`);
      if (bavScore != null && bavScore >= 6) calloutParts.push(`BAV ${bavScore}/8 peak`);
      if (bavScore != null && bavScore <= 2) calloutParts.push(`BAV ${bavScore}/8 low`);
      if (yogaCount > 0) calloutParts.push(`${yogaCount} yoga${yogaCount > 1 ? "s" : ""}`);

      return {
        planet: trait.planet,
        sign,
        house: trait.house,
        rulesHouses,
        ...(charaKaraka ? { charaKaraka } : {}),
        ...(shadbala
          ? {
              shadbalaVirupas: Number(shadbala.totalVirupas.toFixed(1)),
              shadbalaAdequacy: Number(shadbala.adequacyRatio.toFixed(2)),
              shadbalaRank: shadbala.rank,
            }
          : {}),
        ...(bavScore != null ? { bavScore } : {}),
        ...(savScore != null ? { savScore } : {}),
        ...(d9 ? { d9Sign: `${d9.sign} H${d9.house}` } : {}),
        ...(d10 ? { d10Sign: `${d10.sign} H${d10.house}` } : {}),
        tightAspectCount,
        yogaCount,
        score: Number(score.toFixed(1)),
        callout: `${trait.planet} in ${sign} H${trait.house}: ${calloutParts.join(", ")}`,
      };
    });

  const dominantPlanets: RankedPlanetSignal[] = [...rawPlanets]
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));

  const weakestClassicalPlanet = [...dominantPlanets]
    .filter(p => classical7Set.has(p.planet))
    .sort((a, b) => (b.shadbalaRank ?? 4) - (a.shadbalaRank ?? 4) || a.score - b.score)[0];

  // 3. Build Ranked Interconnected Configurations (deduplicating non-independent witness axes)
  const rawConfigs: Array<Omit<RankedConfiguration, "rank">> = [];

  // 3a. House Stellium / Concentration Hubs (>= 3 bodies in one house)
  for (const h of dominantHouses.filter(x => x.occupants.length >= 3)) {
    const bodies = h.occupants;
    const ruledByOccupants = Array.from(
      new Set(bodies.flatMap(b => ruledMap.get(b) ?? []))
    ).sort((a, b) => a - b);
    const axes = new Set<string>(["house-stellium-occupancy"]);
    const evIds = new Set<string>(["matrix:planetary-placements", "matrix:house-lordships"]);
    if (h.bhavaBalaRank != null && h.bhavaBalaRank <= 4) {
      axes.add("bhava-bala-strength");
      evIds.add("matrix:bhava-bala");
    }
    if (h.savScore != null && h.savScore >= 30) {
      axes.add("ashtakavarga-sav");
      evIds.add("matrix:ashtakavarga");
    }
    const peakBavBodies = bodies.filter(b => {
      const p = dominantPlanets.find(x => x.planet === b);
      return p?.bavScore != null && p.bavScore >= 6;
    });
    if (peakBavBodies.length > 0) {
      axes.add("ashtakavarga-bav-peak");
      evIds.add("matrix:ashtakavarga");
    }
    const clusterYogas = detectedYogas.filter(
      y => y.housesInvolved.includes(h.house) || y.involvedBodies.some(b => bodies.includes(b))
    );
    if (clusterYogas.length > 0) {
      axes.add("vedic-yoga");
      evIds.add("matrix:vedic-yogas");
    }
    const karakasHere = bodies
      .map(b => (karakaByPlanet.get(b) ? `${b} (${karakaByPlanet.get(b)})` : null))
      .filter((x): x is string => Boolean(x));
    if (karakasHere.length > 0) {
      axes.add("jaimini-chara-karaka");
    }
    const tightAspectsHere = bodies.flatMap(b => {
      const t = traitByBody.get(b);
      return (t?.activeAspects ?? [])
        .filter(a => parseAspectOrb(a) <= 2.0)
        .map(a => `${b} ${a}`);
    });
    if (tightAspectsHere.length > 0) {
      axes.add("exact-natal-aspect");
      evIds.add("matrix:entwinement");
    }
    const starHits = verifiedFixedStars.filter(s => bodies.includes(s.body));
    const royalStarHits = starHits.filter(s => s.isRoyalStar);
    const nonRoyalStarHits = starHits.filter(s => !s.isRoyalStar);
    if (starHits.length > 0) {
      axes.add(royalStarHits.length > 0 ? "royal-star-conjunction" : "fixed-star-contact");
      if (nonRoyalStarHits.length > 0) axes.add("active-fixed-star-aspect");
      for (const st of starHits) evIds.add(st.evidenceId);
    }

    const divCorrob = bodies
      .map(b => {
        const d9 = getDivPlacement("D9", b);
        const d10 = getDivPlacement("D10", b);
        if (!d9 && !d10) return null;
        return `${b}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""}${d9 && d10 ? ", " : ""}${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`;
      })
      .filter((x): x is string => Boolean(x));
    if (divCorrob.length > 0) {
      axes.add("divisional-d9-d10");
      evIds.add("matrix:divisional-charts");
    }

    const limitations: string[] = [];
    const hardHits = bodies.flatMap(b =>
      (traitByBody.get(b)?.activeAspects ?? [])
        .filter(a => /\b(square|opposition)\b/i.test(a) && parseAspectOrb(a) <= 4.0)
        .map(a => `${b} ${a}`)
    );
    if (hardHits.length > 0) {
      limitations.push(`Hard natal pressure on this cluster: ${hardHits.slice(0, 3).join("; ")}.`);
    }
    if (starHits.length > 0) {
      for (const st of starHits.slice(0, 3)) {
        limitations.push(
          `${st.isRoyalStar ? "Royal Star " : "Fixed star "}${st.starName} (${st.body} ${st.contactType}, ${st.orbDeg}°) test: ${st.nemesis}`
        );
      }
    }
    if (h.rulerHouse != null && [6, 8, 12].includes(h.rulerHouse)) {
      limitations.push(`House ${h.house} lord ${h.ruler} sits in Dusthana H${h.rulerHouse}, tying this concentration to relentless craft, testing, or scrutiny.`);
    }
    if (limitations.length === 0) {
      limitations.push("Concentration creates intensity and over-identification risk if neglected houses are starved.");
    }

    const stelliumStarPlan = buildFixedStarSynthesisPlan(starHits, chart);
    const independentStarAxesHere = stelliumStarPlan.witnessSummary.domainLevelIndependentAxes;
    const hasRoyalAxisHere = stelliumStarPlan.domainGroups.some(g =>
      g.witnessClusters.some(cl => cl.isRoyalAxis)
    );

    const score =
      45 +
      bodies.length * 8 +
      axes.size * 5 +
      (h.bhavaBalaRank != null ? (13 - h.bhavaBalaRank) * 2 : 0) +
      peakBavBodies.length * 6 +
      (hasRoyalAxisHere ? 8 : 0) +
      Math.min(independentStarAxesHere, 4) * 3;

    const starNamesHere = Array.from(new Set(starHits.map(s => s.starName)));
    const bodiesWithSigns = bodies.map(b => {
      const t = traitByBody.get(b);
      return t ? `${b} in ${t.sign}` : b;
    });
    const prioritizedStarHits = [
      ...royalStarHits,
      ...starHits.filter(s => !s.isRoyalStar),
    ];
    const compactStarContactsHere = prioritizedStarHits
      .slice(0, 6)
      .map(r => `${r.body} ${r.contactType} ${r.isRoyalStar ? "Royal Star " : ""}${r.starName} (${r.orbDeg}°)`)
      .join("; ");
    rawConfigs.push({
      id: `config:stellium-h${h.house}`,
      title: `House ${h.house} Multi-Planet Concentration (${bodiesWithSigns.join(" + ")})${royalStarHits.length ? ` · Royal Star ${Array.from(new Set(royalStarHits.map(r => r.starName))).join("/")}` : starNamesHere.length ? ` · Fixed Star ${starNamesHere.slice(0, 2).join("/")}` : ""}`,
      category: "stellium-hub",
      score: Number(score.toFixed(1)),
      bodies,
      houses: Array.from(new Set([h.house, ...ruledByOccupants])),
      independentWitnessAxes: Array.from(axes),
      evidenceIds: Array.from(evIds),
      summary: `${bodies.length} bodies (${bodiesWithSigns.join(", ")}) concentrate in House ${h.house} (${HOUSE_TOPIC_SHORT[h.house]}; house cusp ${h.sign}, ruler ${h.ruler} in H${h.rulerHouse ?? "?"}). ${h.bhavaBalaRank != null ? `Bhava Bala #${h.bhavaBalaRank}/12 (${h.bhavaBalaVirupas}v). ` : ""}${h.savScore != null ? `SAV ${h.savScore}. ` : ""}${peakBavBodies.length ? `Peak BAV on ${peakBavBodies.join(", ")}. ` : ""}${karakasHere.length ? `Karakas: ${karakasHere.join(", ")}. ` : ""}${ruledByOccupants.length ? `Entwines ruled Houses H${ruledByOccupants.join(", H")}. ` : ""}${clusterYogas.length ? `Yogas: ${clusterYogas.slice(0, 3).map(y => y.name).join("; ")}. ` : ""}${tightAspectsHere.length ? `Exact aspects (≤2°): ${tightAspectsHere.slice(0, 4).join("; ")}. ` : ""}${compactStarContactsHere ? `Top active fixed-star contacts (${starHits.length} total): ${compactStarContactsHere}.` : ""}`,
      divisionalCorroboration: divCorrob.slice(0, 4),
      limitationsAndMitigations: limitations,
      strengthVsOutcomeNote:
        royalStarHits.length > 0
          ? "Chart-relative concentration corroborated by active Royal Star planetary contacts signals exceptional creative/original distinction and considerable potential scale of public recognition paired with demanding standards—yet does not guarantee celebrity or ease on its own without timing, craft, and context."
          : starHits.length > 0
            ? "Chart-relative concentration corroborated by active fixed-star planetary aspects sharpens and distinguishes this arena's expression; real-world scale still depends on Dasha timing, craft, and context."
            : "Chart-relative concentration indicates exceptional creative/functional focus in this arena; real-world scale still depends on Dasha timing, skill development, and historical opportunity.",
    });
  }

  // 3b. Parivartana / Mutual Sign Exchange Circuits
  const parivartanaYogas = detectedYogas.filter(y => y.yogaId.startsWith("parivartana-"));
  for (const py of parivartanaYogas) {
    const [p1, p2] = py.involvedBodies;
    const r1 = dominantPlanets.find(x => x.planet === p1);
    const r2 = dominantPlanets.find(x => x.planet === p2);
    const axes = new Set<string>(["parivartana-mutual-reception", "house-lordship-circuit"]);
    const evIds = new Set<string>(["matrix:vedic-yogas", "matrix:dignities-receptions", "matrix:entwinement"]);
    if (r1?.shadbalaRank === 1 || r2?.shadbalaRank === 1 || (r1?.shadbalaRank ?? 7) <= 3 || (r2?.shadbalaRank ?? 7) <= 3) {
      axes.add("shadbala-leader");
      evIds.add("matrix:shadbala");
    }
    if ((r1?.bavScore ?? 0) >= 6 || (r2?.bavScore ?? 0) >= 6) {
      axes.add("ashtakavarga-bav-peak");
      evIds.add("matrix:ashtakavarga");
    }
    const divCorrob = [p1, p2]
      .map(p => {
        const d9 = getDivPlacement("D9", p);
        const d10 = getDivPlacement("D10", p);
        return d9 || d10 ? `${p}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""} ${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`.trim() : null;
      })
      .filter((x): x is string => Boolean(x));
    if (divCorrob.length) {
      axes.add("divisional-d9-d10");
      evIds.add("matrix:divisional-charts");
    }
    const score = 58 + axes.size * 5 + (py.status === "formed-strong" ? 10 : 4);
    rawConfigs.push({
      id: `config:${py.yogaId}`,
      title: `${py.name} (Houses ${py.housesInvolved.join(" ↔ ")})`,
      category: "parivartana-circuit",
      score: Number(score.toFixed(1)),
      bodies: py.involvedBodies,
      houses: py.housesInvolved,
      independentWitnessAxes: Array.from(axes),
      evidenceIds: Array.from(evIds),
      summary: `${py.classicalExplanation} ${r1 ? `${p1} Shadbala #${r1.shadbalaRank ?? "?"}/7${r1.bavScore != null ? `, BAV ${r1.bavScore}/8` : ""}` : ""}; ${r2 ? `${p2} Shadbala #${r2.shadbalaRank ?? "?"}/7${r2.bavScore != null ? `, BAV ${r2.bavScore}/8` : ""}` : ""}.`,
      divisionalCorroboration: divCorrob,
      limitationsAndMitigations: [py.cancellationOrModificationNote],
      strengthVsOutcomeNote:
        "A Parivartana binds two life arenas into a permanent reciprocal engine; where a Dusthana participates (Dainya), extraordinary refinement coexists with chronic work/health/scrutiny pressure.",
    });
  }

  // 3c. Rahu-Ketu Nodal Axis & BPHS Angular/Trinal Nodal Amplification
  if (chart.northNode && chart.southNode) {
    const rahuHouse = chart.northNode.agentHouse ?? chart.northNode.house;
    const ketuHouse = chart.southNode.agentHouse ?? chart.southNode.house;
    const rahuSign = ZODIAC_SIGNS[Math.floor(normalizeLongitude(chart.northNode.longitude) / 30)];
    const ketuSign = ZODIAC_SIGNS[Math.floor(normalizeLongitude(chart.southNode.longitude) / 30)];
    const rahuDisp = SIGN_RULERS_CLASSICAL[rahuSign] ?? "Saturn";
    const ketuDisp = SIGN_RULERS_CLASSICAL[ketuSign] ?? "Saturn";
    const nodalYogas = detectedYogas.filter(y => y.yogaId.startsWith("bphs-nodal-kt-"));
    const conjoinedPlanets = Array.from(
      new Set(
        chart.movingBodies
          .filter(b => {
            const dR = Math.min(Math.abs(b.longitude - chart.northNode.longitude) % 360, 360 - (Math.abs(b.longitude - chart.northNode.longitude) % 360));
            const dK = Math.min(Math.abs(b.longitude - chart.southNode.longitude) % 360, 360 - (Math.abs(b.longitude - chart.southNode.longitude) % 360));
            return dR <= 12 || dK <= 12;
          })
          .map(b => b.name)
      )
    );
    const axes = new Set<string>(["nodal-karmic-axis", "nodal-dispositor-chain"]);
    const evIds = new Set<string>(["soul-journey:nodal-axis", "matrix:rahu-ketu"]);
    if (nodalYogas.length > 0) {
      axes.add("bphs-nodal-kendra-trikona-amplification");
      evIds.add("matrix:vedic-yogas");
    }
    if (conjoinedPlanets.length > 0) {
      axes.add("planetary-conjunction-to-node");
      evIds.add("matrix:planetary-placements");
    }
    const rahuHouseRank = dominantHouses.find(x => x.house === rahuHouse);
    if (rahuHouseRank && (rahuHouseRank.bhavaBalaRank ?? 12) <= 4) {
      axes.add("bhava-bala-strength");
      evIds.add("matrix:bhava-bala");
    }
    const divCorrob = ["Rahu", "Ketu", ...conjoinedPlanets]
      .slice(0, 4)
      .map(b => {
        const d9 = getDivPlacement("D9", b);
        const d10 = getDivPlacement("D10", b);
        return d9 || d10 ? `${b}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""} ${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`.trim() : null;
      })
      .filter((x): x is string => Boolean(x));
    if (divCorrob.length) {
      axes.add("divisional-d9-d10");
      evIds.add("matrix:divisional-charts");
    }

    const score =
      52 +
      axes.size * 5 +
      ([1, 4, 7, 10].includes(rahuHouse) ? 10 : 4) +
      nodalYogas.length * 10 +
      conjoinedPlanets.length * 5;

    rawConfigs.push({
      id: "config:nodal-karmic-axis",
      title: `Rahu-Ketu Karmic Axis: Ketu H${ketuHouse} (${ketuSign}) → Rahu H${rahuHouse} (${rahuSign})${conjoinedPlanets.length ? ` + ${conjoinedPlanets.join(", ")}` : ""}`,
      category: "nodal-amplifier",
      score: Number(score.toFixed(1)),
      bodies: Array.from(new Set(["Ketu", "Rahu", ...conjoinedPlanets, rahuDisp, ketuDisp])),
      houses: Array.from(new Set([ketuHouse, rahuHouse, ...conjoinedPlanets.flatMap(p => ruledMap.get(p) ?? [])])),
      independentWitnessAxes: Array.from(axes),
      evidenceIds: Array.from(evIds),
      summary: `Ketu in H${ketuHouse} ${ketuSign} (${chart.southNode.overlay?.nakshatra ?? ""} P${chart.southNode.overlay?.pada ?? ""}, host ${ketuDisp} in H${traitByBody.get(ketuDisp)?.house ?? "?"}) marks inherited mastery to outgrow; Rahu in H${rahuHouse} ${rahuSign} (${chart.northNode.overlay?.nakshatra ?? ""} P${chart.northNode.overlay?.pada ?? ""}, host ${rahuDisp} in H${traitByBody.get(rahuDisp)?.house ?? "?"}) marks the unfamiliar evolutionary frontier. ${conjoinedPlanets.length ? `Closely joined with ${conjoinedPlanets.join(", ")} (ruling H${Array.from(new Set(conjoinedPlanets.flatMap(p => ruledMap.get(p) ?? []))).join(", H") || "none"}). ` : ""}${nodalYogas.length ? nodalYogas.map(y => y.classicalExplanation).join(" ") : ""}`,
      divisionalCorroboration: divCorrob,
      limitationsAndMitigations: [
        ...(nodalYogas.length ? nodalYogas.map(y => y.cancellationOrModificationNote) : []),
        "Nodal magnetism amplifies hunger, unconventional scale, and public projection while creating boundary fatigue or disillusionment if mistaken for calm stability.",
      ],
      strengthVsOutcomeNote:
        "Nodal Kendra/Trikona amplification signals high-voltage public/karmic visibility potential paired with volatility; never equate nodal reach with simple personal peace.",
    });
  }

  // 3d. Classical Vedic Yoga Cluster (Saraswati, Raja, Dhana, Mahapurusha, Gaja Kesari, Lakshmi, Amala, Vipareeta)
  const nonParivartanaNonNodalYogas = detectedYogas.filter(
    y => !y.yogaId.startsWith("parivartana-") && !y.yogaId.startsWith("bphs-nodal-kt-")
  );
  if (nonParivartanaNonNodalYogas.length > 0) {
    const strongYogas = nonParivartanaNonNodalYogas.filter(y => y.status === "formed-strong");
    const bodies = Array.from(new Set(nonParivartanaNonNodalYogas.flatMap(y => y.involvedBodies)));
    const houses = Array.from(new Set(nonParivartanaNonNodalYogas.flatMap(y => y.housesInvolved)));
    const axes = new Set<string>(["classical-vedic-yogas", "house-lord-alignment"]);
    if (strongYogas.length > 0) axes.add("unimpeded-yoga-dignity");
    const evIds = ["matrix:vedic-yogas", "matrix:house-lordships"];
    const score = 46 + strongYogas.length * 8 + nonParivartanaNonNodalYogas.length * 4;
    rawConfigs.push({
      id: "config:vedic-yoga-cluster",
      title: `Classical Vedic Yoga Architecture (${nonParivartanaNonNodalYogas.length} Detected: ${nonParivartanaNonNodalYogas.slice(0, 3).map(y => y.name.split(" (")[0]).join(", ")})`,
      category: "yoga-cluster",
      score: Number(score.toFixed(1)),
      bodies,
      houses,
      independentWitnessAxes: Array.from(axes),
      evidenceIds: evIds,
      summary: nonParivartanaNonNodalYogas
        .slice(0, 5)
        .map(y => `${y.name} [${y.status}]: ${y.classicalExplanation}`)
        .join(" | "),
      divisionalCorroboration: bodies
        .slice(0, 4)
        .map(b => {
          const d9 = getDivPlacement("D9", b);
          const d10 = getDivPlacement("D10", b);
          return d9 || d10 ? `${b}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""} ${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`.trim() : null;
        })
        .filter((x): x is string => Boolean(x)),
      limitationsAndMitigations: nonParivartanaNonNodalYogas
        .slice(0, 4)
        .map(y => `${y.name.split(" (")[0]}: ${y.cancellationOrModificationNote}`),
      strengthVsOutcomeNote:
        "Vedic yogas indicate latent structural aptitude and potential timing yield during their lords' Dashas—never automatic guarantees of wealth, celebrity, or ease.",
    });
  }

  // 3e. #1 Shadbala / Atmakaraka / Amatyakaraka Lead Planet Hub
  const leadPlanet = dominantPlanets[0];
  if (leadPlanet) {
    const trait = traitByBody.get(leadPlanet.planet);
    const axes = new Set<string>(["dominant-planet-composite"]);
    const evIds = new Set<string>(["matrix:planetary-placements"]);
    if (leadPlanet.shadbalaRank != null) {
      axes.add("shadbala-strength");
      evIds.add("matrix:shadbala");
    }
    if (leadPlanet.charaKaraka) axes.add("jaimini-chara-karaka");
    if (leadPlanet.bavScore != null && leadPlanet.bavScore >= 5) {
      axes.add("ashtakavarga-bav");
      evIds.add("matrix:ashtakavarga");
    }
    if (leadPlanet.tightAspectCount > 0) {
      axes.add("exact-natal-aspect");
      evIds.add("matrix:entwinement");
    }
    if (leadPlanet.d9Sign || leadPlanet.d10Sign) {
      axes.add("divisional-d9-d10");
      evIds.add("matrix:divisional-charts");
    }
    const starHits = verifiedFixedStars.filter(s => s.body === leadPlanet.planet);
    if (starHits.length > 0) {
      axes.add("fixed-star-contact");
      for (const st of starHits) evIds.add(st.evidenceId);
    }

    rawConfigs.push({
      id: `config:lead-planet-${leadPlanet.planet.toLowerCase()}`,
      title: `Primary Planetary Engine: ${leadPlanet.planet} in ${leadPlanet.sign} H${leadPlanet.house}${leadPlanet.charaKaraka ? ` [${leadPlanet.charaKaraka}]` : ""}`,
      category: "peak-planet-hub",
      score: Number((42 + leadPlanet.score * 0.45 + axes.size * 4).toFixed(1)),
      bodies: [leadPlanet.planet],
      houses: Array.from(new Set([leadPlanet.house, ...leadPlanet.rulesHouses])),
      independentWitnessAxes: Array.from(axes),
      evidenceIds: Array.from(evIds),
      summary: `${leadPlanet.callout}. Nakshatra ${trait?.nakshatraName ?? "?"} P${trait?.nakshatraPada ?? "?"}. Tight aspects: ${(trait?.activeAspects ?? []).filter(a => parseAspectOrb(a) <= 3.0).slice(0, 4).join("; ") || "none within 3°"}.${starHits.length ? ` Fixed stars: ${starHits.map(s => `${s.starName} (${s.orbDeg}°)`).join(", ")}.` : ""}`,
      divisionalCorroboration: [
        ...(leadPlanet.d9Sign ? [`D9 Navamsha: ${leadPlanet.d9Sign}`] : []),
        ...(leadPlanet.d10Sign ? [`D10 Dashamsha: ${leadPlanet.d10Sign}`] : []),
      ],
      limitationsAndMitigations: [
        ...(trait?.activeAspects ?? [])
          .filter(a => /\b(square|opposition)\b/i.test(a) && parseAspectOrb(a) <= 4.5)
          .slice(0, 2)
          .map(a => `Tension aspect: ${leadPlanet.planet} ${a}`),
        ...(leadPlanet.rulesHouses.some(h => [6, 8, 12].includes(h))
          ? [`Also carries Dusthana house lordship (H${leadPlanet.rulesHouses.filter(h => [6, 8, 12].includes(h)).join(",H")}), mixing power with strain.`]
          : []),
      ],
      strengthVsOutcomeNote:
        "High planetary strength shows durable capacity and visibility in this planet's houses; balance against the chart's weakest planets and hard aspects.",
    });
  }

  // 3e-bis. Core Luminary & Ascendant Human Portrait Backbone (Sun + Moon + Ascendant + tight luminary contacts)
  const sunTrait = traitByBody.get("Sun");
  const moonTrait = traitByBody.get("Moon");
  const ascSign =
    chart.ascendant && Number.isFinite(chart.ascendant.longitude)
      ? ZODIAC_SIGNS[Math.floor(normalizeLongitude(chart.ascendant.longitude) / 30)]
      : null;
  if (sunTrait && moonTrait) {
    const sunTight = sunTrait.activeAspects.filter(a => parseAspectOrb(a) <= (isHardAspect(a) ? 4.0 : 3.0));
    const moonTight = moonTrait.activeAspects.filter(a => parseAspectOrb(a) <= (isHardAspect(a) ? 4.0 : 3.0));
    const sunRules = ruledMap.get("Sun") ?? [];
    const moonRules = ruledMap.get("Moon") ?? [];
    const luminaryAxes = new Set<string>(["sun-moon-ascendant-core", "luminary-house-rulership"]);
    const luminaryEvIds = new Set<string>(["matrix:planetary-placements", "matrix:house-lordships"]);
    if (sunTight.length > 0 || moonTight.length > 0) {
      luminaryAxes.add("tight-luminary-aspect");
      luminaryEvIds.add("matrix:entwinement");
    }
    const sunHard = sunTight.filter(a => isHardAspect(a));
    const moonHard = moonTight.filter(a => isHardAspect(a));
    const luminaryScore = Number(
      (
        82 +
        Math.min(sunTight.length + moonTight.length, 4) * 5 +
        (sunHard.some(a => parseAspectOrb(a) <= 1.5) ? 10 : 0) +
        (moonHard.length > 0 ? 6 : 0) +
        ([1, 4, 7, 10, 12, 8, 6].includes(moonTrait.house) ? 4 : 0)
      ).toFixed(1)
    );
    const luminaryLimits: string[] = [];
    if (sunHard.length > 0) luminaryLimits.push(`Core identity under direct pressure: Sun (H${sunTrait.house}) ${sunHard.slice(0, 2).join("; ")}.`);
    if (moonHard.length > 0) luminaryLimits.push(`Private emotional core under direct pressure: Moon (H${moonTrait.house}) ${moonHard.slice(0, 2).join("; ")}.`);
    if ([6, 8, 12].includes(sunTrait.house) || [6, 8, 12].includes(moonTrait.house)) {
      luminaryLimits.push(
        `Luminary placement in a demanding or hidden house (${[sunTrait.house, moonTrait.house].filter(h => [6, 8, 12].includes(h)).map(h => `H${h}`).join(", ")}) means outward radiance coexists with relentless private scrutiny, solitude, or emotional weight.`
      );
    }
    rawConfigs.push({
      id: "config:luminary-core",
      title: `Core Human Portrait (Sun, Moon & Rising): Sun in ${sunTrait.sign} H${sunTrait.house}${sunTight[0] ? ` (${sunTight[0]})` : ""} · Moon in ${moonTrait.sign} H${moonTrait.house}${moonTight[0] ? ` (${moonTight[0]})` : ""}${ascSign ? ` · ${ascSign} Rising` : ""}`,
      category: "luminary-core",
      score: luminaryScore,
      bodies: ["Sun", "Moon"],
      houses: Array.from(new Set([1, sunTrait.house, moonTrait.house, ...sunRules, ...moonRules])),
      independentWitnessAxes: Array.from(luminaryAxes),
      evidenceIds: Array.from(luminaryEvIds),
      summary:
        `${ascSign ? `Ascendant in ${ascSign} (${chart.ascendant?.display ?? ascSign}, ${chart.ascendant?.overlay?.nakshatra ?? ""} P${chart.ascendant?.overlay?.pada ?? ""}) sets how the world immediately feels you. ` : ""}` +
        `Sun in ${sunTrait.sign} House ${sunTrait.house} (${HOUSE_TOPIC_SHORT[sunTrait.house]}${sunRules.length ? `, rules H${sunRules.join(",H")}` : ""}; ${sunTrait.nakshatraName} P${sunTrait.nakshatraPada})${sunTight.length ? ` forms tight aspects: ${sunTight.slice(0, 3).join("; ")}` : ""}. ` +
        `Moon in ${moonTrait.sign} House ${moonTrait.house} (${HOUSE_TOPIC_SHORT[moonTrait.house]}${moonRules.length ? `, rules H${moonRules.join(",H")}` : ""}; ${moonTrait.nakshatraName} P${moonTrait.nakshatraPada})${moonTight.length ? ` forms tight aspects: ${moonTight.slice(0, 3).join("; ")}` : ""}.`,
      divisionalCorroboration: ["Sun", "Moon"]
        .map(b => {
          const d9 = getDivPlacement("D9", b);
          const d10 = getDivPlacement("D10", b);
          return d9 || d10 ? `${b}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""} ${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`.trim() : null;
        })
        .filter((x): x is string => Boolean(x)),
      limitationsAndMitigations:
        luminaryLimits.length > 0
          ? luminaryLimits
          : ["Keep public drive and private emotional needs balanced so one does not quietly starve the other."],
      strengthVsOutcomeNote:
        "Sun, Moon, and Rising anchor the person's lived temperament, emotional vulnerability, and daily drive; their real-world expression reveals deep potential and pressure depending on the rest of the chart.",
    });
  }

  // 3e-ter. Exact Planetary Aspect Engine (tightest major aspects <= 2.2° orb among planets)
  const personalSet = new Set(["Sun", "Moon", "Mercury", "Venus", "Mars"]);
  const exactPlanetAspects: Array<{
    p1: string;
    p2: string;
    h1: number;
    h2: number;
    sign1: string;
    sign2: string;
    aspect: string;
    orb: number;
    isPersonal: boolean;
  }> = [];
  const seenExactPairs = new Set<string>();
  for (const trait of personaMatrix.filter(t => !/Ascendant|Descendant|Midheaven|Imum Coeli|Node/i.test(t.planet))) {
    for (const asp of trait.activeAspects) {
      const orb = parseAspectOrb(asp);
      if (orb > 2.2) continue;
      const m = asp.match(/^(Conjunction|Opposition|Square|Trine|Sextile)\s+([A-Za-z]+)\s*\(/i);
      if (!m) continue;
      const other = m[2].trim();
      if (/Ascendant|Descendant|Midheaven|Imum Coeli|Node/i.test(other)) continue;
      const key = [trait.planet, other].sort().join("::") + "::" + m[1].toLowerCase();
      if (seenExactPairs.has(key)) continue;
      seenExactPairs.add(key);
      const otherTrait = traitByBody.get(other);
      exactPlanetAspects.push({
        p1: trait.planet,
        p2: other,
        h1: trait.house,
        h2: otherTrait?.house ?? 0,
        sign1: trait.sign,
        sign2: otherTrait?.sign ?? "",
        aspect: m[1].toLowerCase(),
        orb,
        isPersonal: personalSet.has(trait.planet) || personalSet.has(other),
      });
    }
  }
  exactPlanetAspects.sort(
    (a, b) => Number(b.isPersonal) - Number(a.isPersonal) || a.orb - b.orb
  );
  if (exactPlanetAspects.length > 0) {
    const topExact = exactPlanetAspects.slice(0, 5);
    const exactBodies = Array.from(new Set(topExact.flatMap(a => [a.p1, a.p2])));
    const exactHouses = Array.from(new Set(topExact.flatMap(a => [a.h1, a.h2]).filter(h => h > 0)));
    const exactScore = Number(
      (78 + Math.min(topExact.length, 4) * 4 + (topExact[0].orb <= 0.8 ? 8 : 3)).toFixed(1)
    );
    rawConfigs.push({
      id: "config:exact-aspect-engine",
      title: `Tightest Planetary Wiring (${topExact.slice(0, 3).map(a => `${a.p1} ${a.aspect} ${a.p2} ${a.orb.toFixed(2)}°`).join(" · ")})`,
      category: "exact-aspect-engine",
      score: exactScore,
      bodies: exactBodies,
      houses: exactHouses,
      independentWitnessAxes: ["exact-natal-aspect", "planetary-entwinement"],
      evidenceIds: ["matrix:entwinement", "matrix:planetary-placements"],
      summary: topExact
        .map(
          a =>
            `${a.p1} (${a.sign1} H${a.h1}) ${a.aspect} ${a.p2} (${a.sign2} H${a.h2}, ${a.orb.toFixed(2)}° orb)`
        )
        .join(" | "),
      divisionalCorroboration: [],
      limitationsAndMitigations: topExact
        .filter(a => a.aspect === "square" || a.aspect === "opposition")
        .map(a => `${a.p1} (H${a.h1}) ${a.aspect} ${a.p2} (H${a.h2}, ${a.orb.toFixed(2)}°) creates unmistakable everyday tension that cannot be bypassed passively.`),
      strengthVsOutcomeNote:
        "Sub-2° planetary aspects act like hardwired nervous circuits across the whole life; they reveal intense potential and recurring friction depending on the rest of the chart.",
    });
  }

  // 3f. Complete Active Fixed-Star Configurations across ALL 30 canonical fixed stars & ALL 5 major aspects.
  // Activation determines inclusion (zero silent omissions). Corroboration determines interpretive emphasis.
  const placementByBody = new Map(dossier.placements.map(pl => [pl.body, pl]));
  const dominantHouseSet = new Set(dominantHouses.slice(0, 3).map(h => h.house));
  const topPlanetSet = new Set(dominantPlanets.slice(0, 3).map(p => p.planet));

  const enrichedFixedStars: VerifiedFixedStarContact[] = verifiedFixedStars.map(star => {
    const trait = traitByBody.get(star.body);
    const pl = placementByBody.get(star.body);
    const pSignal = dominantPlanets.find(p => p.planet === star.body);
    const rulesHouses = ruledMap.get(star.body) ?? [];
    const bodySign = star.bodySign ?? trait?.sign ?? pl?.sign;
    const bodyHouse = star.bodyHouse ?? trait?.house ?? pl?.displayedHouse;
    const bodyDignity =
      pl?.dignityAndCondition?.conditionSummary ??
      trait?.sovereigntyTier ??
      "chart-evaluated dignity";

    const corroborating: string[] = [];
    const contradicting: string[] = [];

    // Check reinforcement from existing ranked configurations (stelliums, parivartana, yogas, nodal axis, lead planet)
    const reinforcingConfigs = rawConfigs.filter(cfg => cfg.bodies.includes(star.body));
    for (const rc of reinforcingConfigs) {
      corroborating.push(`${rc.title} (${rc.category})`);
    }
    const matchingYogas = detectedYogas.filter(y => y.involvedBodies.includes(star.body));
    for (const y of matchingYogas.slice(0, 2)) {
      corroborating.push(`Vedic Yoga: ${y.name}`);
    }
    if (bodyHouse != null && dominantHouseSet.has(bodyHouse)) {
      corroborating.push(`Placed in top-ranked House ${bodyHouse} (${HOUSE_TOPIC_SHORT[bodyHouse]})`);
    }
    if (topPlanetSet.has(star.body)) {
      corroborating.push(`${star.body} ranks among the chart's top 3 planetary engines`);
    }
    if (pSignal?.shadbalaRank != null && pSignal.shadbalaRank <= 2) {
      corroborating.push(`Strong Shadbala (#${pSignal.shadbalaRank}/7, ${pSignal.shadbalaAdequacy}× required)`);
    }
    if (pSignal?.bavScore != null && pSignal.bavScore >= 5) {
      corroborating.push(`High BAV bindu support (${pSignal.bavScore}/8)`);
    }

    // Check contradicting or tempering testimony
    if (pSignal?.shadbalaRank != null && pSignal.shadbalaRank >= 6) {
      contradicting.push(
        `Low Shadbala (#${pSignal.shadbalaRank}/7, ${pSignal.shadbalaAdequacy}× required) requires conscious discipline to sustain this star's demands`
      );
    }
    if (bodyHouse != null && weakestHouse && bodyHouse === weakestHouse.house) {
      contradicting.push(`Located in the chart's lowest Bhava Bala house (H${bodyHouse})`);
    }
    const hardPlanetAspects = (trait?.activeAspects ?? [])
      .filter(a => /\b(square|opposition)\b/i.test(a) && parseAspectOrb(a) <= 4.0)
      .slice(0, 2);
    for (const ha of hardPlanetAspects) {
      contradicting.push(`Natal friction aspect: ${star.body} ${ha}`);
    }
    if (rulesHouses.some(rh => [6, 8, 12].includes(rh))) {
      contradicting.push(
        `Dusthana house lordship (H${rulesHouses.filter(rh => [6, 8, 12].includes(rh)).join(",H")}) adds trials, craft pressure, or scrutiny`
      );
    }
    if (star.contactType === "square" || star.contactType === "opposition") {
      contradicting.push(
        `Hard ${star.contactType} aspect (${star.orbDeg}°) forces active tension and external testing rather than passive ease`
      );
    }
    contradicting.push(`Star nemesis/test: ${star.nemesis}`);

    const uniqueCorrob = Array.from(new Set(corroborating));
    const uniqueContra = Array.from(new Set(contradicting));

    const aspectWeight =
      star.contactType === "conjunction"
        ? 18
        : star.contactType === "opposition" || star.contactType === "square"
          ? 12
          : 9;
    const exactnessBonus = Math.max(0, Math.round((1 - star.orbDeg / (star.isRoyalStar ? 5.2 : 2.2)) * 14));
    const corrobScore = Number(
      (
        aspectWeight +
        exactnessBonus +
        (star.isRoyalStar ? 10 : 0) +
        Math.min(uniqueCorrob.length, 5) * 7
      ).toFixed(1)
    );
    const emphasisTier: FixedStarEmphasisTier =
      corrobScore >= 46 || (star.contactType === "conjunction" && uniqueCorrob.length >= 2)
        ? "primary"
        : uniqueCorrob.length >= 1 || star.orbDeg <= 1.0
          ? "supporting"
          : "standalone-active";

    return {
      ...star,
      bodySign,
      bodyHouse,
      bodyDignity,
      bodyRulesHouses: rulesHouses,
      corroboratingConfigurations: uniqueCorrob,
      contradictingOrLimitingFactors: uniqueContra,
      corroborationScore: corrobScore,
      emphasisTier,
    };
  });

  // Sort active stars by corroboration emphasis first, then orb tightness (every active contact retained!)
  enrichedFixedStars.sort(
    (a, b) =>
      (b.corroborationScore ?? 0) - (a.corroborationScore ?? 0) ||
      a.orbDeg - b.orbDeg
  );

  // Build pure-geometry coupling & domain synthesis grouping (deduplicates locked cross axes,
  // conjoined star clusters, and shared conjunct-planet hits without dropping a single active contact)
  const fixedStarSynthesisPlan = buildFixedStarSynthesisPlan(enrichedFixedStars, chart);
  const finalVerifiedFixedStars = fixedStarSynthesisPlan.enrichedContacts;

  if (finalVerifiedFixedStars.length > 0) {
    const primaryStars = finalVerifiedFixedStars.filter(s => s.emphasisTier === "primary");
    const royalContacts = finalVerifiedFixedStars.filter(s => s.isRoyalStar);
    const ws = fixedStarSynthesisPlan.witnessSummary;
    const starHouses = Array.from(
      new Set(
        finalVerifiedFixedStars
          .map(s => s.bodyHouse)
          .filter((h): h is number => typeof h === "number")
      )
    );
    const axes = new Set<string>(["active-fixed-star-configuration"]);
    if (royalContacts.length > 0) axes.add("royal-star-planetary-aspect");
    if (primaryStars.length > 0) axes.add("corroborated-stellar-emphasis");

    const topGroups = fixedStarSynthesisPlan.domainGroups.slice(0, 3);
    const headline = `Active Fixed-Star Planetary Configurations (${ws.totalActiveContacts} contacts across ${ws.uniqueActiveStars} stars → ${ws.domainLevelIndependentAxes} independent domain witness axes: ${topGroups.map(g => `H${g.house} ${g.bodies.join("/")}`).join(", ")})`;

    rawConfigs.push({
      id: "config:verified-fixed-stars",
      title: headline,
      category: "fixed-star-exact-aspect",
      score: Number(
        Math.min(
          68,
          38 +
            Math.min(ws.domainLevelIndependentAxes, 5) * 3 +
            (primaryStars.length > 0 ? 7 : 0) +
            (royalContacts.length > 0 ? 5 : 0) +
            (finalVerifiedFixedStars.some(s => s.orbDeg <= 1.2) ? 3 : 0)
        ).toFixed(1)
      ),
      bodies: Array.from(new Set(finalVerifiedFixedStars.map(s => s.body))),
      houses: starHouses,
      independentWitnessAxes: Array.from(axes),
      evidenceIds: Array.from(new Set(["matrix:fixed-stars", ...finalVerifiedFixedStars.map(s => s.evidenceId)])),
      // Lossless domain-grouped contact index without repeating thousands of chars of corporate catalog text
      summary: `${ws.inflationGuardrailNote} ` +
        fixedStarSynthesisPlan.domainGroups
          .map(
            g =>
              `[H${g.house} ${g.bodies.join("+")}: ${g.totalContacts} contacts → ${g.domainIndependentWitnessCount} independent axes] ` +
              g.witnessClusters
                .map(cl => `${cl.label} (${cl.contacts.map(s => `${s.body} ${s.contactType} ${s.starName} ${s.orbDeg}°`).join(", ")})`)
                .join(" | ")
          )
          .join(" || "),
      divisionalCorroboration: Array.from(new Set(finalVerifiedFixedStars.map(s => s.body)))
        .map(b => {
          const d9 = getDivPlacement("D9", b);
          const d10 = getDivPlacement("D10", b);
          return d9 || d10 ? `${b}: ${d9 ? `D9 ${d9.sign} H${d9.house}` : ""} ${d10 ? `D10 ${d10.sign} H${d10.house}` : ""}`.trim() : null;
        })
        .filter((x): x is string => Boolean(x)),
      limitationsAndMitigations: finalVerifiedFixedStars
        .slice(0, 4)
        .map(s => `${s.starName} (${s.body} ${s.contactType}, ${s.orbDeg}°) test: ${s.nemesis}`),
      strengthVsOutcomeNote:
        "Activation determines inclusion across the entire canonical fixed-star catalog; corroboration and geometric independence determine emphasis; synthesis determines expression. Geometrically coupled contacts (such as locked cross axes or narrow stellar clusters) are blended as one witness axis rather than multiplied; even tight Royal or bright fixed-star contacts indicate symbolic potential and do not guarantee celebrity, wealth, or effortless real-world outcomes.",
    });
  }

  const rankedConfigurations: RankedConfiguration[] = [...rawConfigs]
    .sort((a, b) => b.score - a.score)
    .map((cfg, idx) => ({ ...cfg, rank: idx + 1 }));

  // 4. Major Contradictions & Mitigating Testimony
  const contradictionsAndMitigations: ContradictionMitigation[] = [];

  if (dominantHouses[0] && weakestHouse && dominantHouses[0].house !== weakestHouse.house) {
    contradictionsAndMitigations.push({
      id: "tension:bhava-bala-polarity",
      title: `Peak vs. Drained Life Arena (H${dominantHouses[0].house} vs. H${weakestHouse.house})`,
      strongPole: `H${dominantHouses[0].house} ${dominantHouses[0].sign} (${HOUSE_TOPIC_SHORT[dominantHouses[0].house]}): rank #1 overall${dominantHouses[0].bhavaBalaVirupas != null ? `, Bhava Bala ${dominantHouses[0].bhavaBalaVirupas}v (#${dominantHouses[0].bhavaBalaRank}/12)` : ""}.`,
      limitingPole: `H${weakestHouse.house} ${weakestHouse.sign} (${HOUSE_TOPIC_SHORT[weakestHouse.house]}): weakest structural support${weakestHouse.bhavaBalaVirupas != null ? `, Bhava Bala ${weakestHouse.bhavaBalaVirupas}v (#${weakestHouse.bhavaBalaRank}/12)` : ""}${weakestHouse.savScore != null ? `, SAV ${weakestHouse.savScore}` : ""}.`,
      evidenceIds: ["matrix:bhava-bala", "matrix:ashtakavarga"],
      interpretiveGuardrail:
        "Show the real trade-off: extraordinary strength in the peak arena does not automatically heal or stabilize the chart's most drained house.",
    });
  }

  const strongestClassical = dominantPlanets.find(p => classical7Set.has(p.planet));
  if (strongestClassical && weakestClassicalPlanet && strongestClassical.planet !== weakestClassicalPlanet.planet) {
    contradictionsAndMitigations.push({
      id: "tension:shadbala-polarity",
      title: `Strongest vs. Weakest Classical Graha (${strongestClassical.planet} vs. ${weakestClassicalPlanet.planet})`,
      strongPole: `${strongestClassical.planet} in ${strongestClassical.sign} H${strongestClassical.house} (Shadbala #${strongestClassical.shadbalaRank ?? "?"}/7, adequacy ${strongestClassical.shadbalaAdequacy ?? "?"}x, rules H${strongestClassical.rulesHouses.join(",H") || "none"}).`,
      limitingPole: `${weakestClassicalPlanet.planet} in ${weakestClassicalPlanet.sign} H${weakestClassicalPlanet.house} (Shadbala #${weakestClassicalPlanet.shadbalaRank ?? "?"}/7, adequacy ${weakestClassicalPlanet.shadbalaAdequacy ?? "?"}x, rules H${weakestClassicalPlanet.rulesHouses.join(",H") || "none"}${weakestClassicalPlanet.bavScore != null ? `, BAV ${weakestClassicalPlanet.bavScore}/8` : ""}).`,
      evidenceIds: ["matrix:shadbala", "matrix:house-lordships"],
      interpretiveGuardrail:
        "Whenever the weakest classical planet's houses or Dashas activate, the person feels tangible friction, depletion, or harder rebuilding compared to their strongest planet.",
    });
  }

  // Tightest friction aspects (<= 4.0° square/opposition); conjunctions amplify, not friction.
  const exactHardAspects: Array<{ line: string; orb: number }> = [];
  const seenHardKeys = new Set<string>();
  for (const trait of personaMatrix.filter(t => classical7Set.has(t.planet))) {
    for (const asp of trait.activeAspects) {
      const isSqOpp = /\b(square|opposition)\b/i.test(asp);
      if (!isSqOpp) continue;
      const orb = parseAspectOrb(asp);
      if (orb > 4.0) continue;
      const otherMatch = asp.match(/(?:square|opposition|conjunction)\s+([A-Za-z ]+?)\s*\(/i);
      const other = otherMatch?.[1]?.trim() ?? asp;
      if (/Ascendant|Descendant|Midheaven|Imum Coeli|Node/i.test(other)) continue;
      const key = [trait.planet, other].sort().join("::");
      if (seenHardKeys.has(key)) continue;
      seenHardKeys.add(key);
      exactHardAspects.push({ line: `${trait.planet} (H${trait.house}) ${asp}`, orb });
    }
  }
  exactHardAspects.sort((a, b) => a.orb - b.orb);
  if (exactHardAspects.length > 0) {
    contradictionsAndMitigations.push({
      id: "tension:exact-hard-aspects",
      title: "Tightest Structural Friction Aspects",
      strongPole: `Dominant chart hubs (${rankedConfigurations.slice(0, 2).map(c => c.title.split(":")[0]).join(" & ")})`,
      limitingPole: exactHardAspects.slice(0, 4).map(x => x.line).join(" | "),
      evidenceIds: ["matrix:entwinement", "matrix:planetary-placements"],
      interpretiveGuardrail:
        "Tight squares and oppositions show where perfectionism, emotional solitude, appetite, money, or early discipline clash directly with the chart's strongest drive.",
    });
  }

  // 5. Chronological Vimshottari Dasha → Natal Configuration Activation Map
  const dashaConfigurationMap: DashaConfigurationActivation[] = [];
  const timeline = options.preparedInputs?.timeline ?? buildVimshottariTimeline(chart, effectiveAsOf);
  const birthMs = Date.parse(chart.utc);

  if (timeline.available && Number.isFinite(birthMs)) {
    const topConfigHouseSet = new Set(rankedConfigurations.slice(0, 3).flatMap(c => c.houses));
    const topConfigBodySet = new Set(rankedConfigurations.slice(0, 3).flatMap(c => c.bodies));

    for (const period of timeline.periods) {
      const pStartMs = Date.parse(period.start);
      const pEndMs = Date.parse(period.end);
      if (!Number.isFinite(pStartMs) || !Number.isFinite(pEndMs)) continue;
      const rawStartAge = (pStartMs - birthMs) / MS_PER_JULIAN_YEAR;
      const rawEndAge = (pEndMs - birthMs) / MS_PER_JULIAN_YEAR;
      if (rawEndAge <= 0) continue;
      if (rawStartAge > 95) break;

      const withinRecordedLifespan = !isHistoricalProfile || pStartMs <= endOfLifeMs;
      const clampedEndMs = isHistoricalProfile && pEndMs > endOfLifeMs && pStartMs <= endOfLifeMs ? endOfLifeMs : pEndMs;
      const clampedEndStr = isHistoricalProfile && pEndMs > endOfLifeMs && pStartMs <= endOfLifeMs
        ? endOfLifeDate!
        : period.end;
      const startAge = Math.max(0, Number(rawStartAge.toFixed(1)));
      const endAge = Number(((clampedEndMs - birthMs) / MS_PER_JULIAN_YEAR).toFixed(1));
      const birthYear = new Date(birthMs).getUTCFullYear();
      const startYear = rawStartAge < 0 ? birthYear : Number(period.start.slice(0, 4));
      const endYear = Number(clampedEndStr.slice(0, 4));

      const lordBodyName =
        period.lord === "Rahu"
          ? "North Node"
          : period.lord === "Ketu"
            ? "South Node"
            : period.lord;
      const pSignal = dominantPlanets.find(x => x.planet === period.lord);
      const trait = traitByBody.get(lordBodyName) ?? traitByBody.get(period.lord);
      const lordHouse = pSignal?.house ?? trait?.house ?? 0;
      const lordRules = ruledMap.get(period.lord) ?? [];

      // Timing-specific priority: the period lord's direct participation outranks
      // incidental house overlap. Retain every match, including indirect ones.
      const activationWeight = (cfg: (typeof rankedConfigurations)[number]) =>
        (cfg.bodies.includes(period.lord) || cfg.bodies.includes(lordBodyName) ? 100 : 0) +
        (lordRules.some(h => cfg.houses.includes(h)) ? 20 : 0) +
        (lordHouse > 0 && cfg.houses.includes(lordHouse) ? 10 : 0);
      const matchedConfigs = rankedConfigurations.filter(cfg => activationWeight(cfg) > 0)
        .sort((a, b) => activationWeight(b) - activationWeight(a));

      // Retain every eligible Antardasha, with activation reasons; no top-N sampling.
      const eligibleAds = period.antardashas.filter(ad => {
        const adStartMs = Date.parse(ad.start);
        const adEndMs = Date.parse(ad.end);
        if (!Number.isFinite(adStartMs) || !Number.isFinite(adEndMs) || adEndMs <= birthMs) return false;
        if (isHistoricalProfile && adStartMs > endOfLifeMs) return false;
        return true;
      });

      const scoredAds = eligibleAds.map(ad => {
        const adStartMs = Date.parse(ad.start);
        const adEndMs = Date.parse(ad.end);
        const adStartAge = Math.max(0, Number(((adStartMs - birthMs) / MS_PER_JULIAN_YEAR).toFixed(1)));
        const adEndAge = Number(((Math.min(adEndMs, isHistoricalProfile ? endOfLifeMs : adEndMs) - birthMs) / MS_PER_JULIAN_YEAR).toFixed(1));
        const adRules = ruledMap.get(ad.lord) ?? [];
        const adSignal = dominantPlanets.find(x => x.planet === ad.lord);
        const adHouse = adSignal?.house ?? traitByBody.get(ad.lord === "Rahu" ? "North Node" : ad.lord === "Ketu" ? "South Node" : ad.lord)?.house ?? 0;
        const reasons: string[] = [];
        let adScore = 0;
        if (ad.active) {
          adScore += 20;
          reasons.push("active at evaluation date");
        }
        if (ad.lord === period.lord) {
          adScore += 8;
          reasons.push("opening self-subperiod");
        }
        if (topConfigBodySet.has(ad.lord)) {
          adScore += 12;
          reasons.push(`triggers top configuration body ${ad.lord}`);
        }
        if (adHouse > 0 && topConfigHouseSet.has(adHouse)) {
          adScore += 8;
          reasons.push(`occupies peak House ${adHouse}`);
        }
        if (adRules.some(h => topConfigHouseSet.has(h))) {
          adScore += 6;
          reasons.push(`rules H${adRules.join(",H")}`);
        }
        if (adSignal?.charaKaraka?.startsWith("Atmakaraka") || adSignal?.charaKaraka?.startsWith("Amatyakaraka")) {
          adScore += 9;
          reasons.push(adSignal.charaKaraka);
        }
        return {
          ad,
          adScore,
          adStartAge,
          adEndAge,
          startYear: Number(ad.start.slice(0, 4)),
          endYear: Number(ad.end.slice(0, 4)),
          whyPivotal: reasons.join("; ") || `activates ${ad.lord} (H${adHouse || "?"})`,
        };
      });

      const pivotalAntardashas = scoredAds
        .sort((a, b) => a.adStartAge - b.adStartAge)
        .map(item => ({
          evidenceId: `vedic-dasha:ad:${period.lord.toLowerCase()}-${item.ad.lord.toLowerCase()}:${item.ad.start}`,
          lord: item.ad.lord,
          start: item.ad.start,
          end: item.ad.end,
          startYear: item.startYear,
          endYear: item.endYear,
          startAge: item.adStartAge,
          endAge: item.adEndAge,
          activeAtEvaluationDate: item.ad.active,
          whyPivotal: item.whyPivotal,
        }));

      const natalSummary = pSignal
        ? `${period.lord} in ${pSignal.sign} H${pSignal.house}${pSignal.rulesHouses.length ? ` (rules H${pSignal.rulesHouses.join(",H")})` : ""}${pSignal.charaKaraka ? ` [${pSignal.charaKaraka}]` : ""}${pSignal.shadbalaRank ? `, Shadbala #${pSignal.shadbalaRank}/7` : ""}${pSignal.bavScore != null ? `, BAV ${pSignal.bavScore}/8` : ""}${pSignal.d9Sign ? `, D9 ${pSignal.d9Sign}` : ""}${pSignal.d10Sign ? `, D10 ${pSignal.d10Sign}` : ""}`
        : `${period.lord} in ${trait?.formattedPosition ?? "natal chart"} H${lordHouse || "?"}${lordRules.length ? ` (rules H${lordRules.join(",H")})` : ""}`;

      if (!withinRecordedLifespan) continue;

      dashaConfigurationMap.push({
        evidenceId: `vedic-dasha:md:${period.lord.toLowerCase()}:${period.start}`,
        lord: period.lord,
        start: period.start,
        end: clampedEndStr,
        startYear,
        endYear,
        startAge,
        endAge,
        lifeStageLabel: classifyLifeStage(startAge, endAge),
        activeAtEvaluationDate: period.active,
        withinRecordedLifespan,
        natalSummary,
        activatedConfigurationIds: matchedConfigs.map(c => c.id),
        activatedConfigurationTitles: matchedConfigs.map(c => c.title),
        pivotalAntardashas,
      });
    }
  }

  const compensationIntelligence = buildCompensationIntelligence(chart, {
    birthName: options.birthName,
    precomputedVedicStrength: vedicStrength,
  });

  return {
    evaluationDate,
    ...(endOfLifeDate ? { endOfLifeDate } : {}),
    isHistoricalProfile,
    dominantHouses,
    ...(weakestHouse ? { weakestHouse } : {}),
    dominantPlanets,
    ...(weakestClassicalPlanet ? { weakestClassicalPlanet } : {}),
    rankedConfigurations,
    contradictionsAndMitigations,
    dashaConfigurationMap,
    verifiedFixedStars: finalVerifiedFixedStars,
    passiveFixedStars,
    fixedStarSynthesisPlan,
    detectedYogas,
    compensationIntelligence,
    consistencyAuditNotes,
  };
}
