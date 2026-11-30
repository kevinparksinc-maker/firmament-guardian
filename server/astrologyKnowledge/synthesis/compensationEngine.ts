/**
 * Cross-Method Doctrine of Absence, Concentration and Compensation Engine
 *
 * Bridges docs/DOCTRINE_OF_COMPENSATION.md across:
 * 1. Symbolic numerology: Classical Birth-Date Lo Shu, Classical Pythagorean Birth-Name,
 *    Custom Combined Grid, and Wu Xing symbolic relationship graph.
 * 2. Computed astrological strength & balance methods, preserving EACH method's own
 *    native units, scale, limitations, and evidence IDs without false equivalence or
 *    double-counting correlated witnesses:
 *    - Shadbala (virupas & adequacy ratio; 7 classical planets)
 *    - Bhava Bala (virupas & rank #1–12; 12 houses)
 *    - Ashtakavarga (SAV bindus /337 & BAV bindus /8)
 *    - Planetary Dignity & Receptions (essential sovereignty + mutual/dispositor mitigation)
 *    - Astrological Elemental Distribution (4 classical elements Fire/Earth/Air/Water; distinct from Wu Xing)
 */

import type { ChartResult } from "../../astronomy";
import {
  calculateDoctrineOfCompensation,
  LO_SHU_DIGITS,
  type DoctrineOfCompensationResult,
} from "../../../shared/doctrineOfCompensation";
import { buildPlanetPersonaMatrix } from "../../../shared/planetPersonaMatrix";
import { ZODIAC_SIGNS } from "../../../shared/hybrid";
import { calculateVedicStrength, type VedicStrength } from "../vedic/strength";
import { getAshtakavargaVisual } from "../vedic/timingAndAshtakavarga";
import { retrieveChartCanonDossier } from "../canon/retriever";
import type { EvidenceItem } from "../evidenceTypes";

export type CompensationMethodStatus = "calculated" | "not_calculated";

export interface AstrologyMethodCompensation {
  methodKey:
    | "shadbala"
    | "bhava-bala"
    | "ashtakavarga"
    | "planetary-dignity"
    | "astrological-elements";
  label: string;
  status: CompensationMethodStatus;
  reason?: string;
  nativeUnits: string;
  scaleDescription: string;
  strongestResources: string[];
  leanOrAbsentFunctions: string[];
  overexpressionWatch: string[];
  compensationBridges: string[];
  limitations: string;
  evidenceIds: string[];
}

export interface CompensationSynthesisBrief {
  strongestGifts: string[];
  excessAndOverexpressionRisks: string[];
  absentOrLeanFunctions: string[];
  compensationPathways: string[];
  notCalculatedMethods: Array<{ method: string; reason: string }>;
  methodologicalBoundaries: string[];
}

export interface CompensationIntelligenceReport {
  schemaVersion: "compensation-intelligence-v1";
  numerology: DoctrineOfCompensationResult;
  astrologyMethods: AstrologyMethodCompensation[];
  synthesisBrief: CompensationSynthesisBrief;
  evidenceIds: string[];
  evidenceItems: EvidenceItem[];
  formattedMarkdown: string;
}

const SIGN_TO_ASTRO_ELEMENT: Record<string, "Fire" | "Earth" | "Air" | "Water"> = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water",
};

const HOUSE_LIFE_AREA: Record<number, string> = {
  1: "self-direction & vitality",
  2: "resources, voice & security",
  3: "initiative, skill & communication",
  4: "home, emotional roots & sanctuary",
  5: "creative output, joy & intellect",
  6: "daily discipline, service & problem-solving",
  7: "partnerships, agreements & public mirror",
  8: "shared stakes, depth & crisis resilience",
  9: "meaning, philosophy & wide horizon",
  10: "vocation, authority & public standing",
  11: "alliances, audiences & long-range gains",
  12: "rest, solitude, release & unseen work",
};

export interface CompensationEngineOptions {
  birthName?: string | null;
  precomputedVedicStrength?: VedicStrength | null;
}

export function buildCompensationIntelligence(
  chart: ChartResult,
  options: CompensationEngineOptions = {}
): CompensationIntelligenceReport {
  const birthDate = chart.input?.date ?? undefined;
  const numerology = calculateDoctrineOfCompensation({
    birthDate,
    birthName: options.birthName ?? undefined,
  });

  const personaMatrix = buildPlanetPersonaMatrix(chart);
  const dossier = retrieveChartCanonDossier(chart);

  let vedicStrength: VedicStrength | null = options.precomputedVedicStrength ?? null;
  let vedicStrengthError: string | undefined;
  if (!vedicStrength) {
    try {
      vedicStrength = calculateVedicStrength(chart);
    } catch (err) {
      vedicStrengthError =
        err instanceof Error ? err.message : "Vedic strength calculation unavailable";
    }
  }

  let ashtakavarga: ReturnType<typeof getAshtakavargaVisual> | null = null;
  let ashtakavargaError: string | undefined;
  try {
    ashtakavarga = getAshtakavargaVisual(chart);
  } catch (err) {
    ashtakavargaError =
      err instanceof Error ? err.message : "Ashtakavarga calculation unavailable";
  }

  const astrologyMethods: AstrologyMethodCompensation[] = [];

  // 1. Shadbala (native units: virupas & adequacy ratio; 7 classical planets)
  if (vedicStrength && vedicStrength.planets.length > 0) {
    const sorted = [...vedicStrength.planets].sort(
      (a, b) => b.adequacyRatio - a.adequacyRatio
    );
    const strongest = sorted.slice(0, 2);
    const belowMin = sorted.filter(p => p.adequacyRatio < 1);
    const weakest = sorted[sorted.length - 1];

    const strongestResources = strongest.map(
      p =>
        `${p.body}: ${p.totalVirupas.toFixed(1)} virupas (${p.adequacyRatio.toFixed(2)}× required ${p.requiredVirupas}v, rank #${p.rank}/7)`
    );
    const leanOrAbsentFunctions = belowMin.length
      ? belowMin.map(
          p =>
            `${p.body}: ${p.totalVirupas.toFixed(1)} virupas (${p.adequacyRatio.toFixed(2)}× required ${p.requiredVirupas}v, rank #${p.rank}/7 — below classical minimum)`
        )
      : [
          `Relative leanest classical planet is ${weakest.body} (${weakest.totalVirupas.toFixed(1)} virupas, ${weakest.adequacyRatio.toFixed(2)}× required, rank #${weakest.rank}/7); all 7 classical planets meet minimum virupa threshold.`,
        ];
    const overexpressionWatch = strongest
      .filter(p => p.adequacyRatio >= 1.25)
      .map(
        p =>
          `${p.body} (${p.adequacyRatio.toFixed(2)}× requirement) can dominate decision-making under stress if its momentum is not checked by quieter faculties.`
      );

    const compensationBridges: string[] = [];
    if (weakest && strongest[0] && weakest.body !== strongest[0].body) {
      const weakDisp = dossier.dispositorChains?.find(
        c => c.planet === weakest.body
      );
      const dispLord = weakDisp?.domicileLord;
      const dispStrength = dispLord
        ? vedicStrength.planets.find(s => s.body === dispLord)
        : undefined;
      if (dispLord && dispStrength && dispStrength.adequacyRatio > weakest.adequacyRatio) {
        compensationBridges.push(
          `${weakest.body} (${weakest.totalVirupas.toFixed(1)}v) is hosted by ${dispLord} (${dispStrength.totalVirupas.toFixed(1)}v, ${dispStrength.adequacyRatio.toFixed(2)}×) — lean ${weakest.body} functions can be developed through ${dispLord}'s stronger engine.`
        );
      } else {
        compensationBridges.push(
          `Use peak Shadbala anchor ${strongest[0].body} (${strongest[0].totalVirupas.toFixed(1)}v) as a deliberate scaffold for ${weakest.body}'s leaner domain (${weakest.totalVirupas.toFixed(1)}v) rather than forcing ${weakest.body} to carry unsupported weight alone.`
        );
      }
    }

    astrologyMethods.push({
      methodKey: "shadbala",
      label: "BPHS Shadbala (Six-Fold Planetary Strength)",
      status: "calculated",
      nativeUnits: "virupas (60 virupas = 1 rupa) & required-minimum adequacy ratio",
      scaleDescription: "7 classical planets (Sun–Saturn); nodes and outer planets excluded by classical rule.",
      strongestResources,
      leanOrAbsentFunctions,
      overexpressionWatch,
      compensationBridges,
      limitations:
        "Chart-relative six-fold strength measures planetary delivery capacity within this chart, not real-world fame or moral worth; does not include Uranus, Neptune, Pluto, Rahu, or Ketu.",
      evidenceIds: [
        "compensation:astro:shadbala",
        ...strongest.map(p => `compensation:astro:shadbala:${p.body.toLowerCase()}`),
      ],
    });
  } else {
    astrologyMethods.push({
      methodKey: "shadbala",
      label: "BPHS Shadbala (Six-Fold Planetary Strength)",
      status: "not_calculated",
      reason: vedicStrengthError ?? "Requires birth Ascendant and classical planetary ephemeris.",
      nativeUnits: "virupas & adequacy ratio",
      scaleDescription: "7 classical planets",
      strongestResources: [],
      leanOrAbsentFunctions: [],
      overexpressionWatch: [],
      compensationBridges: [],
      limitations: "Not calculated for this chart input.",
      evidenceIds: ["compensation:astro:shadbala:not_calculated"],
    });
  }

  // 2. Bhava Bala (native units: virupas & rank #1–12)
  if (vedicStrength && vedicStrength.houses.length === 12) {
    const sorted = [...vedicStrength.houses].sort((a, b) => a.rank - b.rank);
    const topHouses = sorted.slice(0, 2);
    const bottomHouses = sorted.slice(-2);

    const strongestResources = topHouses.map(
      h =>
        `House ${h.house} (${HOUSE_LIFE_AREA[h.house]}): ${h.totalVirupas.toFixed(1)} virupas (rank #${h.rank}/12, ${h.relativeSupport}, lord ${h.lord})`
    );
    const leanOrAbsentFunctions = bottomHouses.map(
      h =>
        `House ${h.house} (${HOUSE_LIFE_AREA[h.house]}): ${h.totalVirupas.toFixed(1)} virupas (rank #${h.rank}/12, ${h.relativeSupport}, lord ${h.lord})`
    );
    const overexpressionWatch = [
      `House ${topHouses[0].house} (${topHouses[0].totalVirupas.toFixed(1)}v, #1/12) naturally draws disproportionate life focus; ensure its intensity does not starve House ${bottomHouses[bottomHouses.length - 1].house} (${HOUSE_LIFE_AREA[bottomHouses[bottomHouses.length - 1].house]}).`,
    ];
    const weakestH = bottomHouses[bottomHouses.length - 1];
    const lordTrait = personaMatrix.find(t => t.planet === weakestH.lord);
    const compensationBridges = [
      lordTrait
        ? `House ${weakestH.house} (${weakestH.totalVirupas.toFixed(1)}v, #12/12) is ruled by ${weakestH.lord} in House ${lordTrait.house} — cultivate ${HOUSE_LIFE_AREA[weakestH.house]} indirectly through House ${lordTrait.house} (${HOUSE_LIFE_AREA[lordTrait.house] ?? "its placement house"}) and structured habits or partners.`
        : `Support lean House ${weakestH.house} (${HOUSE_LIFE_AREA[weakestH.house]}) through deliberate routines or collaboration anchored by peak House ${topHouses[0].house}.`,
    ];

    astrologyMethods.push({
      methodKey: "bhava-bala",
      label: "BPHS Bhava Bala (House Strength)",
      status: "calculated",
      nativeUnits: "virupas & chart-relative rank (#1–#12)",
      scaleDescription: "All 12 sunrise-anchored Equal Houses ranked relative to one another.",
      strongestResources,
      leanOrAbsentFunctions,
      overexpressionWatch,
      compensationBridges,
      limitations:
        "Ranks house resource density within the fixed-firmament Equal House frame; a lower-ranked house signals an area needing conscious structure or collaboration, not impossibility.",
      evidenceIds: [
        "compensation:astro:bhava-bala",
        `compensation:astro:bhava-bala:h${topHouses[0].house}`,
        `compensation:astro:bhava-bala:h${weakestH.house}`,
      ],
    });
  } else {
    astrologyMethods.push({
      methodKey: "bhava-bala",
      label: "BPHS Bhava Bala (House Strength)",
      status: "not_calculated",
      reason: vedicStrengthError ?? "Requires birth Ascendant and resolved houses.",
      nativeUnits: "virupas & rank #1–12",
      scaleDescription: "12 Equal Houses",
      strongestResources: [],
      leanOrAbsentFunctions: [],
      overexpressionWatch: [],
      compensationBridges: [],
      limitations: "Not calculated without birth time / Ascendant.",
      evidenceIds: ["compensation:astro:bhava-bala:not_calculated"],
    });
  }

  // 3. Ashtakavarga (native units: SAV bindus /337 and BAV bindus /8)
  if (ashtakavarga && ashtakavarga.available && ashtakavarga.sav.length === 12) {
    const savSorted = [...ashtakavarga.sav].sort((a, b) => b.score - a.score);
    const highSav = savSorted.filter(s => s.score >= 30).slice(0, 3);
    const peakSav = highSav.length ? highSav : savSorted.slice(0, 2);
    const leanSav = savSorted.filter(s => s.score <= 24).slice(-2);
    const lowestSav = leanSav.length ? leanSav : savSorted.slice(-2);

    const strongestResources = peakSav.map(
      s => `${s.sign}: ${s.score} SAV bindus (out of 337 total; high relative support)`
    );
    const leanOrAbsentFunctions = lowestSav.map(
      s => `${s.sign}: ${s.score} SAV bindus (lean relative support — requires deliberate focus)`
    );

    const bavHighlights: string[] = [];
    for (const row of ashtakavarga.bav) {
      const trait = personaMatrix.find(t => t.planet === row.planet);
      if (!trait) continue;
      const signName = trait.formattedPosition.split(" ").pop() ?? "";
      const signIdx = ZODIAC_SIGNS.findIndex(z => z === signName);
      if (signIdx < 0) continue;
      const pts = row.scores[signIdx];
      if (typeof pts === "number" && pts >= 5) {
        bavHighlights.push(`${row.planet} in ${signName} carries ${pts}/8 BAV bindus`);
      } else if (typeof pts === "number" && pts <= 2) {
        bavHighlights.push(`${row.planet} in ${signName} sits in a lean ${pts}/8 BAV sign`);
      }
    }

    const compensationBridges = [
      `Peak SAV sector ${peakSav[0].sign} (${peakSav[0].score} bindus) offers reliable environmental traction; lean sector ${lowestSav[lowestSav.length - 1].sign} (${lowestSav[lowestSav.length - 1].score} bindus) benefits from steady systems rather than relying on effortless flow.`,
      ...bavHighlights.slice(0, 2),
    ];

    astrologyMethods.push({
      methodKey: "ashtakavarga",
      label: "Ashtakavarga (SAV / BAV Bindu Support)",
      status: "calculated",
      nativeUnits: "SAV bindus (sum = 337 across 12 signs) & BAV bindus (0–8 per planet-sign)",
      scaleDescription: "28+ SAV = above average, 30+ = strong, ≤24 = lean; independent of Shadbala virupas.",
      strongestResources,
      leanOrAbsentFunctions,
      overexpressionWatch:
        peakSav[0].score >= 34
          ? [
              `${peakSav[0].sign} (${peakSav[0].score} SAV bindus) is highly concentrated; over-relying on easy traction there can delay building discipline in leaner sectors.`,
            ]
          : [],
      compensationBridges,
      limitations:
        "Bindu totals measure relative sign-level transit/natal support (sum always 337); do not equate bindu counts directly with Shadbala virupas or Lo Shu counts.",
      evidenceIds: [
        "compensation:astro:ashtakavarga",
        `compensation:astro:ashtakavarga:peak-${peakSav[0].sign.toLowerCase()}`,
      ],
    });
  } else {
    astrologyMethods.push({
      methodKey: "ashtakavarga",
      label: "Ashtakavarga (SAV / BAV Bindu Support)",
      status: "not_calculated",
      reason:
        (ashtakavarga && !ashtakavarga.available ? ashtakavarga.reason : undefined) ??
        ashtakavargaError ??
        "Ashtakavarga requires resolved classical planet signs.",
      nativeUnits: "SAV / BAV bindus",
      scaleDescription: "337 total SAV bindus",
      strongestResources: [],
      leanOrAbsentFunctions: [],
      overexpressionWatch: [],
      compensationBridges: [],
      limitations: "Not calculated for this chart input.",
      evidenceIds: ["compensation:astro:ashtakavarga:not_calculated"],
    });
  }

  // 4. Planetary Dignity & Receptions
  const dignified = personaMatrix.filter(t =>
    /Exalted|Sovereign|Domicile|Own/i.test(t.sovereigntyTier)
  );
  const strainedDignity = personaMatrix.filter(t =>
    /Debilitated|Fall|Detriment|Exile/i.test(t.sovereigntyTier)
  );
  const mutualReceptions = (dossier.dispositorChains ?? []).filter(c =>
    /mutual/i.test(c.receptionWithLord)
  );

  astrologyMethods.push({
    methodKey: "planetary-dignity",
    label: "Essential Dignity & Receptions",
    status: personaMatrix.length > 0 ? "calculated" : "not_calculated",
    ...(personaMatrix.length === 0 ? { reason: "No planetary placements available." } : {}),
    nativeUnits: "classical dignity tier + dispositor reception",
    scaleDescription: "Exalted / Domicile / Friendly vs. Detriment / Debilitated + reception mitigation.",
    strongestResources: dignified.length
      ? dignified.map(t => `${t.planet} in ${t.formattedPosition} (${t.sovereigntyTier}, H${t.house})`)
      : ["No classical domicile/exaltation anchor; planetary expression relies on house placement, aspects, and dispositor chains."],
    leanOrAbsentFunctions: strainedDignity.length
      ? strainedDignity.map(
          t => `${t.planet} in ${t.formattedPosition} (${t.sovereigntyTier}, H${t.house})`
        )
      : ["No classical planet sits in formal fall or detriment."],
    overexpressionWatch: dignified.length >= 2
      ? [
          `Strong dignity (${dignified.map(d => d.planet).join(", ")}) provides natural authority, which can become rigid or self-assured if unchallenged.`,
        ]
      : [],
    compensationBridges: [
      ...mutualReceptions.slice(0, 2).map(
        m =>
          `Mutual reception (${m.planet} ↔ ${m.domicileLord}) creates a built-in compensation circuit where each planet backs the other's domain.`
      ),
      ...strainedDignity.slice(0, 2).map(t => {
        const disp = dossier.dispositorChains?.find(c => c.planet === t.planet);
        return disp
          ? `${t.planet} (${t.sovereigntyTier}) is supported via its host ${disp.domicileLord} (${disp.receptionWithLord.replace(/-/g, " ")}) — work with ${disp.domicileLord}'s tools to mature ${t.planet}'s expression.`
          : `${t.planet} (${t.sovereigntyTier}) represents a deliberate craft area rather than a defect; conscious repetition builds skill where innate comfort is lower.`;
      }),
    ],
    limitations:
      "Essential dignity evaluates sign-based classical comfort in the fixed-firmament zodiac; reception, aspects, and house strength frequently modify raw dignity.",
    evidenceIds: ["compensation:astro:planetary-dignity"],
  });

  // 5. Astrological Elemental Distribution (4 classical elements — distinct from Wu Xing!)
  const astroElemCounts: Record<"Fire" | "Earth" | "Air" | "Water", string[]> = {
    Fire: [],
    Earth: [],
    Air: [],
    Water: [],
  };
  const classicalBodies = chart.movingBodies.filter(b =>
    [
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
    ].includes(b.name)
  );
  for (const body of classicalBodies) {
    const signIndex = Math.floor((((body.longitude % 360) + 360) % 360) / 30);
    const signName = ZODIAC_SIGNS[signIndex];
    const elem = SIGN_TO_ASTRO_ELEMENT[signName];
    if (elem) astroElemCounts[elem].push(`${body.name} (${signName})`);
  }

  const elemEntries = (
    Object.entries(astroElemCounts) as Array<
      ["Fire" | "Earth" | "Air" | "Water", string[]]
    >
  ).sort((a, b) => b[1].length - a[1].length);
  const dominantElems = elemEntries.filter(([, bodies]) => bodies.length >= 3);
  const absentElems = elemEntries.filter(([, bodies]) => bodies.length === 0);
  const leanElems = elemEntries.filter(([, bodies]) => bodies.length === 1);

  astrologyMethods.push({
    methodKey: "astrological-elements",
    label: "Four-Element Zodiac Distribution (Fire / Earth / Air / Water)",
    status: classicalBodies.length > 0 ? "calculated" : "not_calculated",
    nativeUnits: `planet count across ${classicalBodies.length} natal bodies (Sun–Pluto)`,
    scaleDescription: "Classical 4-element zodiac balance (kept strictly distinct from 5-phase Wu Xing).",
    strongestResources: (dominantElems.length ? dominantElems : elemEntries.slice(0, 1)).map(
      ([el, bodies]) => `${el}: ${bodies.length}/${classicalBodies.length} (${bodies.join(", ")})`
    ),
    leanOrAbsentFunctions: [
      ...absentElems.map(([el]) => `${el}: 0/${classicalBodies.length} (absent in natal moving bodies)`),
      ...leanElems.map(([el, bodies]) => `${el}: 1/${classicalBodies.length} (${bodies.join(", ")} — singleton)`),
    ],
    overexpressionWatch: dominantElems
      .filter(([, bodies]) => bodies.length >= 4)
      .map(
        ([el, bodies]) =>
          `${el} concentration (${bodies.length}/${classicalBodies.length}) provides intense natural fluency, with an excess risk of defaulting to ${el.toLowerCase()} solutions even when another mode is needed.`
      ),
    compensationBridges:
      absentElems.length > 0 || leanElems.length > 0
        ? [
            `Absent or singleton zodiac elements (${[...absentElems, ...leanElems].map(([el]) => el).join(", ")}) reflect areas learned consciously through practice, environment, or partnership rather than automatic reflex — lean on dominant ${elemEntries[0][0]} (${elemEntries[0][1].length}/${classicalBodies.length}) to build durable bridges.`,
          ]
        : [
            `All four zodiac elements are represented across natal planets (${elemEntries.map(([el, b]) => `${el} ${b.length}`).join(", ")}), allowing internal cross-checking across modes.`,
          ],
    limitations:
      "Four-element zodiac count is a distinct classical model from five-phase Wu Xing numerology; never equate or sum counts across the two systems.",
    evidenceIds: ["compensation:astro:elements"],
  });

  // Assemble Unified Synthesis Brief (deduplicated, native units retained)
  const strongestGifts: string[] = [];
  if (numerology.classicalLoShu.status === "calculated") {
    const rep = numerology.classicalLoShu.repeatedDigits;
    const completePlanes = numerology.classicalLoShu.planes.filter(
      p => p.status === "complete"
    );
    if (rep.length > 0) {
      strongestGifts.push(
        `Birth-date Lo Shu concentrations: ${rep.map(d => `${d} ×${numerology.classicalLoShu.counts[d].count} (${numerology.classicalLoShu.counts[d].element})`).join(", ")}.`
      );
    }
    if (completePlanes.length > 0) {
      strongestGifts.push(
        `Complete birth-date Lo Shu plane(s): ${completePlanes.map(p => p.label).join("; ")}.`
      );
    }
  }
  if (numerology.comparison.sharedConcentration.length > 0) {
    strongestGifts.push(
      `Shared birth-date & birth-name concentrations: ${numerology.comparison.sharedConcentration.map(c => `${c.digit} (${c.element}, date ${c.birthDateCount} + name ${c.birthNameCount})`).join("; ")}.`
    );
  }
  for (const m of astrologyMethods) {
    if (m.status === "calculated" && m.strongestResources[0]) {
      strongestGifts.push(`${m.label}: ${m.strongestResources[0]}`);
    }
  }

  const excessAndOverexpressionRisks: string[] = [
    ...numerology.comparison.possibleOverexpression.map(
      o => `Digit ${o.digit} (${o.element}): ${o.triggerReason} Watch for: ${o.excessWatch}.`
    ),
    ...astrologyMethods.flatMap(m => m.overexpressionWatch),
  ];

  const absentOrLeanFunctions: string[] = [];
  if (numerology.classicalLoShu.status === "calculated" && numerology.classicalLoShu.absentDigits.length > 0) {
    absentOrLeanFunctions.push(
      `Birth-date Lo Shu absent digits: ${numerology.classicalLoShu.absentDigits.join(", ")} (absence signals deliberate cultivation or compensation, never inability).`
    );
  }
  if (numerology.comparison.status === "calculated" && numerology.comparison.absentInBoth.length > 0) {
    absentOrLeanFunctions.push(
      `Absent in both birth date and birth name: digits ${numerology.comparison.absentInBoth.join(", ")}.`
    );
  }
  for (const m of astrologyMethods) {
    if (m.status === "calculated" && m.leanOrAbsentFunctions[0]) {
      absentOrLeanFunctions.push(`${m.label}: ${m.leanOrAbsentFunctions[0]}`);
    }
  }

  const compensationPathways: string[] = [
    ...numerology.comparison.sourceSpecificCompensation.slice(0, 4).map(c => c.summary),
    ...numerology.wuXingGraph.compensationBridges.slice(0, 3).map(b => b.rationale),
    ...astrologyMethods.flatMap(m => m.compensationBridges.slice(0, 1)),
  ];

  const notCalculatedMethods: Array<{ method: string; reason: string }> = [];
  if (numerology.classicalLoShu.status === "not_calculated") {
    notCalculatedMethods.push({
      method: "Birth-date Lo Shu grid",
      reason: numerology.classicalLoShu.reason ?? "Missing birth date",
    });
  }
  if (numerology.classicalPythagorean.status === "not_calculated") {
    notCalculatedMethods.push({
      method: "Birth-name Pythagorean grid",
      reason: numerology.classicalPythagorean.reason ?? "Missing or unsupported birth name",
    });
  }
  for (const m of astrologyMethods) {
    if (m.status === "not_calculated") {
      notCalculatedMethods.push({
        method: m.label,
        reason: m.reason ?? "Prerequisites unavailable",
      });
    }
  }

  const methodologicalBoundaries = [
    numerology.methodologicalDisclaimer,
    numerology.customCombined.nonComparabilityNotice,
    "Each astrological method retains its own native units (Shadbala virupas, Bhava Bala virupas, Ashtakavarga bindus, dignity tiers, 4-element body counts) and is never collapsed into a single blended score or conflated with Wu Xing numerology.",
  ];

  const evidenceIds = Array.from(
    new Set([
      "compensation:doctrine-overview",
      ...numerology.evidenceIds,
      ...astrologyMethods.flatMap(m => m.evidenceIds),
    ])
  );

  // Build lossless EvidenceItems for AstrologyEvidencePacket
  const nowIso = new Date().toISOString();
  const makeTrace = (technique: string, settings?: Record<string, unknown>) => ({
    sourceId: "doctrine-of-compensation-v1",
    tradition: "firmament" as const,
    technique,
    sourceTitle: "Doctrine of Absence, Concentration and Compensation",
    retrievedAt: nowIso,
    ruleId: "doctrine-of-compensation-v1",
    confidence: "high" as const,
    ...(settings ? { calculationSettings: settings } : {}),
  });

  const evidenceItems: EvidenceItem[] = [];

  if (numerology.classicalLoShu.status === "calculated") {
    const ls = numerology.classicalLoShu;
    const countSummary = LO_SHU_DIGITS.map(d => `${d}:${ls.counts[d].count}`).join(", ");
    const completePlanes = ls.planes.filter(p => p.status === "complete").map(p => p.label);
    const emptyPlanes = ls.planes.filter(p => p.status === "empty").map(p => p.label);
    evidenceItems.push({
      id: "compensation:lo-shu:birth-date",
      tradition: "firmament",
      category: "calculated-fact",
      technique: "lo-shu-birth-date",
      subject: "Birth-date Lo Shu grid",
      statement: `Classical birth-date Lo Shu (${ls.normalizedDate}, ${ls.totalCountedDigits} non-zero digits, ${ls.zerosExcludedCount} zero(s) excluded, no derived numbers inserted): counts [${countSummary}]. Repeated: ${ls.repeatedDigits.length ? ls.repeatedDigits.join(", ") : "none"}; Single: ${ls.singleDigits.length ? ls.singleDigits.join(", ") : "none"}; Absent: ${ls.absentDigits.length ? ls.absentDigits.join(", ") : "none"}. Complete planes: ${completePlanes.length ? completePlanes.join("; ") : "none"}; Empty planes: ${emptyPlanes.length ? emptyPlanes.join("; ") : "none"}. Wu Xing totals: ${Object.values(ls.wuXingTotals).map(w => `${w.element} ${w.totalCount}`).join(", ")}.`,
      concepts: ["compensation", "lo-shu", "wu-xing", "birth-date"],
      polarity: "mixed",
      strength: 0.75,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("lo-shu-birth-date", {
        normalizedDate: ls.normalizedDate,
        zerosExcludedCount: ls.zerosExcludedCount,
        derivedNumbersInserted: false,
      }),
    });
  } else {
    evidenceItems.push({
      id: "compensation:lo-shu:birth-date:not_calculated",
      tradition: "firmament",
      category: "uncertainty",
      technique: "lo-shu-birth-date",
      subject: "Birth-date Lo Shu grid",
      statement: `Birth-date Lo Shu grid: not_calculated (${numerology.classicalLoShu.reason}).`,
      concepts: ["compensation", "lo-shu", "not_calculated"],
      polarity: "neutral",
      strength: 0,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("lo-shu-birth-date"),
    });
  }

  if (numerology.classicalPythagorean.status === "calculated") {
    const bn = numerology.classicalPythagorean;
    const countSummary = LO_SHU_DIGITS.map(d => `${d}:${bn.counts[d].count}`).join(", ");
    evidenceItems.push({
      id: "compensation:pythagorean:birth-name",
      tradition: "firmament",
      category: "calculated-fact",
      technique: "pythagorean-birth-name",
      subject: "Birth-name Pythagorean grid",
      statement: `Classical Pythagorean birth-name grid (${bn.totalCountedLetters} normalized Latin letters): counts [${countSummary}]. Repeated: ${bn.repeatedDigits.length ? bn.repeatedDigits.join(", ") : "none"}; Absent: ${bn.absentDigits.length ? bn.absentDigits.join(", ") : "none"}. Wu Xing totals: ${Object.values(bn.wuXingTotals).map(w => `${w.element} ${w.totalCount}`).join(", ")}.`,
      concepts: ["compensation", "pythagorean", "birth-name", "wu-xing"],
      polarity: "mixed",
      strength: 0.7,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("pythagorean-birth-name", {
        totalCountedLetters: bn.totalCountedLetters,
        unsupportedScriptsDetected: bn.unsupportedScriptsDetected,
      }),
    });
  } else {
    evidenceItems.push({
      id: "compensation:pythagorean:birth-name:not_calculated",
      tradition: "firmament",
      category: "uncertainty",
      technique: "pythagorean-birth-name",
      subject: "Birth-name Pythagorean grid",
      statement: `Birth-name Pythagorean grid: not_calculated (${numerology.classicalPythagorean.reason}).`,
      concepts: ["compensation", "pythagorean", "not_calculated"],
      polarity: "neutral",
      strength: 0,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("pythagorean-birth-name"),
    });
  }

  if (numerology.comparison.status === "calculated") {
    const cmp = numerology.comparison;
    evidenceItems.push({
      id: "compensation:custom-combined:grid",
      tradition: "firmament",
      category: "deterministic-rule",
      technique: "custom-combined-compensation",
      subject: "Custom combined Lo Shu & birth-name comparison",
      statement: `Custom combined grid (birth-date total ${numerology.customCombined.rawTotals.birthDateTotal}, birth-name total ${numerology.customCombined.rawTotals.birthNameTotal}; raw counts non-comparable across different lengths): Absent in both [${cmp.absentInBoth.length ? cmp.absentInBoth.join(", ") : "none"}]; Source-specific compensation (${cmp.sourceSpecificCompensation.length}): ${cmp.sourceSpecificCompensation.slice(0, 4).map(c => `${c.digit} via ${c.presentIn}`).join(", ") || "none"}; Shared concentrations (${cmp.sharedConcentration.length}): ${cmp.sharedConcentration.slice(0, 4).map(c => `${c.digit} (${c.birthDateCount}+${c.birthNameCount})`).join(", ") || "none"}.`,
      concepts: ["compensation", "custom-combined", "wu-xing"],
      polarity: "mixed",
      strength: 0.72,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("custom-combined-compensation"),
    });
  }

  for (const bridge of numerology.wuXingGraph.compensationBridges) {
    evidenceItems.push({
      id: bridge.evidenceId,
      tradition: "firmament",
      category: "deterministic-rule",
      technique: "wu-xing-compensation-bridge",
      subject: `${bridge.supportingElement} → ${bridge.targetElement}`,
      statement: bridge.rationale,
      concepts: ["compensation", "wu-xing", bridge.targetElement.toLowerCase(), bridge.supportingElement.toLowerCase()],
      polarity: "supportive",
      strength: 0.68,
      sourceId: "doctrine-of-compensation-v1",
      sourceTrace: makeTrace("wu-xing-compensation-bridge"),
    });
  }

  for (const m of astrologyMethods) {
    if (m.status === "calculated") {
      evidenceItems.push({
        id: m.evidenceIds[0],
        tradition: "firmament",
        category: "deterministic-rule",
        technique: `compensation-${m.methodKey}`,
        subject: m.label,
        statement: `${m.label} (${m.nativeUnits}) — Strongest: ${m.strongestResources.slice(0, 2).join(" | ")}. Lean/Absent: ${m.leanOrAbsentFunctions.slice(0, 2).join(" | ") || "none"}. Compensation: ${m.compensationBridges.slice(0, 1).join(" ")}`,
        concepts: ["compensation", m.methodKey],
        polarity: "mixed",
        strength: 0.8,
        sourceId: "doctrine-of-compensation-v1",
        sourceTrace: makeTrace(`compensation-${m.methodKey}`, { nativeUnits: m.nativeUnits }),
      });
    }
  }

  // Format concise, lossless markdown for AI synthesis packets
  const formatGridSummary = () => {
    const lines: string[] = [];
    if (numerology.classicalLoShu.status === "calculated") {
      const ls = numerology.classicalLoShu;
      lines.push(
        `- **Classical Birth-Date Lo Shu (${ls.normalizedDate})** [compensation:lo-shu:birth-date]: ${ls.totalCountedDigits} counted digits (${ls.zerosExcludedCount} zero(s) excluded, no derived numbers inserted). Counts: ${LO_SHU_DIGITS.map(d => `${d}=${ls.counts[d].count}`).join(", ")}.`
      );
      lines.push(
        `  Repeated: ${ls.repeatedDigits.length ? ls.repeatedDigits.map(d => `${d} (×${ls.counts[d].count}, ${ls.counts[d].element})`).join(", ") : "none"} | Single: ${ls.singleDigits.length ? ls.singleDigits.join(", ") : "none"} | Absent: ${ls.absentDigits.length ? ls.absentDigits.join(", ") : "none"}`
      );
      const complete = ls.planes.filter(p => p.status === "complete").map(p => p.label);
      const empty = ls.planes.filter(p => p.status === "empty").map(p => p.label);
      lines.push(
        `  Planes — Complete: ${complete.length ? complete.join("; ") : "none"} | Empty: ${empty.length ? empty.join("; ") : "none"}`
      );
      lines.push(
        `  Wu Xing (birth date): ${Object.values(ls.wuXingTotals).map(w => `${w.element} ${w.totalCount} (${(w.proportion * 100).toFixed(0)}%)`).join(" · ")}`
      );
    } else {
      lines.push(
        `- **Classical Birth-Date Lo Shu**: not_calculated (${numerology.classicalLoShu.reason})`
      );
    }

    if (numerology.classicalPythagorean.status === "calculated") {
      const bn = numerology.classicalPythagorean;
      lines.push(
        `- **Classical Pythagorean Birth-Name Grid** [compensation:pythagorean:birth-name]: ${bn.totalCountedLetters} normalized Latin letters. Counts: ${LO_SHU_DIGITS.map(d => `${d}=${bn.counts[d].count}`).join(", ")}. Repeated: ${bn.repeatedDigits.length ? bn.repeatedDigits.join(", ") : "none"} | Absent: ${bn.absentDigits.length ? bn.absentDigits.join(", ") : "none"}.`
      );
      lines.push(
        `  Wu Xing (birth name): ${Object.values(bn.wuXingTotals).map(w => `${w.element} ${w.totalCount} (${(w.proportion * 100).toFixed(0)}%)`).join(" · ")}`
      );
    } else {
      lines.push(
        `- **Classical Pythagorean Birth-Name Grid**: not_calculated (${numerology.classicalPythagorean.reason})`
      );
    }

    if (numerology.comparison.status === "calculated") {
      const cmp = numerology.comparison;
      lines.push(
        `- **Custom Combined Comparison (symbolic overlay; separate source lengths non-comparable as raw rates)** [compensation:custom-combined:grid]:`
      );
      lines.push(
        `  Absent in both: ${cmp.absentInBoth.length ? cmp.absentInBoth.join(", ") : "none"}`
      );
      if (cmp.sourceSpecificCompensation.length > 0) {
        lines.push(
          `  Source-specific compensation: ${cmp.sourceSpecificCompensation.map(c => `${c.digit} (${c.element}: absent in ${c.absentIn.replace("_", " ")}, ×${c.presentCount} in ${c.presentIn.replace("_", " ")})`).join(" | ")}`
        );
      }
      if (cmp.sharedConcentration.length > 0) {
        lines.push(
          `  Shared concentrations: ${cmp.sharedConcentration.map(c => `${c.digit} (${c.element}: date ${c.birthDateCount} + name ${c.birthNameCount})`).join(" | ")}`
        );
      }
    }

    if (numerology.comparison.possibleOverexpression.length > 0) {
      lines.push(
        `- **Possible Overexpression Watch**: ${numerology.comparison.possibleOverexpression.map(o => `Digit ${o.digit} (${o.element}) — ${o.excessWatch}`).join(" | ")}`
      );
    }

    if (numerology.wuXingGraph.compensationBridges.length > 0) {
      lines.push(
        `- **Wu Xing Symbolic Compensation Bridges** (Generation: Water→Wood→Fire→Earth→Metal→Water; Control: Wood→Earth→Water→Fire→Metal→Wood):`
      );
      for (const b of numerology.wuXingGraph.compensationBridges) {
        lines.push(`  - [${b.evidenceId}] ${b.rationale}`);
      }
    }

    return lines;
  };

  const formattedMarkdown = [
    `## DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION [compensation:doctrine-overview]`,
    `Policy: Lead with strongest evidenced gifts; show where concentrations may tip into excess; frame absent/lean functions as areas developed through existing strengths, deliberate practice, or collaboration (never a defect or diagnosis). Symbolic numerology is not a scientifically validated personality measurement.`,
    `### Numerology & Wu Xing Symbolic Graph (Classical Sources Distinct from Custom Combined Overlay)`,
    ...formatGridSummary(),
    `### Cross-Method Astrological Compensation (Each Method Retains Native Units — Zero False Equivalence)`,
    ...astrologyMethods.map(m =>
      m.status === "calculated"
        ? `- [${m.evidenceIds[0]}] **${m.label}** (${m.nativeUnits})\n` +
          `  Strongest: ${m.strongestResources.join(" | ")}\n` +
          `  Lean/Absent: ${m.leanOrAbsentFunctions.join(" | ") || "none"}\n` +
          (m.overexpressionWatch.length
            ? `  Excess Watch: ${m.overexpressionWatch.join(" | ")}\n`
            : "") +
          `  Compensation Bridge: ${m.compensationBridges.join(" | ")}`
        : `- [${m.evidenceIds[0]}] **${m.label}**: not_calculated (${m.reason})`
    ),
  ].join("\n");

  return {
    schemaVersion: "compensation-intelligence-v1",
    numerology,
    astrologyMethods,
    synthesisBrief: {
      strongestGifts,
      excessAndOverexpressionRisks,
      absentOrLeanFunctions,
      compensationPathways,
      notCalculatedMethods,
      methodologicalBoundaries,
    },
    evidenceIds,
    evidenceItems,
    formattedMarkdown,
  };
}
