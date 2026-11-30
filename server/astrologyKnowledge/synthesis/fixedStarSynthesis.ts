import type { ChartResult } from "../../astronomy";
import { normalizeLongitude } from "../../../shared/hybrid";
import type { VerifiedFixedStarContact } from "./configurationIntelligence";

export type FixedStarCouplingType =
  | "independent"
  | "conjoined-star-cluster"
  | "locked-cross-axis"
  | "shared-planet-conjunction";

export type RecommendedSoulJourneyPillar =
  | "foundational-karma"
  | "dharma-and-destiny"
  | "artha-karma-mastery"
  | "kama-moksha-legacy";

export interface FixedStarGeometricCluster {
  clusterId: string;
  label: string;
  couplingType: FixedStarCouplingType;
  couplingNote: string;
  isRoyalAxis: boolean;
  tightestOrbDeg: number;
  bodies: string[];
  starNames: string[];
  contacts: VerifiedFixedStarContact[];
  collectiveSynthesisCue: string;
}

export interface FixedStarDomainSynthesisGroup {
  groupId: string;
  house: number;
  domainTitle: string;
  recommendedSoulJourneyPillar: RecommendedSoulJourneyPillar;
  bodies: string[];
  totalContacts: number;
  planetLevelWitnessAxes: number;
  domainIndependentWitnessCount: number;
  uniqueStars: string[];
  witnessClusters: FixedStarGeometricCluster[];
  crossDomainResonanceNotes: string[];
  synthesisDirective: string;
}

export interface FixedStarWitnessSummary {
  totalActiveContacts: number;
  uniqueActiveStars: number;
  domainGroupCount: number;
  planetLevelIndependentAxes: number;
  domainLevelIndependentAxes: number;
  uniqueStellarGridAxes: number;
  inflationGuardrailNote: string;
}

export interface FixedStarSynthesisPlan {
  enrichedContacts: VerifiedFixedStarContact[];
  domainGroups: FixedStarDomainSynthesisGroup[];
  witnessSummary: FixedStarWitnessSummary;
}

export interface FixedStarContactCoverageRecord {
  evidenceId: string;
  body: string;
  bodyHouse: number;
  starName: string;
  contactType: string;
  orbDeg: number;
  isRoyalStar: boolean;
  synthesisGroupId: string;
  geometricClusterId: string;
  geometricClusterLabel: string;
  couplingType: FixedStarCouplingType;
  status: "interpreted" | "omitted";
  citedExplicitly: boolean;
  interpretedInSections: Array<{
    sectionId: string;
    sectionTitle: string;
    matchedMotifs: string[];
    citedExplicitly: boolean;
  }>;
}

export interface FixedStarGroupCoverageRecord {
  groupId: string;
  house: number;
  domainTitle: string;
  recommendedSoulJourneyPillar: RecommendedSoulJourneyPillar;
  bodies: string[];
  totalContacts: number;
  independentWitnessCount: number;
  interpretedContactCount: number;
  omittedContactCount: number;
  omittedStars: string[];
  interpretedInSectionIds: string[];
}

export interface FixedStarNarrativeCoverageAudit {
  totalActiveContacts: number;
  uniqueActiveStars: number;
  independentWitnessAxes: number;
  domainGroupCount: number;
  interpretedContactCount: number;
  omittedContactCount: number;
  explicitlyCitedContactCount: number;
  interpretedGroupCount: number;
  omittedGroupCount: number;
  coveragePercent: number;
  passed: boolean;
  groups: FixedStarGroupCoverageRecord[];
  contacts: FixedStarContactCoverageRecord[];
  omittedSummary: string[];
}

const HOUSE_DOMAIN_TITLES: Record<number, string> = {
  1: "Selfhood, Presence & Personal Direction (House 1)",
  2: "Material Resources, Voice & Practical Mastery (House 2)",
  3: "Initiative, Communication, Craft & Daily Drive (House 3)",
  4: "Private Roots, Sanctuary & Emotional Foundation (House 4)",
  5: "Creative Intelligence, Artistic Expression & Originality (House 5)",
  6: "Daily Discipline, Craft Refinement, Service & Trials (House 6)",
  7: "Public Mirror, Partnerships, Alliances & Contracts (House 7)",
  8: "Crisis Poise, Shared Stakes & Deep Transformation (House 8)",
  9: "Guiding Philosophy, Standards, Mentorship & Cultural Reach (House 9)",
  10: "Vocation, Public Authority & Enduring Standing (House 10)",
  11: "Audiences, Collective Networks & Shared Aims (House 11)",
  12: "Inner Solitude, Devotion, Subconscious Memory & Release (House 12)",
};

const HOUSE_TO_SOUL_JOURNEY_PILLAR: Record<number, RecommendedSoulJourneyPillar> = {
  1: "foundational-karma",
  2: "artha-karma-mastery",
  3: "kama-moksha-legacy",
  4: "foundational-karma",
  5: "dharma-and-destiny",
  6: "artha-karma-mastery",
  7: "kama-moksha-legacy",
  8: "kama-moksha-legacy",
  9: "dharma-and-destiny",
  10: "artha-karma-mastery",
  11: "kama-moksha-legacy",
  12: "kama-moksha-legacy",
};

const ROYAL_STAR_SET = new Set(["Aldebaran", "Regulus", "Antares", "Fomalhaut"]);

function circularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeLongitude(a) - normalizeLongitude(b));
  return Math.min(diff, 360 - diff);
}

/**
 * Shortest distance between two longitudes modulo 90 degrees (detects locked 0/90/180/270 cross axes).
 */
function mod90DistanceDeg(a: number, b: number): number {
  const ma = normalizeLongitude(a) % 90;
  const mb = normalizeLongitude(b) % 90;
  const diff = Math.abs(ma - mb);
  return Math.min(diff, 90 - diff);
}

/**
 * Shortest distance between two longitudes modulo 60 degrees (detects shared 0/60/120/180 aspect grids).
 */
function majorAspectSeparationDeg(a: number, b: number): { aspect: string; orb: number } | null {
  const dist = circularDistanceDeg(a, b);
  const candidates: Array<{ aspect: string; angle: number }> = [
    { aspect: "conjunction", angle: 0 },
    { aspect: "sextile", angle: 60 },
    { aspect: "square", angle: 90 },
    { aspect: "trine", angle: 120 },
    { aspect: "opposition", angle: 180 },
  ];
  let best: { aspect: string; orb: number } | null = null;
  for (const c of candidates) {
    const orb = Math.abs(dist - c.angle);
    if (orb <= 3.0 && (!best || orb < best.orb)) {
      best = { aspect: c.aspect, orb: Number(orb.toFixed(2)) };
    }
  }
  return best;
}

/**
 * Assigns a pure-geometry stellar grid family ID for a set of contacts using ONLY ecliptic coordinates:
 * 1. Conjoined star cluster: stars within 4.0° of each other in longitude (single-linkage clustering).
 * 2. Locked 90°/180° cross axis: stars whose longitudes align modulo 90° within 2.5° (e.g., the 4 Royal Stars at 45°/135°/225°/315°).
 */
function buildStellarGridFamilies(
  contacts: VerifiedFixedStarContact[]
): Map<string, { familyId: string; familyLabel: string; couplingKind: "conjoined-star-cluster" | "locked-cross-axis" | "independent"; starNames: string[] }> {
  // Unique stars by name -> longitude
  const starLongs = new Map<string, number>();
  for (const c of contacts) {
    if (!starLongs.has(c.starName)) {
      starLongs.set(c.starName, normalizeLongitude(c.starLongitude));
    }
  }
  const names = Array.from(starLongs.keys()).sort((a, b) => (starLongs.get(a)! - starLongs.get(b)!));

  // Union-Find over active stars
  const parent = new Map<string, string>(names.map(n => [n, n]));
  const edgeKind = new Map<string, Set<"cluster" | "cross">>();
  const find = (x: string): string => {
    let cur = x;
    while (parent.get(cur) !== cur) cur = parent.get(cur)!;
    let node = x;
    while (parent.get(node) !== cur) {
      const next = parent.get(node)!;
      parent.set(node, cur);
      node = next;
    }
    return cur;
  };
  const union = (a: string, b: string, kind: "cluster" | "cross") => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
    const root = find(a);
    if (!edgeKind.has(root)) edgeKind.set(root, new Set());
    edgeKind.get(root)!.add(kind);
  };

  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      const la = starLongs.get(a)!;
      const lb = starLongs.get(b)!;
      const dist = circularDistanceDeg(la, lb);
      if (dist <= 4.0) {
        union(a, b, "cluster");
      } else if (mod90DistanceDeg(la, lb) <= 2.5) {
        // Only couple onto a 90°/180° cross axis if at least one star is Royal OR they are exact cross-opposites/squares
        // that are co-hit by the same natal planet in this chart!
        const sharedPlanet = contacts.some(
          c1 =>
            c1.starName === a &&
            contacts.some(c2 => c2.starName === b && c2.body === c1.body)
        );
        if (sharedPlanet) {
          union(a, b, "cross");
        }
      }
    }
  }

  // Group stars by connected component root
  const groups = new Map<string, string[]>();
  for (const n of names) {
    const r = find(n);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r)!.push(n);
  }

  const starToFamily = new Map<
    string,
    {
      familyId: string;
      familyLabel: string;
      couplingKind: "conjoined-star-cluster" | "locked-cross-axis" | "independent";
      starNames: string[];
    }
  >();

  for (const [root, members] of Array.from(groups.entries())) {
    const sortedMembers = [...members].sort();
    const isRoyalCross =
      sortedMembers.length > 1 && sortedMembers.every(m => ROYAL_STAR_SET.has(m));
    const maxSpan = sortedMembers.reduce((max, m1) => {
      return sortedMembers.reduce((innerMax, m2) => {
        return Math.max(innerMax, circularDistanceDeg(starLongs.get(m1)!, starLongs.get(m2)!));
      }, max);
    }, 0);

    const couplingKind: "conjoined-star-cluster" | "locked-cross-axis" | "independent" =
      sortedMembers.length === 1
        ? "independent"
        : maxSpan <= 6.0
          ? "conjoined-star-cluster"
          : "locked-cross-axis";

    const slug = sortedMembers.map(s => s.toLowerCase().replace(/[^a-z0-9]+/g, "")).join("-");
    const familyId = isRoyalCross
      ? "stellar-axis:royal-cross-15-fixed"
      : `stellar-axis:${slug}`;

    let familyLabel: string;
    if (sortedMembers.length === 1) {
      familyLabel = `${sortedMembers[0]} (Independent Star)`;
    } else if (isRoyalCross) {
      familyLabel = `Royal Cross 15° Fixed Axis (${sortedMembers.join(" / ")})`;
    } else if (couplingKind === "conjoined-star-cluster") {
      familyLabel = `Conjoined Stellar Cluster (${sortedMembers.join(" / ")}; span ${maxSpan.toFixed(1)}°)`;
    } else {
      familyLabel = `Locked Cross Axis (${sortedMembers.join(" / ")})`;
    }

    const info = { familyId, familyLabel, couplingKind, starNames: sortedMembers };
    for (const m of sortedMembers) {
      starToFamily.set(m, info);
    }
  }

  return starToFamily;
}

/**
 * Builds the deterministic Fixed-Star Synthesis Plan:
 * - Groups all active fixed-star planetary contacts by House / Life Domain
 * - Deduplicates geometrically coupled contacts (conjoined star clusters, locked 90°/180° Royal/Cross axes,
 *   and closely conjunct planets hitting the same star/axis) so interpretive weight is NEVER inflated
 * - Preserves 100% lossless access to every active contact's individual symbolic doctrine
 */
export function buildFixedStarSynthesisPlan(
  contacts: VerifiedFixedStarContact[],
  chart?: ChartResult
): FixedStarSynthesisPlan {
  if (contacts.length === 0) {
    return {
      enrichedContacts: [],
      domainGroups: [],
      witnessSummary: {
        totalActiveContacts: 0,
        uniqueActiveStars: 0,
        domainGroupCount: 0,
        planetLevelIndependentAxes: 0,
        domainLevelIndependentAxes: 0,
        uniqueStellarGridAxes: 0,
        inflationGuardrailNote:
          "0 qualifying Active Fixed-Star Configurations formed; all catalogued fixed stars are Passive Placements excluded from synthesis.",
      },
    };
  }

  const planetLon = new Map<string, number>();
  if (chart) {
    for (const b of chart.movingBodies) {
      planetLon.set(b.name, normalizeLongitude(b.longitude));
    }
  }

  const starToFamily = buildStellarGridFamilies(contacts);

  // Group contacts by natal planet's house (life domain)
  const byHouse = new Map<number, VerifiedFixedStarContact[]>();
  for (const c of contacts) {
    const h = c.bodyHouse || 1;
    if (!byHouse.has(h)) byHouse.set(h, []);
    byHouse.get(h)!.push(c);
  }

  const enrichedMap = new Map<string, VerifiedFixedStarContact>();
  const domainGroups: FixedStarDomainSynthesisGroup[] = [];

  // Pre-track which houses share a stellar family for cross-domain resonance notes
  const familyToHouses = new Map<string, Array<{ house: number; bodies: string[]; stars: string[] }>>();
  for (const [house, hContacts] of Array.from(byHouse.entries())) {
    const famLocal = new Map<string, { bodies: Set<string>; stars: Set<string> }>();
    for (const c of hContacts) {
      const fam = starToFamily.get(c.starName)!;
      if (!famLocal.has(fam.familyId)) {
        famLocal.set(fam.familyId, { bodies: new Set(), stars: new Set() });
      }
      famLocal.get(fam.familyId)!.bodies.add(c.body);
      famLocal.get(fam.familyId)!.stars.add(c.starName);
    }
    for (const [fid, data] of Array.from(famLocal.entries())) {
      if (!familyToHouses.has(fid)) familyToHouses.set(fid, []);
      familyToHouses.get(fid)!.push({
        house,
        bodies: Array.from(data.bodies),
        stars: Array.from(data.stars),
      });
    }
  }

  let totalPlanetLevelAxes = 0;
  let totalDomainLevelAxes = 0;

  for (const [house, hContacts] of Array.from(byHouse.entries())) {
    const groupId = `star-group:h${house}`;
    const domainTitle = HOUSE_DOMAIN_TITLES[house] ?? `House ${house} Life Domain`;
    const recommendedSoulJourneyPillar = HOUSE_TO_SOUL_JOURNEY_PILLAR[house] ?? "dharma-and-destiny";

    // Step 1: Count planet-level independent axes within this house (planet x stellarFamily)
    const planetFamilyBuckets = new Map<string, VerifiedFixedStarContact[]>();
    for (const c of hContacts) {
      const fam = starToFamily.get(c.starName)!;
      const key = `${c.body}::${fam.familyId}`;
      if (!planetFamilyBuckets.has(key)) planetFamilyBuckets.set(key, []);
      planetFamilyBuckets.get(key)!.push(c);
    }
    const planetLevelWitnessAxes = planetFamilyBuckets.size;
    totalPlanetLevelAxes += planetLevelWitnessAxes;

    // Step 2: Merge planet-family buckets within the SAME house if the two planets are closely conjunct (<= 5°)
    // and activate the exact same stellar family (e.g. Sun–Pluto 0.59° both trining Altair, or Uranus–Venus 3.62° both hitting Royal Cross)
    const domainBuckets = new Map<string, VerifiedFixedStarContact[]>();
    for (const [key, bucket] of Array.from(planetFamilyBuckets.entries())) {
      const [body, familyId] = key.split("::");
      const bodyL = planetLon.get(body);
      let mergedKey: string | null = null;

      for (const [existingKey, existingContacts] of Array.from(domainBuckets.entries())) {
        const [, existingFamilyId] = existingKey.split("::");
        if (existingFamilyId !== familyId) continue;
        // Check if body is within 5.5° of any planet already in existingContacts
        const isConjunct = existingContacts.some(ec => {
          const el = planetLon.get(ec.body);
          if (bodyL != null && el != null) {
            return circularDistanceDeg(bodyL, el) <= 5.5;
          }
          return false;
        });
        if (isConjunct) {
          mergedKey = existingKey;
          break;
        }
      }

      if (mergedKey) {
        domainBuckets.get(mergedKey)!.push(...bucket);
      } else {
        domainBuckets.set(`${body}::${familyId}`, [...bucket]);
      }
    }

    const witnessClusters: FixedStarGeometricCluster[] = [];
    for (const [bKey, clusterContacts] of Array.from(domainBuckets.entries())) {
      const [, familyId] = bKey.split("::");
      const sortedContacts = [...clusterContacts].sort(
        (a, b) => a.orbDeg - b.orbDeg || (b.corroborationScore - a.corroborationScore)
      );
      const bodiesInCluster = Array.from(new Set(sortedContacts.map(c => c.body)));
      const starsInCluster = Array.from(new Set(sortedContacts.map(c => c.starName)));
      const fam = starToFamily.get(sortedContacts[0].starName)!;
      const isRoyalAxis = sortedContacts.some(c => c.isRoyalStar);
      const tightestOrbDeg = Math.min(...sortedContacts.map(c => c.orbDeg));

      let couplingType: FixedStarCouplingType;
      let couplingNote: string;
      if (sortedContacts.length === 1) {
        couplingType = "independent";
        couplingNote = `Independent stellar witness (${sortedContacts[0].body} ${sortedContacts[0].contactType} ${sortedContacts[0].starName}, ${sortedContacts[0].orbDeg}°).`;
      } else if (bodiesInCluster.length > 1 && starsInCluster.length === 1) {
        couplingType = "shared-planet-conjunction";
        couplingNote = `Geometrically coupled shared activation (${sortedContacts.length} contacts = 1 witness axis): closely conjunct ${bodiesInCluster.join(" + ")} in House ${house} both aspect ${starsInCluster[0]}; synthesize as one unified planetary-star drive without double-counting.`;
      } else if (bodiesInCluster.length > 1 && fam.couplingKind === "locked-cross-axis") {
        couplingType = "locked-cross-axis";
        couplingNote = `Geometrically coupled axis (${sortedContacts.length} contacts = 1 shared axis across conjunct ${bodiesInCluster.join(" + ")}): ${starsInCluster.join(", ")} are locked on one 90°/180° cross, so aspecting one mathematically triggers the whole cross; blend each star's individual nuance without multiplying weight ${sortedContacts.length}×.`;
      } else if (fam.couplingKind === "locked-cross-axis") {
        couplingType = "locked-cross-axis";
        couplingNote = `Geometrically locked cross axis (${sortedContacts.length} contacts = 1 witness axis): ${starsInCluster.join(", ")} sit on the same 90°/180° ecliptic cross hit by ${bodiesInCluster[0]}; synthesize all ${starsInCluster.length} star doctrines together as one unified axis rather than ${sortedContacts.length} independent witnesses.`;
      } else {
        couplingType = "conjoined-star-cluster";
        couplingNote = `Geometrically coupled star cluster (${sortedContacts.length} contacts = 1 witness axis): ${starsInCluster.join(", ")} occupy the same narrow degree band hit by ${bodiesInCluster.join(" + ")}; weave each star's distinct shade into one cohesive theme without inflating count.`;
      }

      const clusterId = `${groupId}:${familyId.replace("stellar-axis:", "")}:${bodiesInCluster.map(b => b.toLowerCase()).join("-")}`;
      const isClusterRoyalCross =
        starsInCluster.length > 1 && starsInCluster.every(s => ROYAL_STAR_SET.has(s));
      const starGroupDescriptor =
        starsInCluster.length === 1
          ? `${starsInCluster[0]}${isRoyalAxis ? " (Royal Star)" : ""}`
          : isClusterRoyalCross
            ? `Royal Cross Axis (${starsInCluster.join(" / ")})`
            : couplingType === "locked-cross-axis"
              ? `Locked Cross Axis (${starsInCluster.join(" / ")})`
              : `Conjoined Star Cluster (${starsInCluster.join(" / ")})`;
      const label = `${bodiesInCluster.join(" + ")} → ${starGroupDescriptor}`;

      const collectiveSynthesisCue = sortedContacts
        .map(c => `${c.starName} (${c.body} ${c.contactType} ${c.orbDeg}°): ${c.gift}`)
        .join(" | ");

      const evidenceIdList = sortedContacts.map(c => c.evidenceId);
      for (const c of sortedContacts) {
        enrichedMap.set(c.evidenceId, {
          ...c,
          synthesisGroupId: groupId,
          geometricClusterId: clusterId,
          geometricClusterLabel: label,
          couplingType,
          coupledWithEvidenceIds: evidenceIdList.filter(id => id !== c.evidenceId),
        });
      }

      witnessClusters.push({
        clusterId,
        label,
        couplingType,
        couplingNote,
        isRoyalAxis,
        tightestOrbDeg,
        bodies: bodiesInCluster,
        starNames: starsInCluster,
        contacts: sortedContacts.map(c => enrichedMap.get(c.evidenceId)!),
        collectiveSynthesisCue,
      });
    }

    // Order clusters within the house by Royal priority / tightest orb / contact count
    witnessClusters.sort(
      (a, b) =>
        Number(b.isRoyalAxis) - Number(a.isRoyalAxis) ||
        a.tightestOrbDeg - b.tightestOrbDeg ||
        b.contacts.length - a.contacts.length
    );

    const domainIndependentWitnessCount = witnessClusters.length;
    totalDomainLevelAxes += domainIndependentWitnessCount;

    // Cross-domain resonance notes (e.g., Jupiter H7 mirroring Mercury H5 via 0.10° sextile)
    const crossDomainResonanceNotes: string[] = [];
    const seenCross = new Set<string>();
    for (const c of hContacts) {
      const fam = starToFamily.get(c.starName)!;
      const otherHouses = (familyToHouses.get(fam.familyId) ?? []).filter(x => x.house !== house);
      for (const oh of otherHouses) {
        const pairKey = `${fam.familyId}::h${oh.house}`;
        if (seenCross.has(pairKey)) continue;
        seenCross.add(pairKey);
        const bodyLonA = planetLon.get(c.body);
        const aspectHint = oh.bodies
          .map(ob => {
            const bodyLonB = planetLon.get(ob);
            if (bodyLonA == null || bodyLonB == null) return null;
            const sep = majorAspectSeparationDeg(bodyLonA, bodyLonB);
            return sep ? `${c.body} ${sep.aspect} ${ob} (${sep.orb}°)` : null;
          })
          .filter(Boolean)
          .join(", ");
        crossDomainResonanceNotes.push(
          `Shares ${fam.familyLabel} with House ${oh.house} (${oh.bodies.join(", ")})${aspectHint ? ` via natal ${aspectHint}` : ""}: treat as a cross-house bridge rather than independent inflation.`
        );
      }
    }

    const bodiesInHouse = Array.from(new Set(hContacts.map(c => c.body)));
    const uniqueStarsInHouse = Array.from(new Set(hContacts.map(c => c.starName)));

    const synthesisDirective =
      `Synthesize all ${hContacts.length} active contacts across ${uniqueStarsInHouse.length} star(s) in ${domainTitle} ` +
      `(${domainIndependentWitnessCount} independent domain witness axis/axes) into cohesive, flowing prose organized around ` +
      `${bodiesInHouse.join(", ")}'s real-world life function—weaving EVERY star's individual symbolic nuance (gift + test) ` +
      `without listing aspects separately and without inflating geometrically coupled contacts.`;

    domainGroups.push({
      groupId,
      house,
      domainTitle,
      recommendedSoulJourneyPillar,
      bodies: bodiesInHouse,
      totalContacts: hContacts.length,
      planetLevelWitnessAxes,
      domainIndependentWitnessCount,
      uniqueStars: uniqueStarsInHouse,
      witnessClusters,
      crossDomainResonanceNotes,
      synthesisDirective,
    });
  }

  // Sort domain groups by independent witness concentration, then total active contacts
  domainGroups.sort(
    (a, b) =>
      b.domainIndependentWitnessCount - a.domainIndependentWitnessCount ||
      b.totalContacts - a.totalContacts ||
      a.house - b.house
  );

  const uniqueStellarGridAxes = new Set(Array.from(starToFamily.values()).map(f => f.familyId)).size;
  const uniqueActiveStars = new Set(contacts.map(c => c.starName)).size;

  const inflationGuardrailNote =
    `${contacts.length} qualifying active contacts across ${uniqueActiveStars} active stars consolidate geometrically into ` +
    `${totalDomainLevelAxes} independent domain-level witness axes (${totalPlanetLevelAxes} planet-level axes; ${uniqueStellarGridAxes} distinct stellar grid axes) ` +
    `across ${domainGroups.length} life domains. Activation determines inclusion (all ${contacts.length} contacts must contribute their individual symbolic meaning); ` +
    `geometric deduplication and corroboration determine interpretive emphasis.`;

  const enrichedContacts = contacts.map(c => enrichedMap.get(c.evidenceId) ?? c);

  return {
    enrichedContacts,
    domainGroups,
    witnessSummary: {
      totalActiveContacts: contacts.length,
      uniqueActiveStars,
      domainGroupCount: domainGroups.length,
      planetLevelIndependentAxes: totalPlanetLevelAxes,
      domainLevelIndependentAxes: totalDomainLevelAxes,
      uniqueStellarGridAxes,
      inflationGuardrailNote,
    },
  };
}

/**
 * Formats the Fixed-Star Synthesis Plan into a structured, lossless, domain-grouped prompt block
 * for Master Synthesizer and Soul Journey.
 */
export function formatFixedStarSynthesisPlanForPrompt(
  plan: FixedStarSynthesisPlan,
  passiveFixedStars: Array<{ starName: string; starHouse: number; isRoyalStar: boolean }>,
  options: { includeSoulJourneyMapping?: boolean } = {}
): string {
  if (plan.domainGroups.length === 0) {
    return `- Evaluated all 30 canonical fixed stars across all 5 major aspects against natal planets (Royal Stars 5° orb; other stars 2° orb): 0 qualifying Active Fixed-Star Configurations. All ${passiveFixedStars.length} catalogued stars are Passive Placements (chart details only; excluded from synthesis).`;
  }

  const lines: string[] = [
    `SUMMARY: ${plan.witnessSummary.inflationGuardrailNote}`,
    `RULE: Activation determines inclusion. Corroboration & geometric independence determine emphasis. Synthesis determines expression.`,
    `HOW TO WRITE THIS: NEVER produce a list of ${plan.witnessSummary.totalActiveContacts} separate aspects. Group related contacts into cohesive paragraphs by planetary function & life domain below, weaving EVERY active star's individual symbolic meaning (gift + test) naturally into lived human language with each exact planet–aspect–star relationship named naturally in its own interpretive paragraph, plus the relevant life domain and concrete human meaning. Use recognizable wording such as “Mercury square Capella”. Do not treat an evidence ID or a generic keyword as interpretation.`,
    ``,
  ];

  plan.domainGroups.forEach((group, idx) => {
    const pillarTag = options.includeSoulJourneyMapping
      ? ` | Target Chapter: ${group.recommendedSoulJourneyPillar}`
      : "";
    lines.push(
      `#### DOMAIN GROUP ${idx + 1}: ${group.domainTitle}${pillarTag}`
    );
    lines.push(
      `- Active Planets: ${group.bodies.join(", ")} | Qualifying Contacts: ${group.totalContacts} across ${group.uniqueStars.length} stars → **${group.domainIndependentWitnessCount} Independent Witness ${group.domainIndependentWitnessCount === 1 ? "Axis" : "Axes"}**`
    );
    if (group.crossDomainResonanceNotes.length > 0) {
      lines.push(`- Cross-Domain Geometric Resonance (do not double-inflate): ${group.crossDomainResonanceNotes.join(" | ")}`);
    }

    for (const cluster of group.witnessClusters) {
      const tag =
        cluster.couplingType === "independent"
          ? "INDEPENDENT WITNESS"
          : `GEOMETRICALLY COUPLED (${cluster.contacts.length} contacts = 1 axis)`;
      lines.push(`  * [${tag}] **${cluster.label}** — ${cluster.couplingNote}`);
      for (const c of cluster.contacts) {
        const ruledLabel = c.bodyRulesHouses.length ? `, rules H${c.bodyRulesHouses.join(",H")}` : "";
        const corrobShort = c.corroboratingConfigurations.slice(0, 2).join("; ");
        const limitShort = c.contradictingOrLimitingFactors
          .filter(x => !x.startsWith("Star nemesis/test:"))
          .slice(0, 2)
          .join("; ");
        lines.push(
          `    - [${c.evidenceId}] (${c.emphasisTier.toUpperCase()}) ${c.body} (${c.bodySign} H${c.bodyHouse}, ${c.bodyDignity}${ruledLabel}; ${c.bodyFunction}) ${c.contactType.toUpperCase()} ${c.isRoyalStar ? "Royal Star " : ""}${c.starName} (${c.orbDeg}°, ${c.aspectNature}) | Meaning: ${c.traditionalMeaning} | Gift: ${c.gift} | Test: ${c.nemesis}${corrobShort ? ` | Corroboration: ${corrobShort}` : ""}${limitShort ? ` | Limits: ${limitShort}` : ""}`
        );
      }
    }
    lines.push(`- Synthesis Directive: ${group.synthesisDirective}`);
    lines.push(``);
  });

  const passiveRoyal = passiveFixedStars
    .filter(p => p.isRoyalStar)
    .map(p => `${p.starName} (H${p.starHouse})`);
  lines.push(
    `- Passive Fixed-Star Placements Excluded from Synthesis (${passiveFixedStars.length} catalog stars with 0 qualifying natal planetary major aspects${passiveRoyal.length ? `, including passive Royal Star(s): ${passiveRoyal.join(", ")}` : ""}): chart details only; DO NOT weave passive placements into the reading.`
  );

  return lines.join("\n");
}

/**
 * Canonical 30-Star Individual Symbolic Motif Registry.
 * Matches genuine human-language expression of each star's individual symbolic doctrine
 * inside finished reader-facing prose (alongside the exact relationship and life domain).
 */
export const STAR_SYMBOLIC_MOTIFS: Record<string, Array<{ label: string; regex: RegExp }>> = {
  Aldebaran: [
    { label: "moral integrity / honesty", regex: /\b(?:moral integrity|uncompromising (?:honesty|ethical(?:\s+core)?)|unflinching honesty|strict(?:er)? integrity|ethical (?:line|compass|standing|corners?|integrity|clarity|core)|cutting corners|uprightness|uncompromised|honor(?:able)?|principled leader(?:ship)?)\b/i },
    { label: "pioneering public stewardship", regex: /\b(?:public stewardship|pioneering leadership|executive prominence|stand(?:ing)? firm under (?:intense )?(?:public )?pressure|in the face of (?:intense )?public pressure)\b/i },
  ],
  Regulus: [
    { label: "sovereign distinction / magnanimous authority", regex: /\b(?:magnanimous|sovereign(?:ty)?|nobility of spirit|natural command|public distinction|elevat(?:e|ing) others|distinguish(?:es|ing)? yourself|distinctive authority|crown|high visibility)\b/i },
    { label: "retaliation / hubris test", regex: /\b(?:retaliat(?:e|es|ing|ion)|vindictive(?:ness)?|petty revenge|humiliat(?:e|ing) rivals|hubris|stoop(?:ing)? to petty)\b/i },
  ],
  Antares: [
    { label: "strategic intensity / high-stakes courage", regex: /\b(?:strategic intensity|high[- ]stakes|stakes are high|life-or-death|life-and-death|unflinching courage|deep transformative conviction|fierce ambition|extremes)\b/i },
    { label: "obsession / manufactured crisis test", regex: /\b(?:manufactur(?:e|ing) (?:a )?crisis|obsession|obsessive|compulsion|too quiet|destructive intensity)\b/i },
  ],
  Fomalhaut: [
    { label: "transcendent artistic/spiritual ideal", regex: /\b(?:transcendent (?:visions?|ideals?|convictions?)|visionary ideals?|poetic.{0,24}vision|spiritual (?:vision|conviction|ideal|resonance)|enduring cultural|artistic (?:imprint|idealism)|outliv(?:e|es|ing) (?:the self|your immediate)|lasting cultural|noble ideal)\b/i },
    { label: "vanity / ungrounded illusion test", regex: /\b(?:corrupt(?:ing)? (?:a |your )?(?:pure )?ideal|ungrounded ideals?|ungrounded illusion|escapis(?:m|t)|personal vanity|pride or vanity)\b/i },
  ],
  Denebola: [
    { label: "principled dissent / unorthodox perspective", regex: /\b(?:principled dissent|dissent(?:ing|er)?|outside (?:the |mainstream )?consensus|edge of consensus|challenge(?:s|ing)? (?:institutional |conventional )?norms|original viewpoints?|avant-garde|unconventional (?:vantage|perspective|vision|expression|path)|unorthodox|nonconform(?:ist|ity|ing)?|iconoclast(?:ic)?|independent (?:vision|thinking|stance)|notoriety|reformist|contrarian)\b/i },
  ],
  Sirius: [
    { label: "outsized brilliance / fierce devotion / guardianship", regex: /\b(?:scorching|scorch(?:ing)?|burnout|outsized (?:collective )?(?:consequences|impact|reach)|fierce devotion|protective,?\s+guardian(?:-like|ship)?|guardian-like|historic reach|blazing|high-wattage|small.{0,24}actions.{0,32}outsized|radiant visibility|searing)\b/i },
  ],
  Canopus: [
    { label: "long-horizon navigation / protracted voyage", regex: /\b(?:long-range|long-horizon|long horizons?|navigat(?:e|ing|or|ion)|safe harbor|vast journeys?|protracted voyages?|steering (?:complex|collective)|distant horizon|chart(?:ing)? (?:far|long|unfamiliar)|steady helm|voyager)\b/i },
  ],
  Vega: [
    { label: "musical / aesthetic enchantment & captivating grace", regex: /\b(?:musical|aesthetic (?:refinement|mastery|grace|enchantment|allure)|artistic enchantment|captivating (?:creative )?presence|harmoniz(?:e|ing) audiences|enchant(?:ing|ment)|melodic|hypnotic (?:grace|artistry|charm|presence)|persuasive (?:cultural )?grace|magnetic charisma)\b/i },
  ],
  Alhena: [
    { label: "dedicated mission / expressive grace / step-by-step cause", regex: /\b(?:dedicated mission|serving a mission|deeply felt cause|humanitarian|peace-making|rhetorical elegance|expressive elegance|grace of diplomatic|distinctive mark|step by step|devoted to a (?:cause|mission|path)|commit(?:ting)? to a cause|mission-driven|walking a (?:dedicated|chosen) path)\b/i },
  ],
  Capella: [
    { label: "inquisitive curiosity / inventive agility / fierce independence", regex: /\b(?:inquisitive|intellectual curiosity|intellectually independent|fiercely independent|inventive agility|restless (?:curiosity|experimentation|inquiry)|fierce love of independence|self-directed freedom|protect(?:ing|s)?\s+(?:your\s+|their\s+|one's\s+|your\s+own\s+and\s+others'?\s+|own\s+and\s+others'?\s+)?autonomy|resourceful adaptability|agile questioning|experimental mind)\b/i },
  ],
  Bellatrix: [
    { label: "fearless strategic candor / courage forged in adversity", regex: /\b(?:fearless (?:strategic )?candor|martial eloquence|resilience under fire|forged through adversity|confronting (?:shadow|resistance)|hard-won authority|outspoken courage|direct confrontation|blunt candor)\b/i },
  ],
  Mintaka: [
    { label: "organizational precision / clear-eyed diplomacy / alert timing", regex: /\b(?:organizational perception|clear-eyed,? diplomatic|clear-eyed diplomacy|disciplined resource|pivotal negotiations?|alert timing|exacting precision|calibrated (?:structure|craft|precision)|orderly|navigating complex structures|methodical clarity)\b/i },
  ],
  Alnilam: [
    { label: "uniting disparate efforts / spotlight composure", regex: /\b(?:unit(?:e|ing) disparate|synthesiz(?:e|ing) disparate|disparate (?:efforts|elements|threads).{0,24}coherent|coherent whole|radiant composure|composure under (?:public )?scrutiny|fleeting applause|sudden spotlight|high-profile responsibility|orchestrat(?:e|ing) complexity|lasting value over applause|grand architecture)\b/i },
  ],
  Castor: [
    { label: "eloquent storytelling / nimble wit / brilliance & vulnerability", regex: /\b(?:storytelling|subtle wit|nimble wit|wit and resilience|inventive articulation|razor-sharp intellect|literary|brilliance and vulnerability|communicative distinction|dual-edged|versatile (?:voice|phrasing|eloquence)|compelling cultural form)\b/i },
  ],
  Pollux: [
    { label: "hard-edged candor / tested endurance / direct experience", regex: /\b(?:hard-edged candor|tested endurance|direct experience rather than theory|harsh criticism|gritty|tenacity|investigative realism|fearless endurance|weather(?:ing|ed) (?:harsh|hard|blows|scrutiny)|battle-tested)\b/i },
  ],
  Markab: [
    { label: "steadfast intellectual anchor / reliability vs. recklessness", regex: /\b(?:steady (?:mental )?anchor|steadfast|dependable judgment|recklessness|grounded reliability|steady anchor|drift(?:ing)? without|durable practical|protect(?:ing)? hard-won)\b/i },
  ],
  Zubenelgenubi: [
    { label: "rebalancing inequities / social justice / principled advocacy", regex: /\b(?:systemic inequit(?:y|ies)|social justice|commitment to justice|balanc(?:e|ing) (?:the )?scales|principled advocacy|unflinching fairness|collective repair|rebalanc(?:e|ing)|rectif(?:y|ying) imbalance|personal cost.{0,36}(?:inequit(?:y|ies)|justice|fairness|reform))\b/i },
  ],
  Procyon: [
    { label: "quick-witted resourcefulness / fleeting openings / rapid consolidation", regex: /\b(?:fleeting openings?|quick-witted|swift initiative|sudden elevation|consolidat(?:e|ing) (?:gains|momentum)|evaporat(?:e|ing)|rapid pivot|seiz(?:e|ing) (?:brief|fleeting|sudden)|decisive breakthroughs?)\b/i },
  ],
  Algol: [
    { label: "unflinching crisis poise / confronting terrifying realities / protecting vulnerable", regex: /\b(?:terrifying realities|lose (?:one's|your) head|protective ferocity|protect(?:ing)? (?:and support(?:ing)? )?(?:those who are |the )?vulnerable|raw,? unvarnished|visceral (?:outrage|intensity)|without blinking|unblinking|unflinching (?:poise|clarity)|face (?:the )?darkest)\b/i },
  ],
  Altair: [
    { label: "bold daring / soaring ambition / decisive ascent", regex: /\b(?:bold daring|eagle-eyed|high-altitude (?:vision|thinking|perspective)|decisive risks?|sudden ascent|fearless initiative|soaring ambition|audacious|rally(?:ing)? others to bold|bold (?:ascent|leap|nerve))\b/i },
  ],
  Rigel: [
    { label: "technical / practical mastery / instructive craftsmanship", regex: /\b(?:technical (?:mastery|skills?|problems?|knowledge)|practical (?:knowledge|mastery|skill)|engineering|teaching skill|pedagogical skill|inventive skill|continual effort to maintain|instructive|hands-on mastery|durable (?:craft|enterprise|skill)|mastery through continual)\b/i },
  ],
  Hamal: [
    { label: "fierce self-directed independence / pioneering alone", regex: /\b(?:fierce independence|headstrong|arbitrary authority|pioneer(?:ing)? a hard path alone|self-directed courage)\b/i },
  ],
  Polaris: [
    { label: "true north / unwavering directional compass", regex: /\b(?:true north|unwavering orientation|directional anchor|steady.{0,18}compass|disoriented)\b/i },
  ],
  Spica: [
    { label: "refined mastery / unexpected grace / safe passage", regex: /\b(?:unexpected grace|refined mastery|safe passage|scholarship or art|protected amidst)\b/i },
  ],
  Pleiades: [
    { label: "compassionate artistry / mourning into empathy / prophetic sensitivity", regex: /\b(?:unspoken grief|mourning transformed|compassionate artistry|artistic poignancy|prophetic|heightened inner sight)\b/i },
  ],
  Betelgeuse: [
    { label: "unconstrained ambition / swift executive command / tangible results", regex: /\b(?:unconstrained ambition|bold executive drive|decisive command|swift strategic coordination|tangible results)\b/i },
  ],
  Alnitak: [
    { label: "disciplined stewardship / architectural planning / patient command", regex: /\b(?:disciplined stewardship|administrative stamina|architectural planning|patient command|structured enterprises?)\b/i },
  ],
  Arcturus: [
    { label: "pathfinding leadership / uncharted frontiers / enduring renown", regex: /\b(?:pathfinding|uncharted frontiers?|pioneering a new standard|enduring renown|unfamiliar territory)\b/i },
  ],
  Deneb: [
    { label: "elevated artistic idealism / sweeping visionary breadth", regex: /\b(?:elevated artistic idealism|sweeping creative vision|visionary breadth|lofty ideals into accessible)\b/i },
  ],
  Nunki: [
    { label: "authoritative voice / truthful proclamation / broad cultural reach", regex: /\b(?:authoritative voice|diplomatic proclamation|articulate conviction|truthfulness|credibility that travels)\b/i },
  ],
};

/**
 * Verifies the FINISHED NARRATIVE itself (prose + section traceability) against ALL active
 * fixed-star contacts and their domain synthesis groups.
 */
const COVERAGE_DOMAIN_CUES: Record<number, RegExp> = {
  1: /\b(?:selfhood|identity|personal direction|self-expression|independence)\b/i,
  2: /\b(?:resources|money|finances|income|material|possessions|earnings)\b/i,
  3: /\b(?:communication|learning|writing|siblings|daily drive|speaking)\b/i,
  4: /\b(?:home|family|roots|private foundation|upbringing)\b/i,
  5: /\b(?:creative|creativity|artistic|artistry|performance|performing|originality|play|children)\b/i,
  6: /\b(?:daily work|daily discipline|craft|routine|service|health|maintenance)\b/i,
  7: /\b(?:partnerships?|alliances?|contracts?|negotiations?|relationships?)\b/i,
  8: /\b(?:crisis|shared resources|shared stakes|intimacy|transformation|loss|vulnerability)\b/i,
  9: /\b(?:philosophy|beliefs|mentorship|education|cultural reach|higher learning|principles)\b/i,
  10: /\b(?:career|vocation|public authority|reputation|professional|public standing)\b/i,
  11: /\b(?:audiences?|networks?|friends|collective|community|shared aims)\b/i,
  12: /\b(?:solitude|private|inner life|subconscious|retreat|seclusion|inner sanctuary)\b/i,
};
const COVERAGE_ORDINALS = ['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const COVERAGE_ASPECT_WORDS: Record<string, string> = {
  conjunction: 'conjunct(?:ion)?', sextile: 'sextile(?:s)?',
  square: 'square(?:s)?', trine: 'trine(?:s)?',
  opposition: 'opposition|opposite|opposes',
};
function coverageEscape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function contactParagraphs(text: string, c: VerifiedFixedStarContact): string[] {
  const aspect = COVERAGE_ASPECT_WORDS[c.contactType];
  if (!aspect) return [];
  const body = coverageEscape(c.body);
  const star = coverageEscape(c.starName);
  const relation = new RegExp(`\\b(?:${body}|${star})(?:['’]s)?\\s+(?:(?:is|forms|in|a|an)\\s+)*(?:${aspect})(?:\\s+(?:to|with|the))*\\s+(?:${body}|${star})\\b`, 'gi');
  const domain = new RegExp(`\\b(?:house\\s+${c.bodyHouse}|H${c.bodyHouse}|(?:${COVERAGE_ORDINALS[c.bodyHouse]}|${c.bodyHouse}(?:st|nd|rd|th))\\s+house)\\b`, 'i');
  return text.split(/\n\s*\n/).filter(paragraph => {
    const links = Array.from(paragraph.matchAll(relation));
    const exactPair = links.some(m => new RegExp(`\\b${body}\\b`, 'i').test(m[0]) && new RegExp(`\\b${star}\\b`, 'i').test(m[0]));
    return exactPair && (domain.test(paragraph) || Boolean(COVERAGE_DOMAIN_CUES[c.bodyHouse]?.test(paragraph))) && /\b(?:you|your)\b/i.test(paragraph) && paragraph.trim().split(/\s+/).length >= 18;
  });
}

export function auditFixedStarNarrativeCoverage(
  sections: Array<{ id: string; title: string; text: string; findingIds?: string[] }>,
  plan: FixedStarSynthesisPlan
): FixedStarNarrativeCoverageAudit {
  const { enrichedContacts, domainGroups, witnessSummary } = plan;

  if (enrichedContacts.length === 0) {
    return {
      totalActiveContacts: 0,
      uniqueActiveStars: 0,
      independentWitnessAxes: 0,
      domainGroupCount: 0,
      interpretedContactCount: 0,
      omittedContactCount: 0,
      explicitlyCitedContactCount: 0,
      interpretedGroupCount: 0,
      omittedGroupCount: 0,
      coveragePercent: 100,
      passed: true,
      groups: [],
      contacts: [],
      omittedSummary: [],
    };
  }

  const contactRecords: FixedStarContactCoverageRecord[] = enrichedContacts.map(c => {
    const matchers = STAR_SYMBOLIC_MOTIFS[c.starName] ?? [];
    const interpretedInSections: FixedStarContactCoverageRecord["interpretedInSections"] = [];
    let citedExplicitlyAnywhere = false;

    for (const sec of sections) {
      const linkedParagraphs = contactParagraphs(sec.text, c);
      const matchedMotifs = matchers
        .filter(m => linkedParagraphs.some(paragraph => m.regex.test(paragraph)))
        .map(m => m.label);
      const citedExplicitly = Boolean(sec.findingIds?.includes(c.evidenceId));
      if (citedExplicitly) citedExplicitlyAnywhere = true;

      if (matchedMotifs.length > 0) {
        interpretedInSections.push({
          sectionId: sec.id,
          sectionTitle: sec.title,
          matchedMotifs,
          citedExplicitly,
        });
      }
    }

    return {
      evidenceId: c.evidenceId,
      body: c.body,
      bodyHouse: c.bodyHouse,
      starName: c.starName,
      contactType: c.contactType,
      orbDeg: c.orbDeg,
      isRoyalStar: c.isRoyalStar,
      synthesisGroupId: c.synthesisGroupId ?? `star-group:h${c.bodyHouse}`,
      geometricClusterId: c.geometricClusterId ?? `${c.body}-${c.starName}`,
      geometricClusterLabel: c.geometricClusterLabel ?? `${c.body} → ${c.starName}`,
      couplingType: c.couplingType ?? "independent",
      status: interpretedInSections.length > 0 ? "interpreted" : "omitted",
      citedExplicitly: citedExplicitlyAnywhere,
      interpretedInSections,
    };
  });

  const recordById = new Map(contactRecords.map(r => [r.evidenceId, r]));

  const groupRecords: FixedStarGroupCoverageRecord[] = domainGroups.map(g => {
    const groupContacts = g.witnessClusters
      .flatMap(cl => cl.contacts)
      .map(c => recordById.get(c.evidenceId)!)
      .filter(Boolean);
    const interpreted = groupContacts.filter(r => r.status === "interpreted");
    const omitted = groupContacts.filter(r => r.status === "omitted");
    const sectionIds = Array.from(
      new Set(interpreted.flatMap(r => r.interpretedInSections.map(s => s.sectionId)))
    );

    return {
      groupId: g.groupId,
      house: g.house,
      domainTitle: g.domainTitle,
      recommendedSoulJourneyPillar: g.recommendedSoulJourneyPillar,
      bodies: g.bodies,
      totalContacts: g.totalContacts,
      independentWitnessCount: g.domainIndependentWitnessCount,
      interpretedContactCount: interpreted.length,
      omittedContactCount: omitted.length,
      omittedStars: Array.from(new Set(omitted.map(r => r.starName))),
      interpretedInSectionIds: sectionIds,
    };
  });

  const interpretedContactCount = contactRecords.filter(r => r.status === "interpreted").length;
  const omittedContactCount = contactRecords.length - interpretedContactCount;
  const explicitlyCitedContactCount = contactRecords.filter(r => r.citedExplicitly).length;
  const interpretedGroupCount = groupRecords.filter(g => g.interpretedContactCount > 0).length;
  const omittedGroupCount = groupRecords.length - interpretedGroupCount;
  const coveragePercent = Number(
    ((interpretedContactCount / contactRecords.length) * 100).toFixed(1)
  );

  const omittedSummary: string[] = [];
  for (const g of groupRecords) {
    if (g.omittedStars.length > 0) {
      const missingDetails = enrichedContacts
        .filter(c => c.synthesisGroupId === g.groupId && recordById.get(c.evidenceId)?.status === "omitted")
        .map(c => `${c.starName} (${c.body} ${c.contactType} ${c.orbDeg}° [${c.evidenceId}] — meaning: ${c.gift})`);
      omittedSummary.push(
        `${g.domainTitle} [target: ${g.recommendedSoulJourneyPillar}] omitted ${g.omittedStars.length} star(s): ${missingDetails.join("; ")}`
      );
    }
  }

  // Pass requires 100% of domain groups represented AND 100% of active contacts expressed in prose
  const passed = omittedGroupCount === 0 && omittedContactCount === 0;

  return {
    totalActiveContacts: witnessSummary.totalActiveContacts,
    uniqueActiveStars: witnessSummary.uniqueActiveStars,
    independentWitnessAxes: witnessSummary.domainLevelIndependentAxes,
    domainGroupCount: witnessSummary.domainGroupCount,
    interpretedContactCount,
    omittedContactCount,
    explicitlyCitedContactCount,
    interpretedGroupCount,
    omittedGroupCount,
    coveragePercent,
    passed,
    groups: groupRecords,
    contacts: contactRecords,
    omittedSummary,
  };
}
