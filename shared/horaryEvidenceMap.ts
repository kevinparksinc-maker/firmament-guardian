import type { HoraryChart } from "../server/horaryTypes";
import { formatLongitude } from "./hybrid";
import { HORARY_TOPICS } from "./horary";

export type EvidenceTier = "primary" | "supporting" | "contradictory" | "background";
export type EvidenceSourceLayer = "horary_traditional" | "god_view" | "natal_supplement";
export type EvidenceKind =
  | "house"
  | "angle"
  | "planet"
  | "aspect"
  | "fixed_star"
  | "natal_contact"
  | "perfection"
  | "radicality"
  | "timing";
export type EvidenceVisualTone = "gold" | "green" | "red" | "blue" | "silver" | "subdued";

export type OrreryFilterMode =
  | "relevant"
  | "all"
  | "primary"
  | "supporting"
  | "contradictory"
  | "natal_present"
  | "fixed_stars";

export type HoraryEvidenceAspectMeta = {
  first: string;
  second: string;
  aspect: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  orb: number;
  phase: "applying" | "separating" | "unclear";
  isHarmonious: boolean;
  fromLongitude: number;
  toLongitude: number;
  fromRing: "god" | "transit" | "natal";
  toRing: "god" | "transit" | "natal";
  fasterPlanet?: string;
  slowerPlanet?: string;
};

export type HoraryEvidenceItem = {
  id: string;
  kind: EvidenceKind;
  tier: EvidenceTier;
  sourceLayer: EvidenceSourceLayer;
  ring: "god" | "transit" | "natal";
  label: string;
  shortLabel: string;
  positionDisplay: string;
  longitude?: number;
  houseNumber?: number;
  planetName?: string;
  starName?: string;
  roleInQuestion: string;
  relationships: string[];
  judgmentContribution: string;
  plainLanguage: string;
  visualTone: EvidenceVisualTone;
  relatedIds: string[];
  aspectMeta?: HoraryEvidenceAspectMeta;
};

export type HoraryEvidenceMap = {
  question: string;
  hasNatal: boolean;
  primaryHouseNumbers: number[];
  supportingHouseNumbers: number[];
  primaryPlanetNames: string[];
  supportingPlanetNames: string[];
  contradictoryPlanetNames: string[];
  activeStarNames: string[];
  items: HoraryEvidenceItem[];
  sectionLinks: {
    answer: string[];
    happening: string[];
    next: string[];
    guidance: string[];
    timing: string[];
  };
  uncalculatedNotes: string[];
};

export type LinkedReadingParagraph = {
  id: string;
  sectionKey: "answer" | "happening" | "next" | "guidance";
  text: string;
  witnessIds: string[];
};

export type LinkedReadingSection = {
  key: "answer" | "happening" | "next" | "guidance";
  heading: string;
  paragraphs: LinkedReadingParagraph[];
  witnessIds: string[];
};

const HARMONIOUS_ASPECTS = new Set(["conjunction", "sextile", "trine"]);
const FRICTION_ASPECTS = new Set(["square", "opposition"]);
const CAUTION_STARS = new Set(["Algol", "Zubenelgenubi", "Antares", "Pleiades"]);
const HOUSE_PLAIN_THEMES: Record<number, string> = {
  1: "you, your stance, and your direct agency in the situation",
  2: "your money, resources, income, and practical security",
  3: "communication, messages, siblings, local travel, and paperwork",
  4: "home, family roots, real estate, and private foundation",
  5: "creative work, children, romance, and personal ventures",
  6: "daily work, routines, health, service, and practical fixes",
  7: "partners, relationships, contracts, and the other person",
  8: "shared finances, obligations, debts, and deep turning points",
  9: "long-range plans, study, travel, publishing, and legal perspective",
  10: "career, reputation, authority, leadership, and public outcome",
  11: "friends, allies, networks, audience, and future hopes",
  12: "hidden factors, private stress, blind spots, and behind-the-scenes work",
};

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function uniqueStrings(values: Array<string | undefined | null>): string[] {
  return Array.from(new Set(values.filter((v): v is string => Boolean(v))));
}

function isHarmoniousAspect(aspect: string): boolean {
  return HARMONIOUS_ASPECTS.has(aspect.toLowerCase());
}

function aspectPlainPhrase(aspect: string, phase: string): string {
  const direction =
    phase === "applying"
      ? "is actively moving closer toward"
      : phase === "separating"
        ? "has already moved past"
        : "stands in";
  switch (aspect.toLowerCase()) {
    case "conjunction":
      return `${direction} a direct union (bringing the two factors together in the same space)`;
    case "trine":
      return `${direction} an easy, flowing alignment (natural cooperation and smooth support)`;
    case "sextile":
      return `${direction} a workable opening (progress that opens up when you take initiative)`;
    case "square":
      return `${direction} a sharp crossroad (friction, competing demands, or a hurdle that requires adjustment)`;
    case "opposition":
      return `${direction} a direct tug-of-war (opposing priorities, distance, or a clear divide)`;
    default:
      return `${direction} a ${aspect} contact`;
  }
}

function houseTopicLabel(house: number): string {
  return HORARY_TOPICS.find(t => t.house === house)?.label ?? `House ${house}`;
}

function describeDignityPlain(
  dignity?: { essential: string[]; accidental: string[]; debilities: string[]; essentialScore: number; accidentalScore: number }
): string {
  if (!dignity) return "Calculated position recorded without a classical dignity breakdown.";
  const strengths: string[] = [];
  if (dignity.essential.includes("domicile") || dignity.essential.includes("exaltation")) {
    strengths.push("strong, self-directed footing");
  } else if (dignity.essential.length > 0) {
    strengths.push("moderate local support");
  }
  if (dignity.accidental.includes("angular")) {
    strengths.push("high visibility and direct capacity to act");
  } else if (dignity.accidental.includes("succedent")) {
    strengths.push("steady, building leverage");
  }
  if (dignity.accidental.some(a => a.startsWith("cazimi"))) {
    strengths.push("rare clarity and protected strength at the heart of the Sun");
  }

  const limits: string[] = [];
  if (dignity.debilities.includes("combust")) limits.push("obscured visibility or reduced leverage near the Sun");
  else if (dignity.debilities.includes("under the beams")) limits.push("partly veiled or still emerging from the background");
  if (dignity.debilities.includes("retrograde")) limits.push("a tendency to pause, revisit, or pull back before settling");
  if (dignity.debilities.includes("detriment") || dignity.debilities.includes("fall")) {
    limits.push("working on unfamiliar or strained ground");
  } else if (dignity.debilities.includes("peregrine")) {
    limits.push("limited independent leverage without outside support");
  }
  if (dignity.debilities.includes("cadent house")) limits.push("slower traction from an indirect position");

  if (strengths.length && limits.length) {
    return `Shows ${strengths.join(" and ")}, tempered by ${limits.join(" and ")}.`;
  }
  if (strengths.length) return `Shows ${strengths.join(" and ")}.`;
  if (limits.length) return `Faces ${limits.join(" and ")}.`;
  return "Balanced condition with neither major advantage nor major impediment.";
}

/**
 * Deterministic, single-source evidence map linking calculated Horary data,
 * three-layer Orrery illumination, and written reading paragraphs.
 */
export function buildHoraryEvidenceMap(chart: HoraryChart): HoraryEvidenceMap {
  const items: HoraryEvidenceItem[] = [];
  const primaryHouseSet = new Set<number>([1, chart.subjectHouse, chart.actualTopicHouse]);
  const supportingHouseSet = new Set<number>(
    (chart.additionalTopicHouses ?? [])
      .map(h => h.actualHouse)
      .filter(h => !primaryHouseSet.has(h))
  );

  const primaryPlanetSet = new Set<string>([
    chart.querentRuler,
    chart.subjectRuler,
    chart.topicRuler,
    "Moon",
  ]);

  const supportingPlanetSet = new Set<string>(
    (chart.additionalTopicHouses ?? [])
      .map(h => h.ruler)
      .filter(name => !primaryPlanetSet.has(name))
  );

  const contradictoryPlanetSet = new Set<string>();

  // Identify translating/collecting (supporting) and prohibiting/frustrating/refranating (contradictory) planets
  for (const perf of chart.traditional.perfection) {
    if (perf.type === "translation" || perf.type === "collection") {
      for (const p of perf.planets) {
        if (!primaryPlanetSet.has(p)) supportingPlanetSet.add(p);
      }
    } else if (perf.type === "prohibition" || perf.type === "frustration" || perf.type === "refranation") {
      for (const p of perf.planets) {
        if (!primaryPlanetSet.has(p)) contradictoryPlanetSet.add(p);
      }
    }
  }

  // Radicality planets (e.g. Saturn in 1st or 7th)
  const saturnPlacement = chart.placements.find(p => p.name === "Saturn");
  if (saturnPlacement && (saturnPlacement.house === 1 || saturnPlacement.house === 7) && !primaryPlanetSet.has("Saturn")) {
    contradictoryPlanetSet.add("Saturn");
  }

  // Planets occupying primary houses or making close aspects / receptions with primary significators
  const allQuestionAspects = [...chart.relevantAspects, ...chart.otherCloseAspects];
  for (const asp of allQuestionAspects) {
    const firstPrimary = primaryPlanetSet.has(asp.first);
    const secondPrimary = primaryPlanetSet.has(asp.second);
    if (firstPrimary !== secondPrimary) {
      const other = firstPrimary ? asp.second : asp.first;
      if (FRICTION_ASPECTS.has(asp.aspect)) {
        contradictoryPlanetSet.add(other);
      } else {
        supportingPlanetSet.add(other);
      }
    }
  }
  for (const p of chart.placements) {
    if (!primaryPlanetSet.has(p.name) && primaryHouseSet.has(p.house) && ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.name)) {
      supportingPlanetSet.add(p.name);
    }
  }

  const dignityByPlanet = new Map(chart.traditional.dignities.map(d => [d.planet, d]));
  const placementByName = new Map(chart.placements.map(p => [p.name, p]));
  const transitRowByName = new Map(chart.transitChart.transits.map(r => [r.name, r]));
  const natalRowByName = new Map((chart.natalChart?.movingBodies ?? []).map(r => [r.name, r]));

  // 1. Ascendant witness
  const ascId = "angle:ascendant";
  const ascDeg = ((chart.ascendant.longitude % 30) + 30) % 30;
  const ascCaution =
    ascDeg < 3
      ? "Early rising degree (< 3°): the situation is still taking shape."
      : ascDeg > 27
        ? "Late rising degree (> 27°): momentum is already far along."
        : "Clear rising degree with no early/late horizon caution.";
  items.push({
    id: ascId,
    kind: "angle",
    tier: "primary",
    sourceLayer: "horary_traditional",
    ring: "transit",
    label: `Ascendant (${chart.ascendant.sign})`,
    shortLabel: `Ascendant ${chart.ascendant.display}`,
    positionDisplay: `${chart.ascendant.display} · House 1 Cusp`,
    longitude: chart.ascendant.longitude,
    houseNumber: 1,
    roleInQuestion: `Anchors your vantage point at the question moment and selects ${chart.querentRuler} as your primary significator.`,
    relationships: [
      `House 1 ruler: ${chart.querentRuler}`,
      `Equal House anchor (30° per house from sunrise-anchored Ascendant)`,
      ascCaution,
    ],
    judgmentContribution: `Establishes the primary house frame for the question. ${ascCaution}`,
    plainLanguage: `This is your starting point when you asked the question—it sets the local house map and puts ${chart.querentRuler} in charge of representing you.`,
    visualTone: "gold",
    relatedIds: [`house:1`, `planet:transit:${slug(chart.querentRuler)}`],
  });

  // 2. All 12 Question Houses
  for (const h of chart.houses) {
    const isQuerent = h.house === 1;
    const isSubject = h.house === chart.subjectHouse && chart.subject === "other";
    const isTopic = h.house === chart.actualTopicHouse;
    const additionalMeta = (chart.additionalTopicHouses ?? []).find(a => a.actualHouse === h.house);
    const isPrimary = primaryHouseSet.has(h.house);
    const isSupporting = supportingHouseSet.has(h.house);
    const tier: EvidenceTier = isPrimary ? "primary" : isSupporting ? "supporting" : "background";
    const visualTone: EvidenceVisualTone = isPrimary ? "gold" : isSupporting ? "blue" : "subdued";

    const roles: string[] = [];
    if (isQuerent) roles.push("Querent's House (you asking the question)");
    if (isSubject) roles.push(`Subject's Turned House (${chart.questionAnalysis?.matterSubject ?? "person in question"})`);
    if (isTopic) roles.push(`Primary Matter House (${chart.topicLabel})`);
    if (additionalMeta) roles.push(`Supporting Matter House (${additionalMeta.label})`);

    const occupants = chart.placements.filter(p => p.house === h.house).map(p => p.name);
    const rulerPlacement = placementByName.get(h.ruler);
    const houseId = `house:${h.house}`;

    items.push({
      id: houseId,
      kind: "house",
      tier,
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: roles.length ? `House ${h.house} — ${roles[0]}` : `House ${h.house} (${houseTopicLabel(h.house)})`,
      shortLabel: `House ${h.house} (${h.sign})`,
      positionDisplay: `${formatLongitude(h.longitude)} · ${h.sign} cusp · Ruler: ${h.ruler}`,
      longitude: h.longitude,
      houseNumber: h.house,
      planetName: h.ruler,
      roleInQuestion: roles.length
        ? roles.join("; ")
        : `Background house governing ${HOUSE_PLAIN_THEMES[h.house] ?? houseTopicLabel(h.house)}.`,
      relationships: [
        `Ruled by ${h.ruler}${rulerPlacement ? ` (placed in ${rulerPlacement.sign}, House ${rulerPlacement.house})` : ""}`,
        occupants.length ? `Occupied at question time by: ${occupants.join(", ")}` : "No classical or modern planet occupies this house at question time",
      ],
      judgmentContribution: isPrimary
        ? `Primary governing house for your question; its ruler ${h.ruler} directly carries testimony toward the judgment.`
        : isSupporting
          ? `Supporting house adding practical context (${additionalMeta?.label ?? houseTopicLabel(h.house)}) through its ruler ${h.ruler}.`
          : "Background house—calculated for completeness, not directly governing this question.",
      plainLanguage: isPrimary
        ? `House ${h.house} directly governs ${isTopic ? `the subject of your question (${chart.topicLabel.toLowerCase()})` : isSubject ? "the person you are asking about" : "your own position in the question"}. Watching its ruler ${h.ruler} shows how this side of the matter behaves.`
        : isSupporting
          ? `House ${h.house} adds supporting context around ${HOUSE_PLAIN_THEMES[h.house] ?? houseTopicLabel(h.house)}.`
          : `House ${h.house} covers ${HOUSE_PLAIN_THEMES[h.house] ?? houseTopicLabel(h.house)} and stays in the background for this specific question.`,
      visualTone,
      relatedIds: uniqueStrings([
        `planet:transit:${slug(h.ruler)}`,
        isQuerent ? ascId : null,
        ...occupants.map(name => `planet:transit:${slug(name)}`),
      ]),
    });
  }

  // 3. Present Conditions Planets (Middle Ring)
  for (const row of chart.placements) {
    const isQuerentRuler = row.name === chart.querentRuler;
    const isSubjectRuler = row.name === chart.subjectRuler && chart.subject === "other";
    const isTopicRuler = row.name === chart.topicRuler;
    const isMoon = row.name === "Moon";
    const additionalRuled = (chart.additionalTopicHouses ?? []).filter(h => h.ruler === row.name);
    const isPrimary = primaryPlanetSet.has(row.name);
    const isContradictoryOnly = !isPrimary && contradictoryPlanetSet.has(row.name);
    const isSupportingOnly = !isPrimary && !isContradictoryOnly && supportingPlanetSet.has(row.name);

    const tier: EvidenceTier = isPrimary
      ? "primary"
      : isContradictoryOnly
        ? "contradictory"
        : isSupportingOnly
          ? "supporting"
          : "background";

    const visualTone: EvidenceVisualTone = isPrimary
      ? "gold"
      : isContradictoryOnly
        ? "red"
        : isSupportingOnly
          ? "blue"
          : "subdued";

    const roles: string[] = [];
    if (isQuerentRuler) roles.push("Querent significator (ruler of House 1)");
    if (isSubjectRuler) roles.push(`Subject significator (ruler of turned House ${chart.subjectHouse})`);
    if (isTopicRuler) roles.push(`Matter significator (ruler of House ${chart.actualTopicHouse} — ${chart.topicLabel})`);
    if (isMoon) roles.push("Co-significator & flow of events (the Moon)");
    for (const h of additionalRuled) roles.push(`Supporting ruler of House ${h.actualHouse} (${h.label})`);
    if (roles.length === 0) {
      if (isContradictoryOnly) roles.push("Complicating or intervening present planet");
      else if (isSupportingOnly) roles.push("Supporting present planetary condition");
      else roles.push("Background planet at the question moment");
    }

    const dignity = dignityByPlanet.get(row.name);
    const planetReceptions = chart.traditional.receptions
      .filter(r => r.from === row.name || r.to === row.name)
      .slice(0, 4)
      .map(r => r.description);
    const planetAspects = allQuestionAspects
      .filter(a => a.first === row.name || a.second === row.name)
      .map(a => `${a.first} ${a.aspect} ${a.second} (${a.orb}°, ${a.phase})`);
    const planetStars = chart.traditional.fixedStars
      .filter(s => s.planet === row.name)
      .map(s => `${s.aspect} ${s.star} (${s.orb}°${s.isRoyalStar ? ", Royal Star" : ""})`);
    const transitRow = transitRowByName.get(row.name);
    const natalContacts = chart.natalChart && transitRow
      ? transitRow.natalContacts.map(c => `${c.aspect} natal ${c.natalName} (${Number(c.orb).toFixed(2)}°)`)
      : [];

    const relationships = uniqueStrings([
      `Question House ${row.house} (${row.sign}${row.retrograde ? ", retrograde" : ""})`,
      row.godHouse ? `God View fixed zodiac sector ${row.godHouse}` : null,
      dignity
        ? `Dignity: essential ${dignity.essential.length ? dignity.essential.join(", ") : "peregrine"}; accidental ${dignity.accidental.join(", ")}${dignity.debilities.length ? `; debilities: ${dignity.debilities.join(", ")}` : ""}`
        : null,
      ...planetAspects.slice(0, 4),
      ...planetReceptions.slice(0, 2),
      ...planetStars.slice(0, 3),
      ...natalContacts.slice(0, 3),
    ]);

    const relatedHouses = uniqueStrings([
      `house:${row.house}`,
      isQuerentRuler ? "house:1" : null,
      isSubjectRuler ? `house:${chart.subjectHouse}` : null,
      isTopicRuler ? `house:${chart.actualTopicHouse}` : null,
      ...additionalRuled.map(h => `house:${h.actualHouse}`),
    ]);

    const contributionParts: string[] = [];
    if (isPrimary) {
      contributionParts.push(`Direct primary witness: ${roles.join(" and ")}.`);
    } else if (isContradictoryOnly) {
      contributionParts.push("Introduces friction, delay, or an intervening obstacle into the judgment.");
    } else if (isSupportingOnly) {
      contributionParts.push("Modifies or supports the main significators from the present sky.");
    } else {
      contributionParts.push("Calculated for full chart transparency; does not materially alter this judgment.");
    }
    if (isMoon) {
      contributionParts.push(chart.traditional.moonStatus.explanation);
    } else if (dignity) {
      contributionParts.push(describeDignityPlain(dignity));
    }

    const plainLanguage = isMoon
      ? `The Moon tracks how this situation actually moves from here. Sitting in ${row.sign} (House ${row.house}), ${chart.traditional.moonStatus.voidOfCourse ? "it makes no further major contact before changing signs, pointing to pause, drift, or holding steady for now." : chart.traditional.moonStatus.nextApplications[0] ? `its next major link is with ${chart.traditional.moonStatus.nextApplications[0].planet} (${chart.traditional.moonStatus.nextApplications[0].aspect}), showing where the immediate momentum turns next.` : "it describes the emotional and practical current surrounding the question."}`
      : isPrimary
        ? `${row.name} stands directly for ${isTopicRuler && isQuerentRuler ? "both you and the matter itself" : isTopicRuler ? `the matter you asked about (${chart.topicLabel.toLowerCase()})` : isSubjectRuler ? "the person you asked about" : "you"} from House ${row.house}. ${describeDignityPlain(dignity)}`
        : isContradictoryOnly
          ? `${row.name} in House ${row.house} is a real source of resistance or complication in this chart—either creating hard friction with a main ruler or stepping in before things complete.`
          : isSupportingOnly
            ? `${row.name} in House ${row.house} adds supporting conditions in the current sky that help shape how the main rulers interact.`
            : `${row.name} is positioned in ${row.sign} (House ${row.house}) as background sky context rather than a deciding factor for this question.`;

    items.push({
      id: `planet:transit:${slug(row.name)}`,
      kind: "planet",
      tier,
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: `${row.name}${row.retrograde ? " ℞" : ""}`,
      shortLabel: row.name,
      positionDisplay: `${row.display} · House ${row.house}${row.retrograde ? " · Retrograde" : ""}`,
      longitude: row.longitude,
      houseNumber: row.house,
      planetName: row.name,
      roleInQuestion: roles.join("; "),
      relationships,
      judgmentContribution: contributionParts.join(" "),
      plainLanguage,
      visualTone,
      relatedIds: relatedHouses,
    });

    // If a primary significator has significant debilities, add a dedicated contradictory condition witness so it is never hidden
    if (isPrimary && dignity) {
      const hardDebilities = dignity.debilities.filter(d =>
        ["combust", "detriment", "fall", "retrograde"].includes(d)
      );
      if (hardDebilities.length > 0) {
        items.push({
          id: `condition:debility:${slug(row.name)}`,
          kind: "radicality",
          tier: "contradictory",
          sourceLayer: "horary_traditional",
          ring: "transit",
          label: `${row.name} under strain (${hardDebilities.join(", ")})`,
          shortLabel: `${row.name} strain`,
          positionDisplay: `${row.display} · House ${row.house}`,
          longitude: row.longitude,
          houseNumber: row.house,
          planetName: row.name,
          roleInQuestion: `Challenging condition affecting ${roles[0]}.`,
          relationships: [
            `Debilities: ${dignity.debilities.join(", ")}`,
            `Essential score ${dignity.essentialScore}, accidental score ${dignity.accidentalScore}`,
          ],
          judgmentContribution: `Complicates or weakens ${row.name}'s ability to deliver smoothly without extra effort or outside help.`,
          plainLanguage: `Even where momentum exists, ${row.name} is operating under real strain (${hardDebilities.join(", ")}), which can show up as hesitation, limited leverage, or needing to rework details before things land.`,
          visualTone: "red",
          relatedIds: [`planet:transit:${slug(row.name)}`, `house:${row.house}`],
        });
      }
    }
  }

  // 4. Question-Moment Aspects (Middle Ring)
  for (const asp of allQuestionAspects) {
    const pA = placementByName.get(asp.first);
    const pB = placementByName.get(asp.second);
    if (!pA || !pB) continue;

    const firstPrimary = primaryPlanetSet.has(asp.first);
    const secondPrimary = primaryPlanetSet.has(asp.second);
    const touchesPrimary = firstPrimary || secondPrimary;
    const bothPrimary = firstPrimary && secondPrimary;
    const harmonious = isHarmoniousAspect(asp.aspect);

    const tier: EvidenceTier = !touchesPrimary
      ? "background"
      : !harmonious
        ? "contradictory"
        : bothPrimary && asp.phase === "applying"
          ? "primary"
          : bothPrimary
            ? "primary"
            : "supporting";

    const visualTone: EvidenceVisualTone = !touchesPrimary
      ? "subdued"
      : harmonious
        ? "green"
        : "red";

    const faster = Math.abs(pA.speed) >= Math.abs(pB.speed) ? pA : pB;
    const slower = faster === pA ? pB : pA;

    const id = `aspect:transit:${slug(asp.first)}:${slug(asp.second)}:${asp.aspect}`;
    items.push({
      id,
      kind: "aspect",
      tier,
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: `${asp.first} ${asp.aspect} ${asp.second}`,
      shortLabel: `${asp.first} ${asp.aspect} ${asp.second}`,
      positionDisplay: `${asp.orb.toFixed(2)}° orb · ${asp.phase}`,
      longitude: pA.longitude,
      planetName: asp.first,
      roleInQuestion: bothPrimary
        ? `Direct ${asp.phase} aspect between primary significators (${asp.first} and ${asp.second}).`
        : touchesPrimary
          ? `Present-sky ${asp.phase} aspect touching primary witness ${firstPrimary ? asp.first : asp.second}.`
          : `Background aspect between ${asp.first} and ${asp.second}.`,
      relationships: [
        `${pA.name} at ${pA.display} (House ${pA.house})`,
        `${pB.name} at ${pB.display} (House ${pB.house})`,
        `Motion: ${faster.name} is faster and ${asp.phase === "applying" ? `applies toward ${slower.name}` : asp.phase === "separating" ? `separates from ${slower.name}` : `holds orb with ${slower.name}`}`,
      ],
      judgmentContribution: !touchesPrimary
        ? "Background sky contact; does not directly decide this question."
        : harmonious
          ? asp.phase === "applying"
            ? "Harmonious applying link—active testimony supporting connection, agreement, or forward movement."
            : "Harmonious separating link—shows recent cooperation or prior momentum already in place."
          : asp.phase === "applying"
            ? "Friction-producing applying link—points to upcoming resistance, tension, or a difficult hurdle to clear."
            : "Friction-producing separating link—reflects recent strain or conflict whose aftereffects still shape the situation.",
      plainLanguage: `${asp.first} ${aspectPlainPhrase(asp.aspect, asp.phase)} ${asp.second}. ${asp.phase === "applying" ? "Because this angle is tightening, its effect is still ahead of you." : asp.phase === "separating" ? "Because this angle is widening, it describes what has already happened or just passed." : "This contact holds right at the present moment."}`,
      visualTone,
      relatedIds: [`planet:transit:${slug(asp.first)}`, `planet:transit:${slug(asp.second)}`],
      aspectMeta: {
        first: asp.first,
        second: asp.second,
        aspect: asp.aspect,
        orb: asp.orb,
        phase: asp.phase,
        isHarmonious: harmonious,
        fromLongitude: faster.longitude,
        toLongitude: slower.longitude,
        fromRing: "transit",
        toRing: "transit",
        fasterPlanet: faster.name,
        slowerPlanet: slower.name,
      },
    });
  }

  // 5. Perfection, Translation, Collection, Prohibition, Frustration & Refranation
  for (let i = 0; i < chart.traditional.perfection.length; i += 1) {
    const perf = chart.traditional.perfection[i];
    const isInterruption =
      perf.type === "prohibition" || perf.type === "frustration" || perf.type === "refranation";
    const tier: EvidenceTier = isInterruption || perf.strength === "difficult" ? "contradictory" : "primary";
    const visualTone: EvidenceVisualTone = isInterruption || perf.strength === "difficult" ? "red" : "green";
    const firstPlanet = placementByName.get(perf.planets[0]);
    const secondPlanet = placementByName.get(perf.planets[1]);

    items.push({
      id: `perfection:${perf.type}:${perf.planets.map(slug).join("-")}:${i}`,
      kind: "perfection",
      tier,
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: `${perf.type[0].toUpperCase()}${perf.type.slice(1)}: ${perf.planets.join(" → ")}`,
      shortLabel: `${perf.type} (${perf.planets.join("/")})`,
      positionDisplay: `${perf.aspect ? `${perf.aspect} · ` : ""}${perf.strength}`,
      longitude: firstPlanet?.longitude,
      planetName: perf.planets[0],
      roleInQuestion: isInterruption
        ? `Classical interruption (${perf.type}) challenging completion.`
        : `Classical ${perf.type} testimony connecting the question's main significators.`,
      relationships: perf.planets.map(name => {
        const p = placementByName.get(name);
        return p ? `${name} at ${p.display} (House ${p.house})` : name;
      }),
      judgmentContribution: perf.description,
      plainLanguage:
        perf.type === "direct"
          ? perf.strength === "supportive"
            ? `The two main forces in your question are on track to meet directly, giving real momentum toward a clear result.`
            : `The two main forces meet through friction—meaning contact happens, but it comes with pressure, compromise, or tough adjustments.`
          : perf.type === "translation"
            ? `Even without a direct bridge between the two sides, a faster go-between (${perf.planets[1]}) carries momentum from one to the other.`
            : perf.type === "collection"
              ? `Both sides converge toward a steadier third party or anchor (${perf.planets[1]}), which can bring them together.`
              : perf.type === "prohibition"
                ? `Another factor (${perf.planets[1]}) steps into the path first, interrupting or diverting things before they can cleanly finish.`
                : perf.type === "frustration"
                  ? `Before your side reaches the target, the other side gets pulled into a different commitment or outcome first.`
                  : `One of the main factors changes direction before completion—pointing to second thoughts, delay, or pulling back.`,
      visualTone,
      relatedIds: uniqueStrings(perf.planets.map(name => `planet:transit:${slug(name)}`)),
      aspectMeta:
        firstPlanet && secondPlanet && perf.aspect && ["conjunction", "sextile", "square", "trine", "opposition"].includes(perf.aspect)
          ? {
              first: firstPlanet.name,
              second: secondPlanet.name,
              aspect: perf.aspect as HoraryEvidenceAspectMeta["aspect"],
              orb: 0,
              phase: "applying",
              isHarmonious: !isInterruption && isHarmoniousAspect(perf.aspect),
              fromLongitude: firstPlanet.longitude,
              toLongitude: secondPlanet.longitude,
              fromRing: "transit",
              toRing: "transit",
              fasterPlanet: firstPlanet.name,
              slowerPlanet: secondPlanet.name,
            }
          : undefined,
    });
  }

  // 6. Radicality Cautions & Void-of-Course Moon (Contradictory / Caution witnesses)
  chart.traditional.radicality.considerations.forEach((consideration, index) => {
    const relatedIds: string[] = [];
    if (/ascendant/i.test(consideration)) relatedIds.push(ascId, "house:1");
    if (/saturn/i.test(consideration)) relatedIds.push("planet:transit:saturn");
    if (/moon/i.test(consideration)) relatedIds.push("planet:transit:moon");
    for (const name of Array.from(primaryPlanetSet)) {
      if (consideration.includes(name)) relatedIds.push(`planet:transit:${slug(name)}`);
    }

    items.push({
      id: `radicality:caution:${index}`,
      kind: "radicality",
      tier: "contradictory",
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: consideration.split(":")[0]?.trim() || "Consideration before judgment",
      shortLabel: consideration.split(":")[0]?.trim() || "Chart caution",
      positionDisplay: "Radicality consideration",
      roleInQuestion: "Traditional caution flagging timing limits, obscured facts, or extra pressure.",
      relationships: [chart.traditional.radicality.explanation],
      judgmentContribution: consideration,
      plainLanguage: consideration,
      visualTone: "red",
      relatedIds: uniqueStrings(relatedIds),
    });
  });

  if (chart.traditional.moonStatus.voidOfCourse) {
    items.push({
      id: "radicality:moon-voc",
      kind: "radicality",
      tier: "contradictory",
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: "Moon Void of Course",
      shortLabel: "Moon void of course",
      positionDisplay: `${chart.moon.display} · House ${chart.moon.house}`,
      longitude: chart.moon.longitude,
      houseNumber: chart.moon.house,
      planetName: "Moon",
      roleInQuestion: "The Moon completes no further major classical aspect before changing signs.",
      relationships: [
        chart.traditional.moonStatus.lastSeparation
          ? `Last separation: ${chart.traditional.moonStatus.lastSeparation.planet} (${chart.traditional.moonStatus.lastSeparation.aspect}, ${chart.traditional.moonStatus.lastSeparation.orb}°)`
          : "No close recent lunar separation recorded",
      ],
      judgmentContribution: chart.traditional.moonStatus.explanation,
      plainLanguage: "Because the Moon has no further major meetings before leaving its current sign, things tend to hold in place, stall, or turn out less dramatically than expected.",
      visualTone: "red",
      relatedIds: ["planet:transit:moon", `house:${chart.moon.house}`],
    });
  }

  // 7. Active Fixed-Star Contacts (Outer Ring — God View, strictly qualifying canonical orbs!)
  const activeStarNames = new Set<string>();
  const primaryStarBodies = new Set<string>([
    ...Array.from(primaryPlanetSet),
    "Ascendant",
  ]);
  // Prioritize tightest qualifying contacts on primary significators & Ascendant so default
  // question-relevant illumination stays crisp and readable; all qualifying contacts remain
  // accessible in the "Fixed stars" filter and technical ledger.
  const MAX_DEFAULT_ILLUMINATED_STARS = 5;
  let illuminatedStarCount = 0;
  for (const star of chart.traditional.fixedStars) {
    const bodyPlacement =
      star.planet === "Ascendant"
        ? { longitude: chart.ascendant.longitude, display: chart.ascendant.display, house: 1 }
        : placementByName.get(star.planet);
    if (!bodyPlacement) continue;

    const touchesPrimaryBody = primaryStarBodies.has(star.planet);
    const isIlluminated = touchesPrimaryBody && illuminatedStarCount < MAX_DEFAULT_ILLUMINATED_STARS;
    if (isIlluminated) {
      illuminatedStarCount += 1;
      activeStarNames.add(star.star);
    }
    const isHardContact = FRICTION_ASPECTS.has(star.aspect) || CAUTION_STARS.has(star.star);

    const tier: EvidenceTier = !isIlluminated
      ? "background"
      : isHardContact
        ? "contradictory"
        : "supporting";

    const id = `fixed_star:${slug(star.star)}:${slug(star.planet)}:${star.aspect}`;
    const bodyId = star.planet === "Ascendant" ? ascId : `planet:transit:${slug(star.planet)}`;

    items.push({
      id,
      kind: "fixed_star",
      tier,
      sourceLayer: "god_view",
      ring: "god",
      label: `${star.star} ${star.aspect} ${star.planet}`,
      shortLabel: `${star.star} (${star.isRoyalStar ? "Royal" : "Star"})`,
      positionDisplay: `${formatLongitude(star.starLongitude)} · ${star.orb.toFixed(2)}° orb (max ${star.maxOrb}°${star.isRoyalStar ? " Royal Star" : ""})`,
      longitude: star.starLongitude,
      planetName: star.planet,
      starName: star.star,
      roleInQuestion: isIlluminated
        ? `Qualifying fixed-star witness on primary body ${star.planet} (${star.aspect}, ${star.orb.toFixed(2)}° orb).`
        : touchesPrimaryBody
          ? `Secondary qualifying fixed-star contact on ${star.planet} (${star.aspect}, ${star.orb.toFixed(2)}° orb).`
          : `Qualifying fixed-star contact on background body ${star.planet}.`,
      relationships: [
        `Star longitude: ${formatLongitude(star.starLongitude)} (God View outer ring)`,
        `${star.planet} at ${bodyPlacement.display} (House ${bodyPlacement.house})`,
        `Planetary nature: ${star.nature}`,
        `Orb rule: ${star.isRoyalStar ? "Royal Star ≤ 5°" : "Non-Royal Star ≤ 2°"} · Five major aspects only`,
      ],
      judgmentContribution: `${star.star} adds a ${isHardContact ? "high-stakes or cautionary" : "notable"} fixed-star emphasis to ${star.planet}: ${star.meaning}.`,
      plainLanguage: `The fixed star ${star.star} connects directly with ${star.planet} (${star.aspect}). In everyday terms, this spotlights ${star.meaning}.`,
      visualTone: isIlluminated ? "silver" : "subdued",
      relatedIds: [bodyId],
      aspectMeta: {
        first: star.star,
        second: star.planet,
        aspect: star.aspect,
        orb: star.orb,
        phase: "unclear",
        isHarmonious: isHarmoniousAspect(star.aspect),
        fromLongitude: star.starLongitude,
        toLongitude: bodyPlacement.longitude,
        fromRing: "god",
        toRing: "transit",
      },
    });
  }

  // 8. Supplemental Natal-to-Present Interactions (Inner Ring ↔ Middle Ring)
  if (chart.natalChart) {
    for (const transitRow of chart.transitChart.transits) {
      const touchesRelevant = primaryPlanetSet.has(transitRow.name) || supportingPlanetSet.has(transitRow.name);
      for (const contact of transitRow.natalContacts) {
        const aspectLower = String(contact.aspect).toLowerCase() as HoraryEvidenceAspectMeta["aspect"];
        if (!["conjunction", "sextile", "square", "trine", "opposition"].includes(aspectLower)) continue;
        const natalBody = natalRowByName.get(contact.natalName);
        if (!natalBody) continue;
        const orbNum = Number(contact.orb);
        const harmonious = isHarmoniousAspect(aspectLower);
        const natalKey = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(contact.natalName);
        const relevantContact = touchesRelevant && natalKey;

        const tier: EvidenceTier = !relevantContact
          ? "background"
          : harmonious
            ? "supporting"
            : "contradictory";

        const id = `natal_contact:${slug(transitRow.name)}:${slug(contact.natalName)}:${aspectLower}`;
        items.push({
          id,
          kind: "natal_contact",
          tier,
          sourceLayer: "natal_supplement",
          ring: "natal",
          label: `Present ${transitRow.name} ${aspectLower} Natal ${contact.natalName}`,
          shortLabel: `${transitRow.name} ${aspectLower} natal ${contact.natalName}`,
          positionDisplay: `${orbNum.toFixed(2)}° orb · Natal House ${natalBody.agentHouse ?? natalBody.house}`,
          longitude: natalBody.longitude,
          houseNumber: natalBody.agentHouse ?? natalBody.house,
          planetName: contact.natalName,
          roleInQuestion: "Supplemental natal-to-present link showing how the question moment touches your birth chart (never overrides the question chart).",
          relationships: [
            `Present ${transitRow.name} at ${transitRow.display}`,
            `Natal ${contact.natalName} at ${natalBody.display} (Birth House ${natalBody.agentHouse ?? natalBody.house})`,
            `Source boundary: Supplemental natal comparison, distinct from traditional Horary judgment`,
          ],
          judgmentContribution: harmonious
            ? `Shows personal alignment between the question-moment ${transitRow.name} and your natal ${contact.natalName}, making this moment easier for you to work with.`
            : `Shows personal friction between the question-moment ${transitRow.name} and your natal ${contact.natalName}, explaining why the question feels pressing or sensitive right now.`,
          plainLanguage: `This connects today's sky (${transitRow.name}) straight to your birth chart (${contact.natalName}). ${harmonious ? "It adds a personal tailwind to how you handle the situation." : "It hits a sensitive personal nerve, so pacing yourself matters."}`,
          visualTone: !relevantContact ? "subdued" : harmonious ? "green" : "red",
          relatedIds: [`planet:transit:${slug(transitRow.name)}`],
          aspectMeta: {
            first: transitRow.name,
            second: contact.natalName,
            aspect: aspectLower,
            orb: Number(orbNum.toFixed(2)),
            phase: "unclear",
            isHarmonious: harmonious,
            fromLongitude: transitRow.longitude,
            toLongitude: natalBody.longitude,
            fromRing: "transit",
            toRing: "natal",
          },
        });
      }
    }
  }

  // 9. Timing Witnesses
  chart.traditional.timing.forEach((t, idx) => {
    const pFrom = placementByName.get(t.from);
    items.push({
      id: `timing:${slug(t.from)}:${slug(t.to)}:${slug(t.aspect)}:${idx}`,
      kind: "timing",
      tier: "supporting",
      sourceLayer: "horary_traditional",
      ring: "transit",
      label: `Timing: ${t.from} ${t.aspect} ${t.to}`,
      shortLabel: `${t.from}→${t.to} (${t.degreesToPerfection}°)`,
      positionDisplay: `${t.degreesToPerfection}° to perfection`,
      longitude: pFrom?.longitude,
      planetName: t.from,
      roleInQuestion: "Traditional applying timing measure between key significators.",
      relationships: [t.estimatedUnits, t.method],
      judgmentContribution: `${t.from} applies to ${t.to} by ${t.aspect} (${t.degreesToPerfection}°): ${t.estimatedUnits}.`,
      plainLanguage: `Because ${t.from} is still closing the gap to ${t.to}, this gives a rough pacing estimate for when the situation shifts—not a guaranteed calendar date.`,
      visualTone: "blue",
      relatedIds: [`planet:transit:${slug(t.from)}`, `planet:transit:${slug(t.to)}`],
    });
  });

  // Explicit uncalculated / unavailable transparency notes (Requirement 7)
  const uncalculatedNotes: string[] = [];
  if (!chart.natalChart) {
    uncalculatedNotes.push(
      "Natal Configuration (Inner Ring) & natal-to-present interactions: not calculated because no complete birth profile was supplied."
    );
  } else if (!items.some(i => i.kind === "natal_contact")) {
    uncalculatedNotes.push(
      "Natal-to-present major contacts: none fell within the active calculation orb for this question moment."
    );
  }
  if (chart.traditional.timing.length === 0) {
    uncalculatedNotes.push(
      "Traditional applying timing estimate: not calculated because no key significators are within a tight applying perfection orb."
    );
  }
  if (chart.traditional.fixedStars.length === 0) {
    uncalculatedNotes.push(
      "Active fixed-star contacts: none qualified under the canonical orb rules (five major aspects only; Royal Stars ≤ 5°, Non-Royal Stars ≤ 2°)."
    );
  }

  // Deterministic section-level links
  const primaryIds = items.filter(i => i.tier === "primary").map(i => i.id);
  const supportingIds = items.filter(i => i.tier === "supporting").map(i => i.id);
  const contradictoryIds = items.filter(i => i.tier === "contradictory").map(i => i.id);
  const timingIds = items
    .filter(
      i =>
        i.kind === "timing" ||
        i.kind === "perfection" ||
        (i.kind === "aspect" && i.aspectMeta?.phase === "applying" && i.tier !== "background") ||
        i.id === "planet:transit:moon"
    )
    .map(i => i.id);
  const currentConditionIds = items
    .filter(
      i =>
        i.kind === "house" && i.tier === "primary" ||
        i.kind === "radicality" ||
        (i.kind === "aspect" && i.aspectMeta?.phase === "separating" && i.tier !== "background") ||
        (i.kind === "natal_contact" && i.tier !== "background") ||
        (i.kind === "planet" && i.tier === "primary")
    )
    .map(i => i.id);

  return {
    question: chart.question,
    hasNatal: Boolean(chart.natalChart),
    primaryHouseNumbers: Array.from(primaryHouseSet).sort((a, b) => a - b),
    supportingHouseNumbers: Array.from(supportingHouseSet).sort((a, b) => a - b),
    primaryPlanetNames: Array.from(primaryPlanetSet),
    supportingPlanetNames: Array.from(supportingPlanetSet),
    contradictoryPlanetNames: Array.from(contradictoryPlanetSet),
    activeStarNames: Array.from(activeStarNames),
    items,
    sectionLinks: {
      answer: uniqueStrings([...primaryIds, ...contradictoryIds.slice(0, 2)]),
      happening: uniqueStrings([...currentConditionIds, ...supportingIds.slice(0, 3)]),
      next: uniqueStrings([...timingIds, ...contradictoryIds.filter(id => id.startsWith("perfection:") || id.includes("voc"))]),
      guidance: uniqueStrings([
        `house:${chart.actualTopicHouse}`,
        "house:1",
        `planet:transit:${slug(chart.querentRuler)}`,
        `planet:transit:${slug(chart.topicRuler)}`,
        ...items.filter(i => i.kind === "fixed_star" && i.tier !== "background").slice(0, 2).map(i => i.id),
        ...contradictoryIds.slice(0, 2),
      ]),
      timing: uniqueStrings(timingIds),
    },
    uncalculatedNotes,
  };
}

/**
 * Parses the 4-part Horary reading and deterministically links each paragraph
 * to verified calculated evidence IDs from the same HoraryEvidenceMap.
 */
export function linkReadingToEvidence(
  reading: string,
  evidenceMap: HoraryEvidenceMap
): LinkedReadingSection[] {
  const specs: Array<{ key: LinkedReadingSection["key"]; heading: string }> = [
    { key: "answer", heading: "The Answer" },
    { key: "happening", heading: "What Is Happening" },
    { key: "next", heading: "What Happens Next" },
    { key: "guidance", heading: "What This Means for You" },
  ];

  const itemById = new Map(evidenceMap.items.map(item => [item.id, item]));
  const parts = reading.split(/^## (The Answer|What Is Happening|What Happens Next|What This Means for You)\s*$/m);

  const rawByHeading = new Map<string, string>();
  if (parts.length >= 3) {
    for (let i = 1; i < parts.length; i += 2) {
      rawByHeading.set(parts[i], (parts[i + 1] ?? "").trim());
    }
  } else {
    rawByHeading.set("The Answer", reading.trim());
  }

  const pickParagraphWitnesses = (
    sectionKey: LinkedReadingSection["key"],
    text: string,
    paragraphIndex: number
  ): string[] => {
    const lower = text.toLowerCase();
    const matched: string[] = [];

    // Keyword-guided grounding into ACTUAL calculated witnesses only (never invented)
    if (/(delay|block|obstacle|friction|tension|strain|caution|warning|stall|pause|pull back|hesit|mixed|challeng|hurdle|conflict|resist|unclear|wait)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(i => i.tier === "contradictory")
          .slice(0, 3)
          .map(i => i.id)
      );
    }
    if (/(next|timing|soon|days|weeks|months|shift|ahead|coming|approach|perfect|turn|momentum|unfold|develop)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(
            i =>
              i.kind === "timing" ||
              i.kind === "perfection" ||
              (i.kind === "aspect" && i.aspectMeta?.phase === "applying" && i.tier !== "background") ||
              i.id === "planet:transit:moon"
          )
          .slice(0, 3)
          .map(i => i.id)
      );
    }
    if (/(recent|past|already|before|earlier|behind|just happened|separat|prior|history)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(i => i.kind === "aspect" && i.aspectMeta?.phase === "separating" && i.tier !== "background")
          .slice(0, 2)
          .map(i => i.id)
      );
    }
    if (/(support|help|coop|open|smooth|align|agree|ally|opportunit|favor|green light|clear path)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(
            i =>
              (i.kind === "aspect" && i.aspectMeta?.isHarmonious && i.tier !== "background") ||
              (i.kind === "perfection" && i.tier === "primary")
          )
          .slice(0, 3)
          .map(i => i.id)
      );
    }
    if (evidenceMap.hasNatal && /(personal|birth|pattern|instinct|habit|background|familiar|sensitive|natal|long-standing)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(i => i.kind === "natal_contact" && i.tier !== "background")
          .slice(0, 2)
          .map(i => i.id)
      );
    }
    if (/(integrity|authority|visibility|spotlight|reputation|leadership|focus|crisis|vision|craft|turning point)/i.test(lower)) {
      matched.push(
        ...evidenceMap.items
          .filter(i => i.kind === "fixed_star" && i.tier !== "background")
          .slice(0, 2)
          .map(i => i.id)
      );
    }

    // Always anchor to verified section-level witnesses if paragraph had general prose
    const sectionDefaults = evidenceMap.sectionLinks[sectionKey] ?? [];
    const rotatedDefaults = sectionDefaults.length
      ? [
          ...sectionDefaults.slice(paragraphIndex % sectionDefaults.length),
          ...sectionDefaults.slice(0, paragraphIndex % sectionDefaults.length),
        ]
      : [];

    const combined = uniqueStrings([...matched, ...rotatedDefaults]).filter(id => itemById.has(id));
    return combined.slice(0, 5);
  };

  return specs
    .map(spec => {
      const body = rawByHeading.get(spec.heading);
      if (!body) return null;
      const rawParagraphs = body
        .split(/\n{2,}/)
        .map(p => p.trim())
        .filter(Boolean);

      const paragraphs: LinkedReadingParagraph[] = rawParagraphs.map((text, idx) => ({
        id: `${spec.key}-p-${idx}`,
        sectionKey: spec.key,
        text,
        witnessIds: pickParagraphWitnesses(spec.key, text, idx),
      }));

      return {
        key: spec.key,
        heading: spec.heading,
        paragraphs,
        witnessIds: uniqueStrings([
          ...evidenceMap.sectionLinks[spec.key],
          ...paragraphs.flatMap(p => p.witnessIds),
        ]),
      };
    })
    .filter((s): s is LinkedReadingSection => Boolean(s));
}
