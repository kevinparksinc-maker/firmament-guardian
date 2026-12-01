import { FIXED_STARS, normalizeLongitude, overlay, ZODIAC_SIGNS } from "../shared/hybrid";
import type { Lookahead, UpcomingAspectName } from "./horaryLookahead";

type PlacementLike = { name: string; longitude: number; house: number; retrograde?: boolean; speed?: number; sign?: string };
type HouseLike = { house: number; longitude: number; sign: string; ruler: string };

export type TraditionalLot = {
  name: "Fortune" | "Spirit" | "Eros" | "Necessity";
  longitude: number;
  display: string;
  sign: string;
  house: number;
  formula: string;
  meaning: string;
};
export type DignityScore = { planet: string; sign: string; house: number; essential: string[]; essentialScore: number; accidental: string[]; accidentalScore: number; debilities: string[] };
export type Reception = { from: string; to: string; by: "domicile" | "exaltation" | "triplicity" | "term" | "face"; mutual: boolean; description: string };
export type FixedStarTestimony = {
  star: string;
  planet: string;
  aspect: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  orb: number;
  maxOrb: number;
  isRoyalStar: boolean;
  starLongitude: number;
  nature: string;
  meaning: string;
};
export type Radicality = { status: "radical" | "caution"; considerations: string[]; explanation: string };
export type TraditionalTiming = { from: string; to: string; aspect: string; degreesToPerfection: number; estimatedUnits: string; method: string };
export type MoonStatus = {
  voidOfCourse: boolean;
  sign: string;
  house?: number;
  dignitySummary?: string;
  viaCombusta?: boolean;
  lastSeparation?: { planet: string; aspect: string; orb: number } | null;
  nextApplications: Array<{ planet: string; aspect: string; orb: number; daysToPerfection: number }>;
  explanation: string;
};
export type PerfectionTestimony = {
  type: "direct" | "translation" | "collection" | "prohibition" | "frustration" | "refranation";
  planets: string[];
  aspect?: string;
  strength: "supportive" | "difficult" | "mixed";
  description: string;
};
export type TraditionalJudgment = { verdict: "LEANING YES" | "LEANING NO" | "MIXED / CONDITIONAL" | "INSUFFICIENT TESTIMONY"; score: number; testimonies: string[]; explanation: string };
export type TraditionalHoraryEvidence = { lots: TraditionalLot[]; dignities: DignityScore[]; receptions: Reception[]; fixedStars: FixedStarTestimony[]; radicality: Radicality; timing: TraditionalTiming[]; overlays: Array<{ body: string; display: string; nakshatra: string; pada: number; manzil: string; decan: string }>; moonStatus: MoonStatus; perfection: PerfectionTestimony[]; judgment: TraditionalJudgment };

const DOMICILE: Record<string, string> = { Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter" };
const EXALTATION: Record<string, string> = { Aries: "Sun", Taurus: "Moon", Cancer: "Jupiter", Virgo: "Mercury", Libra: "Saturn", Capricorn: "Mars", Pisces: "Venus" };
const DETRIMENT: Record<string, string> = { Aries: "Venus", Taurus: "Mars", Gemini: "Jupiter", Cancer: "Saturn", Leo: "Saturn", Virgo: "Jupiter", Libra: "Mars", Scorpio: "Venus", Sagittarius: "Mercury", Capricorn: "Moon", Aquarius: "Sun", Pisces: "Mercury" };
const FALL: Record<string, string> = { Aries: "Saturn", Scorpio: "Moon", Capricorn: "Jupiter", Pisces: "Mercury", Libra: "Sun" };
const TRIPLICITIES: Record<string, { day: string; night: string; participating: string }> = {
  Fire: { day: "Sun", night: "Jupiter", participating: "Saturn" }, Earth: { day: "Venus", night: "Moon", participating: "Mars" }, Air: { day: "Saturn", night: "Mercury", participating: "Jupiter" }, Water: { day: "Venus", night: "Mars", participating: "Moon" },
};
const ELEMENT: Record<string, keyof typeof TRIPLICITIES> = { Aries: "Fire", Leo: "Fire", Sagittarius: "Fire", Taurus: "Earth", Virgo: "Earth", Capricorn: "Earth", Gemini: "Air", Libra: "Air", Aquarius: "Air", Cancer: "Water", Scorpio: "Water", Pisces: "Water" };
const EGYPTIAN_TERMS: Record<string, Array<[number, string]>> = {
  Aries: [[6, "Jupiter"], [12, "Venus"], [20, "Mercury"], [25, "Mars"], [30, "Saturn"]], Taurus: [[8, "Venus"], [14, "Mercury"], [22, "Jupiter"], [27, "Saturn"], [30, "Mars"]], Gemini: [[6, "Mercury"], [12, "Jupiter"], [17, "Venus"], [24, "Mars"], [30, "Saturn"]], Cancer: [[7, "Mars"], [13, "Venus"], [19, "Mercury"], [26, "Jupiter"], [30, "Saturn"]], Leo: [[6, "Jupiter"], [11, "Venus"], [18, "Saturn"], [24, "Mercury"], [30, "Mars"]], Virgo: [[7, "Mercury"], [17, "Venus"], [21, "Jupiter"], [28, "Mars"], [30, "Saturn"]], Libra: [[6, "Saturn"], [14, "Mercury"], [21, "Jupiter"], [28, "Venus"], [30, "Mars"]], Scorpio: [[7, "Mars"], [11, "Venus"], [19, "Mercury"], [24, "Jupiter"], [30, "Saturn"]], Sagittarius: [[12, "Jupiter"], [17, "Venus"], [21, "Mercury"], [26, "Saturn"], [30, "Mars"]], Capricorn: [[7, "Mercury"], [14, "Jupiter"], [22, "Venus"], [26, "Saturn"], [30, "Mars"]], Aquarius: [[7, "Mercury"], [13, "Venus"], [20, "Jupiter"], [25, "Mars"], [30, "Saturn"]], Pisces: [[12, "Venus"], [16, "Jupiter"], [19, "Mercury"], [28, "Mars"], [30, "Saturn"]],
};
const FACES = ["Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];

const STAR_NATURE: Record<string, string> = {
  Hamal: "Mars / Saturn",
  Algol: "Saturn / Jupiter",
  Aldebaran: "Mars / Venus",
  Rigel: "Jupiter / Mars",
  Polaris: "Saturn / Venus",
  Sirius: "Jupiter / Mars",
  Regulus: "Mars / Jupiter",
  Spica: "Venus / Jupiter",
  Antares: "Mars / Jupiter",
  Fomalhaut: "Venus / Mercury",
  Pleiades: "Moon / Mars",
  Betelgeuse: "Mars / Mercury",
  Bellatrix: "Mars / Mercury",
  Alnitak: "Jupiter / Saturn",
  Alnilam: "Jupiter / Saturn",
  Mintaka: "Jupiter / Saturn",
  Castor: "Mercury",
  Pollux: "Mars",
  Procyon: "Mercury / Mars",
  Capella: "Mars / Mercury",
  Arcturus: "Mars / Jupiter",
  Vega: "Venus / Mercury",
  Deneb: "Venus / Mercury",
  Altair: "Mars / Jupiter",
  Canopus: "Saturn / Jupiter",
  Alhena: "Mercury / Venus",
  Denebola: "Saturn / Venus",
  Zubenelgenubi: "Saturn / Mars",
  Nunki: "Jupiter / Mercury",
  Markab: "Mars / Mercury",
};

const STAR_MEANING: Record<string, string> = {
  Hamal: "independent nerve, first moves, and friction with slow authority",
  Algol: "high pressure, sharp crisis awareness, and a strict need to keep a cool head",
  Aldebaran: "prominence and fast momentum with a strict requirement for integrity",
  Rigel: "hands-on technical mastery, teaching, and earned advancement",
  Polaris: "steady bearings, orientation, and endurance amid uncertainty",
  Sirius: "outsized impact, loyalty, and small moves carrying major weight",
  Regulus: "visibility, earned authority, and the need to refuse petty revenge",
  Spica: "protection, refined craft, and timely openings from real preparation",
  Antares: "high-stakes focus, intense conviction, and avoiding unnecessary conflict",
  Fomalhaut: "long-range vision and inspiration that succeeds when paired with follow-through",
  Pleiades: "sharp intuitive sensitivity and guarding against absorbing outside stress",
  Betelgeuse: "decisive execution and confident momentum once facts are verified",
  Bellatrix: "strategic courage, frank debate, and holding ground under pressure",
  Alnitak: "methodical precision, organization, and durable reliability",
  Alnilam: "quiet craftsmanship earning public recognition when followed through",
  Mintaka: "clean structure, fair standards, and balanced execution",
  Castor: "agile intellect, clear writing or speech, and quick problem-solving",
  Pollux: "tested resilience, candid toughness, and turning past friction into composure",
  Procyon: "fast timing, quick feedback, and checking whether early gains can last",
  Capella: "curiosity, resourcefulness, and inventive workarounds under constraints",
  Arcturus: "pioneering timing, fair judgment, and principled leadership",
  Vega: "refined persuasion, calm charm, and holding firm personal boundaries",
  Deneb: "broad perspective, adaptability, and clear explanation in shifting conditions",
  Altair: "bold action, calculated risk, and decisive launch when an opening appears",
  Canopus: "long-range navigation, strategic planning, and steady logistics",
  Alhena: "diplomatic grace, careful craft, and easing tense exchanges without blurring truth",
  Denebola: "clear critique, sharper standards, and spotting what needs simplification",
  Zubenelgenubi: "accountability, balanced terms, and refusing lopsided bargains",
  Nunki: "direct honesty, lived conviction, and grounded authority",
  Markab: "steady follow-through, practical grit, and finishing essential duties",
};

const CAZIMI_ORB_DEG = 17 / 60; // 17 arcminutes
const ROYAL_STARS = new Set(["Aldebaran", "Regulus", "Antares", "Fomalhaut"]);
const FIXED_STAR_MAJOR_ASPECTS: Array<[number, FixedStarTestimony["aspect"]]> = [
  [0, "conjunction"],
  [60, "sextile"],
  [90, "square"],
  [120, "trine"],
  [180, "opposition"],
];

function lon(v: number) { return normalizeLongitude(v); }
function sign(v: number) { return ZODIAC_SIGNS[Math.floor(lon(v) / 30)]; }
function display(v: number) { const d = lon(v); const deg = d % 30; const whole = Math.floor(deg); return `${sign(v)} ${String(whole).padStart(2, "0")}°${String(Math.round((deg - whole) * 60) % 60).padStart(2, "0")}′`; }
function distance(a: number, b: number) { const d = Math.abs(lon(a - b)); return Math.min(d, 360 - d); }
function houseFor(v: number, houses: HouseLike[]) { for (const h of houses) { const next = houses.find(candidate => candidate.house === (h.house % 12) + 1); if (next && lon(v - h.longitude) < lon(next.longitude - h.longitude)) return h.house; } return 12; }
function rulerAt(longitude: number, day: boolean) {
  const s = sign(longitude); const deg = lon(longitude) % 30; const element = ELEMENT[s]; const term = EGYPTIAN_TERMS[s].find(([end]) => deg < end)?.[1];
  return { domicile: DOMICILE[s], exaltation: EXALTATION[s], triplicity: TRIPLICITIES[element][day ? "day" : "night"], term, face: FACES[Math.min(35, Math.floor(lon(longitude) / 10))] };
}
function addMod(a: number, b: number, c: number) { return lon(a + b - c); }

function exactFutureAspectTime(a: PlacementLike, b: PlacementLike, lookahead?: Lookahead, referenceUtc?: string) {
  if (!lookahead || !referenceUtc) return null;
  const start = Date.parse(referenceUtc);
  if (!Number.isFinite(start)) return null;
  const aspectTargets: Record<UpcomingAspectName, number> = {
    conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180,
  };
  const match = lookahead.upcomingAspects
    .filter(event =>
      ((event.first === a.name && event.second === b.name) || (event.first === b.name && event.second === a.name)) &&
      Date.parse(event.exactAtUtc) > start
    )
    .map(event => ({
      days: (Date.parse(event.exactAtUtc) - start) / 86_400_000,
      aspect: event.aspect,
      target: aspectTargets[event.aspect],
      orb: Math.abs(distance(a.longitude, b.longitude) - aspectTargets[event.aspect]),
    }))
    .sort((left, right) => left.days - right.days)[0];
  return match ?? null;
}

function nextStationDays(planetName: string, lookahead?: Lookahead, referenceUtc?: string) {
  if (!lookahead || !referenceUtc) return null;
  const start = Date.parse(referenceUtc);
  if (!Number.isFinite(start)) return null;
  const station = lookahead.stations
    .filter(row => row.planet === planetName && Date.parse(row.atUtc) > start)
    .map(row => ({ ...row, days: (Date.parse(row.atUtc) - start) / 86_400_000 }))
    .sort((left, right) => left.days - right.days)[0];
  return station ?? null;
}

function isApplying(a: PlacementLike, b: PlacementLike) {
  const relative = lon(b.longitude - a.longitude);
  const targets = [0, 60, 90, 120, 180, 240, 270, 300];
  const nearest = targets.map(target => {
    const delta = ((relative - target + 540) % 360) - 180;
    return { delta, orb: Math.abs(delta) };
  }).sort((x, y) => x.orb - y.orb)[0];
  const relativeSpeed = (b.speed ?? 0) - (a.speed ?? 0);
  return Math.abs(relativeSpeed) > 0.00001 && nearest.delta * relativeSpeed < 0;
}

function isSeparating(a: PlacementLike, b: PlacementLike) {
  const relative = lon(b.longitude - a.longitude);
  const targets = [0, 60, 90, 120, 180, 240, 270, 300];
  const nearest = targets.map(target => {
    const delta = ((relative - target + 540) % 360) - 180;
    return { delta, orb: Math.abs(delta) };
  }).sort((x, y) => x.orb - y.orb)[0];
  const relativeSpeed = (b.speed ?? 0) - (a.speed ?? 0);
  return Math.abs(relativeSpeed) > 0.00001 && nearest.delta * relativeSpeed > 0;
}

function aspectDistance(a: number, b: number) {
  const d = lon(b - a);
  return Math.min(d, 360 - d);
}

function signBoundaryDays(p: PlacementLike) {
  const speed = p.speed ?? 0;
  if (speed <= 0) return Infinity;
  return (30 - (lon(p.longitude) % 30)) / speed;
}

function traditionalAspectName(a: number, b: number) {
  const sep = aspectDistance(a, b);
  const list: Array<[number, string]> = [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]];
  return list.map(([angle, name]) => ({ name, orb: Math.abs(sep - angle) })).sort((x, y) => x.orb - y.orb)[0];
}

export function calculateTraditionalHorary(input: { ascendant: PlacementLike; houses: HouseLike[]; placements: PlacementLike[]; topicRuler: string; subjectRuler: string; querentRuler: string; questionRuler: string; lookahead?: Lookahead; referenceUtc?: string }): TraditionalHoraryEvidence {
  const sun = input.placements.find(p => p.name === "Sun")!;
  const moon = input.placements.find(p => p.name === "Moon")!;
  const day = sun.house >= 7 && sun.house <= 12;
  const lotDefs: Array<[TraditionalLot["name"], number, number, string, string]> = [
    ["Fortune", input.ascendant.longitude, day ? moon.longitude : sun.longitude, day ? sun.name : moon.name, "material circumstances, body, and what comes through the world's conditions"],
    ["Spirit", input.ascendant.longitude, day ? sun.longitude : moon.longitude, day ? moon.name : sun.name, "intention, agency, and what comes through directed choice"],
  ];
  const fortune = day ? addMod(input.ascendant.longitude, moon.longitude, sun.longitude) : addMod(input.ascendant.longitude, sun.longitude, moon.longitude);
  const spirit = day ? addMod(input.ascendant.longitude, sun.longitude, moon.longitude) : addMod(input.ascendant.longitude, moon.longitude, sun.longitude);
  const eros = addMod(input.ascendant.longitude, input.placements.find(p => p.name === "Venus")!.longitude, fortune);
  const necessity = addMod(input.ascendant.longitude, fortune, spirit);
  const lots: TraditionalLot[] = [
    { name: "Fortune", longitude: fortune, display: display(fortune), sign: sign(fortune), house: houseFor(fortune, input.houses), formula: day ? "Ascendant + Moon − Sun (day sect)" : "Ascendant + Sun − Moon (night sect)", meaning: lotDefs[0][4] },
    { name: "Spirit", longitude: spirit, display: display(spirit), sign: sign(spirit), house: houseFor(spirit, input.houses), formula: day ? "Ascendant + Sun − Moon (day sect)" : "Ascendant + Moon − Sun (night sect)", meaning: lotDefs[1][4] },
    { name: "Eros", longitude: eros, display: display(eros), sign: sign(eros), house: houseFor(eros, input.houses), formula: "Ascendant + Venus − Fortune", meaning: "desire, attraction, pleasure, and the pull toward union" },
    { name: "Necessity", longitude: necessity, display: display(necessity), sign: sign(necessity), house: houseFor(necessity, input.houses), formula: "Ascendant + Fortune − Spirit", meaning: "constraint, obligation, and what circumstances require" },
  ];

  const dignities: DignityScore[] = input.placements
    .filter(p => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.name))
    .map(p => {
      const s = p.sign ?? sign(p.longitude);
      const r = rulerAt(p.longitude, day);
      const essential: string[] = [];
      const debilities: string[] = [];
      let essentialScore = 0;
      if (r.domicile === p.name) { essential.push("domicile"); essentialScore += 5; }
      if (r.exaltation === p.name) { essential.push("exaltation"); essentialScore += 4; }
      if (r.triplicity === p.name) { essential.push("triplicity ruler"); essentialScore += 3; }
      if (r.term === p.name) { essential.push("Egyptian term"); essentialScore += 2; }
      if (r.face === p.name) { essential.push("face"); essentialScore += 1; }
      if (essential.length === 0) debilities.push("peregrine");
      if (DETRIMENT[s] === p.name) debilities.push("detriment");
      if (FALL[s] === p.name) debilities.push("fall");
      if (p.retrograde) debilities.push("retrograde");
      if ([3, 6, 9, 12].includes(p.house)) debilities.push("cadent house");
      const accidental: string[] = [];
      let accidentalScore = 0;
      if ([1, 4, 7, 10].includes(p.house)) { accidental.push("angular"); accidentalScore += 5; }
      else if ([2, 5, 8, 11].includes(p.house)) { accidental.push("succedent"); accidentalScore += 2; }
      else { accidental.push("cadent"); accidentalScore -= 2; }
      const sunDistance = distance(p.longitude, sun.longitude);
      if (p.name !== "Sun") {
        if (sunDistance <= CAZIMI_ORB_DEG) {
          accidental.push("cazimi (in the heart of the Sun)");
          accidentalScore += 5;
        } else if (sunDistance < 8.5) {
          debilities.push("combust");
          accidentalScore -= 5;
        } else if (sunDistance < 17) {
          debilities.push("under the beams");
          accidentalScore -= 2;
        }
      }
      return { planet: p.name, sign: s, house: p.house, essential, essentialScore, accidental, accidentalScore, debilities };
    });

  const receptions: Reception[] = [];
  const planets = dignities.map(d => input.placements.find(p => p.name === d.planet)!).filter(Boolean);
  for (const guest of planets) {
    for (const host of planets) {
      if (guest.name !== host.name) {
        const r = rulerAt(guest.longitude, day);
        const by = r.domicile === host.name ? "domicile" : r.exaltation === host.name ? "exaltation" : r.triplicity === host.name ? "triplicity" : r.term === host.name ? "term" : r.face === host.name ? "face" : null;
        if (by) {
          const reverse = rulerAt(host.longitude, day);
          const mutual = reverse.domicile === guest.name || reverse.exaltation === guest.name || reverse.triplicity === guest.name || reverse.term === guest.name || reverse.face === guest.name;
          receptions.push({ from: host.name, to: guest.name, by, mutual, description: `${host.name} receives ${guest.name} by ${by}${mutual ? "; the reception is mutual" : ""}.` });
        }
      }
    }
  }

  const fixedStars: FixedStarTestimony[] = [];
  for (const p of [...planets, input.ascendant]) {
    for (const [star, starLon] of FIXED_STARS) {
      const isRoyalStar = ROYAL_STARS.has(star);
      const maxOrb = isRoyalStar ? 5 : 2;
      const sep = distance(p.longitude, starLon);
      const best = FIXED_STAR_MAJOR_ASPECTS.map(([angle, aspect]) => ({
        aspect,
        orb: Math.abs(sep - angle),
      })).sort((a, b) => a.orb - b.orb)[0];
      if (best && best.orb <= maxOrb) {
        fixedStars.push({
          star,
          planet: p.name,
          aspect: best.aspect,
          orb: Number(best.orb.toFixed(2)),
          maxOrb,
          isRoyalStar,
          starLongitude: lon(starLon),
          nature: STAR_NATURE[star] ?? "Unsupported catalog entry (coordinates recorded without fabricated nature)",
          meaning: STAR_MEANING[star] ?? "Unsupported catalog entry (contact recorded by orb only; do not fabricate symbolism)",
        });
      }
    }
  }
  fixedStars.sort(
    (a, b) =>
      a.orb - b.orb ||
      (a.aspect === "conjunction" ? 0 : 1) - (b.aspect === "conjunction" ? 0 : 1) ||
      (b.isRoyalStar ? 1 : 0) - (a.isRoyalStar ? 1 : 0)
  );

  const considerations: string[] = [];
  const ascDeg = lon(input.ascendant.longitude) % 30;
  if (ascDeg < 3) considerations.push("Ascendant is in early degrees (first 3°): this situation is newly forming and essential factors have not yet surfaced.");
  if (ascDeg > 27) considerations.push("Ascendant is in late degrees (last 3°): this chapter is wrapping up and events are already largely set in motion.");
  const saturn = input.placements.find(p => p.name === "Saturn");
  if (saturn?.house === 1) considerations.push("Saturn is in the 1st house: heavy caution, delay, or extra burden rests directly on your side of the matter.");
  if (moon.house === 7) considerations.push("Moon is in the 7th house: your emotional focus is heavily concentrated on the other person, creating a risk of over-interpreting their reactions.");
  if (saturn?.house === 7) considerations.push("Saturn is in the 7th house: the other party is cautious, guarded, or navigating their own heavy responsibilities.");
  const moonLon = lon(moon.longitude);
  const viaCombusta = moonLon >= 195 && moonLon <= 225;
  if (viaCombusta) considerations.push("Moon is in the Via Combusta (15° Libra to 15° Scorpio): emotional volatility or rapidly shifting circumstances call for steady judgment rather than impulsive reaction.");
  if (moon.speed === 0) considerations.push("Moon speed is temporarily steady; events are holding their current pattern.");
  const keySignificators = new Set([input.querentRuler, input.questionRuler, input.topicRuler]);
  for (const d of dignities) {
    if (keySignificators.has(d.planet) && d.debilities.includes("combust")) {
      considerations.push(`${d.planet} (a primary significator) is combust within 8.5° of the Sun: visibility is obscured, leverage is weakened, or key facts remain hidden.`);
    }
  }
  const radicality: Radicality = {
    status: considerations.length ? "caution" : "radical",
    considerations,
    explanation: considerations.length
      ? "These are practical cautions to keep in mind. They highlight human nuances rather than shutting down the reading."
      : "No configured traditional caution was triggered. The situation is clear for direct examination.",
  };

  // Timing aid: applying contacts among key significators and Moon (never separating aspects already past perfection).
  const timing: TraditionalTiming[] = [];
  const key = new Set([input.querentRuler, input.subjectRuler, input.topicRuler, "Moon"]);
  const aspectTargets: Array<[number, string]> = [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]];
  for (const a of planets) {
    for (const b of planets) {
      if (a.name < b.name && key.has(a.name) && key.has(b.name)) {
        const sep = distance(a.longitude, b.longitude);
        const best = aspectTargets.map(([target, aspect]) => ({ target, aspect, orb: Math.abs(sep - target) })).sort((x, y) => x.orb - y.orb)[0];
        const relativeSpeed = Math.abs((a.speed ?? 0) - (b.speed ?? 0));
        const applyingNow = isApplying(a, b);
        const futureExact = exactFutureAspectTime(a, b, input.lookahead, input.referenceUtc);
        if (best.orb <= 5 && applyingNow && relativeSpeed > 0 && (a.speed ?? 0) * (b.speed ?? 0) !== 0) {
          const degrees = Number(best.orb.toFixed(2));
          const signMode = ["Aries", "Cancer", "Libra", "Capricorn"].includes(sign(a.longitude)) ? "cardinal" : ["Taurus", "Leo", "Scorpio", "Aquarius"].includes(sign(a.longitude)) ? "fixed" : "mutable";
          const angularity = [1, 4, 7, 10].includes(a.house) ? "angular" : [2, 5, 8, 11].includes(a.house) ? "succedent" : "cadent";
          const pace = signMode === "cardinal" && angularity === "angular"
            ? "short"
            : signMode === "fixed" || angularity === "cadent"
              ? "long"
              : "variable";
          timing.push({
            from: a.name,
            to: b.name,
            aspect: best.aspect,
            degreesToPerfection: degrees,
            estimatedUnits: `${degrees} ${pace} time units${futureExact ? ` (exact ephemeris contact in ~${futureExact.days.toFixed(2)} days)` : ""} (traditional estimate; not a guaranteed event date)`,
            method: `Applying perfection estimate using current orb, relative speed, sign modality (${signMode}), and house angularity (${angularity}).`,
          });
        }
      }
    }
  }

  const overlays = [...planets, input.ascendant].map(p => { const o = overlay(p.longitude); return { body: p.name, display: display(p.longitude), ...o }; });

  // Moon condition & full aspect sequence (last separating aspect + ordered applying aspects before sign change).
  const moonStatus: MoonStatus = (() => {
    const moonDignity = dignities.find(d => d.planet === "Moon");
    const dignitySummary = moonDignity
      ? `Essential: ${moonDignity.essential.length ? moonDignity.essential.join(", ") : "peregrine"} (${moonDignity.essentialScore}); accidental: ${moonDignity.accidental.join(", ")} (${moonDignity.accidentalScore}); debilities: ${moonDignity.debilities.length ? moonDignity.debilities.join(", ") : "none"}`
      : undefined;
    const separatingCandidates = planets
      .filter(p => p.name !== "Moon")
      .map(p => {
        const aspect = traditionalAspectName(moon.longitude, p.longitude);
        return aspect.orb <= 8 && isSeparating(moon, p)
          ? { planet: p.name, aspect: aspect.name, orb: Number(aspect.orb.toFixed(2)) }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.orb - b.orb);
    const lastSeparation = separatingCandidates[0] ?? null;

    const boundaryDays = signBoundaryDays(moon);
    const nextApplications = input.placements
      .filter(p => p.name !== "Moon" && ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.name))
      .map(p => {
        const next = exactFutureAspectTime(moon, p, input.lookahead, input.referenceUtc);
        return next && next.days <= boundaryDays
          ? { planet: p.name, aspect: next.aspect, orb: Number(next.orb.toFixed(2)), daysToPerfection: Number(next.days.toFixed(3)) }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.daysToPerfection - b.daysToPerfection);
    const voidOfCourse = nextApplications.length === 0;
    const mitigation = ["Taurus", "Cancer", "Sagittarius", "Pisces"].includes(sign(moon.longitude));
    const sepClause = lastSeparation
      ? ` Recently separated from ${lastSeparation.planet} (${lastSeparation.aspect}, orb ${lastSeparation.orb}°).`
      : "";
    const viaClause = viaCombusta ? " Moon is in the Via Combusta (15° Libra–15° Scorpio)." : "";
    return {
      voidOfCourse,
      sign: sign(moon.longitude),
      house: moon.house,
      dignitySummary,
      viaCombusta,
      lastSeparation,
      nextApplications,
      explanation: voidOfCourse
        ? `Moon is void of course: no exact major aspect to a classical planet is projected before sign change.${mitigation ? " Traditional dignity-based mitigation applies in this sign; treat VOC as softened testimony, not an automatic denial." : " Treat this as testimony for delay, drift, or lack of development—not an automatic verdict."}${sepClause}${viaClause}`
        : `Moon next applies to ${nextApplications[0].planet} by ${nextApplications[0].aspect} in about ${nextApplications[0].daysToPerfection} days before leaving ${sign(moon.longitude)}.${sepClause}${viaClause}`,
    };
  })();

  const perfection: PerfectionTestimony[] = [];
  const q = input.placements.find(p => p.name === input.questionRuler);
  const matter = input.placements.find(p => p.name === input.topicRuler);

  if (q && matter && q.name === matter.name) {
    // Shared significator: check Moon's applying contact to the shared ruler as co-significator.
    if (q.name !== "Moon") {
      const moonToShared = exactFutureAspectTime(moon, q, input.lookahead, input.referenceUtc);
      if (moonToShared) {
        const easy = ["conjunction", "sextile", "trine"].includes(moonToShared.aspect);
        perfection.push({
          type: "direct",
          planets: ["Moon", q.name],
          aspect: moonToShared.aspect,
          strength: easy ? "supportive" : "difficult",
          description: `${q.name} rules both the querent/subject house and the matter house; the Moon acts as co-significator and perfects a ${moonToShared.aspect} with ${q.name} in approximately ${moonToShared.days.toFixed(2)} days.`,
        });
      }
    }
  } else if (q && matter && q.name !== matter.name) {
    const direct = exactFutureAspectTime(q, matter, input.lookahead, input.referenceUtc);
    const faster = Math.abs(q.speed ?? 0) >= Math.abs(matter.speed ?? 0) ? q : matter;
    const slower = faster === q ? matter : q;

    if (direct) {
      const easy = ["conjunction", "sextile", "trine"].includes(direct.aspect);
      perfection.push({
        type: "direct",
        planets: [q.name, matter.name],
        aspect: direct.aspect,
        strength: easy ? "supportive" : "difficult",
        description: `The primary significators have a future ${direct.aspect} perfection in approximately ${direct.days.toFixed(2)} days; ${easy ? "this supports contact or development, subject to condition and reception" : "this indicates contact through strain, conflict, or a costly adjustment"}.`,
      });

      // Refranation: either significator reaches a station before their projected direct aspect perfects.
      for (const sig of [q, matter]) {
        const station = nextStationDays(sig.name, input.lookahead, input.referenceUtc);
        if (station && station.days < direct.days) {
          perfection.push({
            type: "refranation",
            planets: [sig.name, sig === q ? matter.name : q.name],
            aspect: direct.aspect,
            strength: "difficult",
            description: `${sig.name} turns ${station.turns} in approximately ${station.days.toFixed(2)} days before the ${direct.aspect} with ${sig === q ? matter.name : q.name} can perfect — classical refranation indicating hesitation, reversal, or withdrawal before completion.`,
          });
        }
      }

      // Frustration: the slower (receiving) significator perfects an aspect with a third planet before the faster significator reaches it.
      for (const third of planets.filter(p => p.name !== q.name && p.name !== matter.name)) {
        const slowerToThird = exactFutureAspectTime(slower, third, input.lookahead, input.referenceUtc);
        if (slowerToThird && slowerToThird.days < direct.days) {
          perfection.push({
            type: "frustration",
            planets: [faster.name, slower.name, third.name],
            aspect: slowerToThird.aspect,
            strength: "difficult",
            description: `Before ${faster.name} completes its ${direct.aspect} with ${slower.name}, ${slower.name} first perfects a ${slowerToThird.aspect} with ${third.name} (in ~${slowerToThird.days.toFixed(2)} days) — classical frustration indicating the target is preempted or diverted before contact.`,
          });
          break;
        }
      }

      // Prohibition: a third planet intervenes with the faster significator (or either significator) before direct perfection.
      for (const third of planets.filter(p => p.name !== q.name && p.name !== matter.name)) {
        const contactQ = exactFutureAspectTime(third, q, input.lookahead, input.referenceUtc);
        const contactMatter = exactFutureAspectTime(third, matter, input.lookahead, input.referenceUtc);
        const earliest = contactQ && contactMatter
          ? (contactQ.days <= contactMatter.days ? { hit: q.name, contact: contactQ } : { hit: matter.name, contact: contactMatter })
          : contactQ
            ? { hit: q.name, contact: contactQ }
            : contactMatter
              ? { hit: matter.name, contact: contactMatter }
              : null;
        if (earliest && earliest.contact.days < direct.days) {
          perfection.push({
            type: "prohibition",
            planets: [q.name, third.name, matter.name],
            aspect: earliest.contact.aspect,
            strength: "difficult",
            description: `${third.name} perfects a contact with ${earliest.hit} before the principal significators meet, a possible prohibition requiring judgment of the intervening planet and its reception.`,
          });
          break;
        }
      }
    } else {
      // Refranation without lookahead perfection: currently applying within orb, but a significator stations retrograde before completing the aspect.
      const currentContact = traditionalAspectName(q.longitude, matter.longitude);
      if (currentContact.orb <= 5 && isApplying(q, matter)) {
        for (const sig of [q, matter]) {
          const station = nextStationDays(sig.name, input.lookahead, input.referenceUtc);
          if (station && station.turns === "retrograde") {
            perfection.push({
              type: "refranation",
              planets: [sig.name, sig === q ? matter.name : q.name],
              aspect: currentContact.name,
              strength: "difficult",
              description: `${sig.name} is applying toward a ${currentContact.name} with ${sig === q ? matter.name : q.name} (orb ${currentContact.orb.toFixed(2)}°), but stations retrograde in approximately ${station.days.toFixed(2)} days before perfection — classical refranation indicating a pullback before completion.`,
            });
          }
        }
      }
    }

    // Collection of light: both faster significators apply to a slower third planet (works with OR without direct perfection).
    for (const third of planets.filter(p => p.name !== q.name && p.name !== matter.name)) {
      const toQ = exactFutureAspectTime(third, q, input.lookahead, input.referenceUtc);
      const toMatter = exactFutureAspectTime(third, matter, input.lookahead, input.referenceUtc);
      const beforeDirect = !direct || (toQ && toMatter && toQ.days < direct.days && toMatter.days < direct.days);
      if (
        toQ &&
        toMatter &&
        beforeDirect &&
        Math.abs(third.speed ?? 0) < Math.min(Math.abs(q.speed ?? 0), Math.abs(matter.speed ?? 0))
      ) {
        perfection.push({
          type: "collection",
          planets: [q.name, third.name, matter.name],
          strength: "supportive",
          description: `${third.name} may collect the light of both significators${direct ? " before their direct perfection" : " where no direct aspect completes"}; check ${third.name}'s condition and reception before treating this as assistance.`,
        });
      }
    }

    // Translation of light: a faster third planet has just separated from one significator and applies to the other.
    for (const third of planets.filter(p => p.name !== q.name && p.name !== matter.name)) {
      const dQ = traditionalAspectName(third.longitude, q.longitude);
      const dM = traditionalAspectName(third.longitude, matter.longitude);
      const fasterThanBoth =
        Math.abs(third.speed ?? 0) > Math.abs(q.speed ?? 0) &&
        Math.abs(third.speed ?? 0) > Math.abs(matter.speed ?? 0);
      const separatingFromQ = dQ.orb <= 5 && isSeparating(third, q) && fasterThanBoth;
      const applyingToMatter = exactFutureAspectTime(third, matter, input.lookahead, input.referenceUtc);
      if (separatingFromQ && applyingToMatter) {
        perfection.push({
          type: "translation",
          planets: [q.name, third.name, matter.name],
          aspect: applyingToMatter.aspect,
          strength: "supportive",
          description: `${third.name} appears to carry light from ${q.name} (separating ${dQ.name}) toward ${matter.name} (applying ${applyingToMatter.aspect} in ~${applyingToMatter.days.toFixed(2)} days); confirm the actual separating/applying sequence and receptions before relying on this testimony.`,
        });
        break;
      }
      const separatingFromMatter = dM.orb <= 5 && isSeparating(third, matter) && fasterThanBoth;
      const applyingToQ = exactFutureAspectTime(third, q, input.lookahead, input.referenceUtc);
      if (separatingFromMatter && applyingToQ) {
        perfection.push({
          type: "translation",
          planets: [matter.name, third.name, q.name],
          aspect: applyingToQ.aspect,
          strength: "supportive",
          description: `${third.name} appears to carry light from ${matter.name} (separating ${dM.name}) toward ${q.name} (applying ${applyingToQ.aspect} in ~${applyingToQ.days.toFixed(2)} days); confirm the actual separating/applying sequence and receptions before relying on this testimony.`,
        });
        break;
      }
    }
  }

  const keyReceptions = receptions.filter(r => [input.questionRuler, input.topicRuler].includes(r.from) && [input.questionRuler, input.topicRuler].includes(r.to));
  const direct = perfection.find(p => p.type === "direct");
  const translation = perfection.some(p => p.type === "translation");
  const collection = perfection.some(p => p.type === "collection");
  const prohibition = perfection.some(p => p.type === "prohibition");
  const frustration = perfection.some(p => p.type === "frustration");
  const refranation = perfection.some(p => p.type === "refranation");
  const blocked = prohibition || frustration || refranation;
  const receptionSupports = keyReceptions.length > 0;
  const moonMitigated = ["Taurus", "Cancer", "Sagittarius", "Pisces"].includes(moonStatus.sign);

  // Hierarchical synthesis: perfection establishes connection; reception describes willingness/ability;
  // prohibition, frustration, and refranation can interrupt it; VOC modifies momentum.
  // Never force a yes/no when testimony is genuinely inconclusive.
  let verdict: TraditionalJudgment["verdict"];
  if (blocked && !translation && !collection) verdict = "LEANING NO";
  else if (translation || collection) verdict = blocked ? "MIXED / CONDITIONAL" : "LEANING YES";
  else if (direct) {
    if (direct.strength === "supportive" && receptionSupports) verdict = "LEANING YES";
    else if (direct.strength === "supportive") verdict = "MIXED / CONDITIONAL";
    else verdict = receptionSupports ? "MIXED / CONDITIONAL" : "LEANING NO";
  } else if (moonStatus.voidOfCourse && !moonMitigated) verdict = "LEANING NO";
  else verdict = "INSUFFICIENT TESTIMONY";

  if (moonStatus.voidOfCourse && moonMitigated && !direct && !translation && !collection) verdict = "INSUFFICIENT TESTIMONY";

  const score =
    (direct ? (direct.strength === "supportive" ? 2 : -1) : 0) +
    (translation || collection ? 1 : 0) +
    (receptionSupports ? 1 : 0) -
    (prohibition ? 2 : 0) -
    (frustration ? 2 : 0) -
    (refranation ? 2 : 0) -
    (moonStatus.voidOfCourse ? (moonMitigated ? 0.5 : 1.5) : 0);

  const testimonyText = perfection.map(p => p.description).concat(keyReceptions.map(r => r.description), moonStatus.explanation);
  const judgment: TraditionalJudgment = {
    verdict,
    score,
    testimonies: testimonyText,
    explanation: `Provisional synthesis: ${verdict}. Direct or mediated perfection is judged first; reception modifies how readily the matter can proceed; prohibition, frustration, or refranation can block or reverse it; and the Moon's course modifies momentum. A void Moon is testimony, not an automatic veto. This is a configured traditional-rule reference aid; weigh the complete chart and question independently and do not force a yes/no when evidence is inconclusive.`,
  };

  return { lots, dignities, receptions, fixedStars, radicality, timing, overlays, moonStatus, perfection, judgment };
}
