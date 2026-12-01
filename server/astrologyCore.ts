import { FIXED_STARS, normalizeLongitude } from "../shared/hybrid";

export type Worldview = "god" | "agent" | "agent-vs-god";
export type ReadingScope = "natal" | "transit" | "combined";

const ROYAL_STAR_NAMES = new Set(["Aldebaran", "Regulus", "Antares", "Fomalhaut"]);
export const ROYAL_STARS = FIXED_STARS
  .filter(([name]) => ROYAL_STAR_NAMES.has(name))
  .map(([name, longitude]) => ({ name, longitude }));

export type RoyalStarContact = {
  name: string;
  longitude: number;
  distance: number;
  contact: boolean;
  weight: number;
};

export type FrameRelationshipType = "convergence" | "translation" | "tension" | "concealment";

export type FrameRelationship = {
  type: FrameRelationshipType;
  godThemes: string[];
  agentThemes: string[];
  translation: string;
  tension: string | null;
  synthesis: string;
  supported?: boolean;
};

export type DualPlacement = {
  godHouse: number;
  royalStarContacts: RoyalStarContact[];
  agentHouse?: number;
  frameRelationship?: FrameRelationship;
};

export type BodySemanticCategory =
  | "planet"
  | "angle"
  | "node"
  | "minor-body"
  | "lot"
  | "fixed-star";

export type PlanetNature = {
  quality: string;
  mechanism: string;
  localExpression: string;
  category?: BodySemanticCategory;
};

type HouseField = { label: string; themes: string[] };
type AgentChannel = { label: string; manifestations: string };

export const PLANET_NATURES: Record<string, PlanetNature> = {
  Sun: {
    quality: "visibility, vitality, coherence, and creative authority",
    mechanism: "clarifies and centers",
    localExpression: "visible authorship, leadership, confidence, and the need to make the matter unmistakably one's own",
    category: "planet",
  },
  Moon: {
    quality: "feeling, memory, fluctuation, and need",
    mechanism: "sensitizes and changes",
    localExpression: "mood-led reactions, memory loops, changing priorities, and a strong need for safety or response",
    category: "planet",
  },
  Mercury: {
    quality: "language, analysis, trade, and mediation",
    mechanism: "names, connects, and differentiates",
    localExpression: "questions, edits, negotiations, messages, and quick shifts in what is understood",
    category: "planet",
  },
  Venus: {
    quality: "attraction, pleasure, value, and agreement",
    mechanism: "draws together and evaluates",
    localExpression: "appeal, diplomacy, aesthetic choices, invitations, and decisions about what or whom to value",
    category: "planet",
  },
  Mars: {
    quality: "drive, heat, conflict, and decisive action",
    mechanism: "cuts, accelerates, and contests",
    localExpression: "assertive moves, urgency, competition, friction, and direct action that forces a response",
    category: "planet",
  },
  Jupiter: {
    quality: "growth, meaning, generosity, and faith",
    mechanism: "enlarges and interprets",
    localExpression: "teaching, opportunity, confidence, broad claims, and a willingness to take a larger view or risk",
    category: "planet",
  },
  Saturn: {
    quality: "restriction, structure, delay, and accountability",
    mechanism: "narrows, tests, and makes durable",
    localExpression: "deadlines, formal obligations, delayed results, limits, and work that only improves through repetition",
    category: "planet",
  },
  Uranus: {
    quality: "disruption, freedom, invention, and sudden change",
    mechanism: "interrupts and reroutes",
    localExpression: "surprises, breaks in routine, unconventional choices, sudden messages, and refusal of an inherited plan",
    category: "planet",
  },
  Neptune: {
    quality: "dissolution, idealization, vision, ambiguity, and porousness",
    mechanism: "dissolves boundaries and imagines",
    localExpression: "inspired but vague perception, porous attention, imagination, projection, rumor, or unclear information",
    category: "planet",
  },
  Pluto: {
    quality: "compulsion, power, removal, and deep transformation",
    mechanism: "concentrates, exposes, and transforms",
    localExpression: "high-stakes focus, strategic disclosure, control struggles, irreversible choices, and pressure to confront what is hidden",
    category: "planet",
  },
};

export const ANGLE_NATURES: Record<string, PlanetNature> = {
  Ascendant: {
    quality: "local horizon orientation, embodiment, and immediate initiative",
    mechanism: "anchors the point of entry into",
    localExpression: "first impressions, physical posture, direct agency, and how circumstances first meet the observer",
    category: "angle",
  },
  Descendant: {
    quality: "relational threshold, open encounter, and counterpart mirroring",
    mechanism: "turns outward toward another party within",
    localExpression: "partnerships, negotiations, agreements, public counterparts, and responses arriving from other people",
    category: "angle",
  },
  Midheaven: {
    quality: "public culmination, standing, and visible direction",
    mechanism: "elevates into open view within",
    localExpression: "vocation, reputation, authority, measurable outcomes, and public accountability",
    category: "angle",
  },
  "Imum Coeli": {
    quality: "private root, lineage, and foundational shelter",
    mechanism: "grounds at the deepest base of",
    localExpression: "home, family heritage, private security, and the quiet foundation beneath public life",
    category: "angle",
  },
};

export const NODE_NATURES: Record<string, PlanetNature> = {
  "North Node": {
    quality: "forward appetite, unfamiliar growth, and intensifying pull",
    mechanism: "draws hunger and experimentation toward",
    localExpression: "untested territory, rising ambition, learning curves, and pursuits that expand beyond habit",
    category: "node",
  },
  "South Node": {
    quality: "ingrained habit, inherited mastery, and progressive release",
    mechanism: "distills past patterns and trims excess within",
    localExpression: "familiar reflexes, well-worn skills, diminishing returns, and what must be simplified or let go",
    category: "node",
  },
};

export const MINOR_BODY_NATURES: Record<string, PlanetNature> = {
  Chiron: {
    quality: "sensitivity, lived repair, and hard-won mentorship",
    mechanism: "exposes a tender fault line and turns it into practical skill within",
    localExpression: "recurring sore spots, candid self-repair, careful boundaries, and helping others navigate familiar pain",
    category: "minor-body",
  },
  Ceres: {
    quality: "nourishment, stewardship, seasonal cycles, and attachment",
    mechanism: "tends, sustains, and tests caretaking inside",
    localExpression: "practical care, sustenance, resource stewardship, separation-and-return cycles, and how support is given or received",
    category: "minor-body",
  },
  Pallas: {
    quality: "pattern recognition, tactical craft, and structured strategy",
    mechanism: "organizes design and problem-solving inside",
    localExpression: "clear plans, creative architecture, negotiation strategy, and seeing how moving parts interlock",
    category: "minor-body",
  },
  Juno: {
    quality: "binding commitment, fairness, and relational terms",
    mechanism: "negotiates loyalty and parity within",
    localExpression: "explicit agreements, expectations of fidelity, shared obligations, and power balance inside commitments",
    category: "minor-body",
  },
  Vesta: {
    quality: "undivided focus, hearth-keeping, and disciplined devotion",
    mechanism: "purifies attention and protects dedicated effort within",
    localExpression: "sacred focus, deep craft, self-containment, and guarding what must stay uncompromised",
    category: "minor-body",
  },
};

export const LOT_NATURES: Record<string, PlanetNature> = {
  "Lot of Fortune": {
    quality: "material circumstance, bodily conditions, and tangible provision",
    mechanism: "focuses external fortune and physical outcome through",
    localExpression: "practical conditions, livelihood, health, timing of support, and what arrives through circumstance",
    category: "lot",
  },
  "Lot of Spirit": {
    quality: "deliberate intention, agency, and chosen vocation",
    mechanism: "concentrates conscious initiative and purpose through",
    localExpression: "self-directed choices, vocational aim, independent action, and what is built by will",
    category: "lot",
  },
  "Lot of Eros": {
    quality: "desire, attraction, bonding, and creative pull",
    mechanism: "focuses longing and relational magnetism through",
    localExpression: "mutual pull, intimacy, social warmth, and the pursuit of what genuinely delights",
    category: "lot",
  },
  "Lot of Necessity": {
    quality: "constraint, duty, unavoidable pressure, and karmic bind",
    mechanism: "highlights non-negotiable obligations and bottlenecks within",
    localExpression: "firm limits, debts, recurring pressures, and commitments that cannot be bypassed",
    category: "lot",
  },
  "Lot of Courage": {
    quality: "boldness, nerve, and willingness to confront resistance",
    mechanism: "channels decisive grit and initiative through",
    localExpression: "taking calculated risks, defending boundaries, and acting directly under pressure",
    category: "lot",
  },
  "Lot of Victory": {
    quality: "earned breakthrough, backing, and favorable culmination",
    mechanism: "collects momentum, allies, and constructive outcomes within",
    localExpression: "winning support, successful completion, well-timed trust, and overcoming prior resistance",
    category: "lot",
  },
  "Lot of Nemesis": {
    quality: "hidden accountability, reckoning, and corrective counterweight",
    mechanism: "exposes blind spots and enforces consequence within",
    localExpression: "delayed repercussions, humbling corrections, concealed liabilities, and lessons in restraint",
    category: "lot",
  },
  "Lot of Marriage": {
    quality: "formal union, shared life structure, and partnership terms",
    mechanism: "focuses relational commitment and alliance within",
    localExpression: "pairing decisions, long-term partnership compatibility, and mutual obligations",
    category: "lot",
  },
  "Lot of Career": {
    quality: "vocational craft, public service, and professional output",
    mechanism: "concentrates occupational direction and skill through",
    localExpression: "work reputation, professional milestones, and how effort translates into standing",
    category: "lot",
  },
  "Lot of Wealth": {
    quality: "capital accumulation, resource management, and material stability",
    mechanism: "directs financial flow and asset building through",
    localExpression: "income channels, savings discipline, and practical stewardship of resources",
    category: "lot",
  },
  "Lot of Siblings": {
    quality: "peer bonds, shared upbringing, and everyday alliances",
    mechanism: "channels lateral ties and communication through",
    localExpression: "siblings, close peers, neighborhood networks, and cooperative exchanges",
    category: "lot",
  },
  "Lot of Children": {
    quality: "offspring, creative legacy, and continuity of care",
    mechanism: "centers generational and creative fruitfulness within",
    localExpression: "parenting, mentorship, creative works, and enduring personal legacy",
    category: "lot",
  },
  "Lot of the Father": {
    quality: "paternal lineage, mentorship, and inherited authority",
    mechanism: "reflects guiding authority and structural precedent within",
    localExpression: "father figures, mentors, leadership models, and inherited responsibility",
    category: "lot",
  },
  "Lot of the Mother": {
    quality: "maternal lineage, nurture, and emotional grounding",
    mechanism: "reflects foundational care and origin patterns within",
    localExpression: "mother figures, domestic roots, emotional shelter, and caregiving traditions",
    category: "lot",
  },
  "Lot of Travel": {
    quality: "movement across borders, distance, and broadened horizons",
    mechanism: "activates relocation, journeys, and distant connections within",
    localExpression: "long trips, relocation decisions, remote partnerships, and perspective shifts",
    category: "lot",
  },
};

export const FIXED_STAR_NATURES: Record<string, PlanetNature> = {
  Hamal: {
    quality: "independent nerve, blunt initiative, and headstrong assertion",
    mechanism: "stamps self-starting drive and testing pressure onto",
    localExpression: "first moves without permission, forceful resolve, and friction with slow authority",
    category: "fixed-star",
  },
  Algol: {
    quality: "high-pressure intensity, fierce protection, and crisis composure",
    mechanism: "raises the stakes and tests self-command within",
    localExpression: "sharp radar for power games, intense standoffs, and the need to keep a cool head under provocation",
    category: "fixed-star",
  },
  Aldebaran: {
    quality: "Royal Star visibility, bold momentum, and a strict test of integrity",
    mechanism: "amplifies prominence and honors straight dealing within",
    localExpression: "visible leadership, decisive breakthroughs, and consequences whenever promises are cut short",
    category: "fixed-star",
  },
  Rigel: {
    quality: "technical mastery, practical teaching, and steady advancement",
    mechanism: "reinforces hands-on competence and earned standing within",
    localExpression: "problem-solving skill, respected craft, and reliable execution under load",
    category: "fixed-star",
  },
  Polaris: {
    quality: "fixed orientation, endurance, and true-north bearings",
    mechanism: "steadies long-term direction and anchors navigation inside",
    localExpression: "clear priorities amid noise, steadfast commitment, and resisting short-term drift",
    category: "fixed-star",
  },
  Sirius: {
    quality: "outsized impact, fierce loyalty, and high-output drive",
    mechanism: "magnifies ordinary effort into high-visibility weight within",
    localExpression: "small actions carrying large consequences, loyal advocacy, and intense ambition",
    category: "fixed-star",
  },
  Regulus: {
    quality: "Royal Star authority, earned respect, and nobility tested by restraint",
    mechanism: "elevates command and leadership visibility inside",
    localExpression: "natural standing among decision-makers that holds steady only when revenge and petty pride are refused",
    category: "fixed-star",
  },
  Spica: {
    quality: "refined craft, timely protection, and fortunate polish",
    mechanism: "smooths execution and rewards diligent preparation within",
    localExpression: "skillful presentation, well-timed openings, and protection earned through competence",
    category: "fixed-star",
  },
  Antares: {
    quality: "Royal Star intensity, tactical courage, and all-or-nothing focus",
    mechanism: "sharpens conviction and high-stakes confrontation inside",
    localExpression: "cutting straight to the core issue, thriving under pressure, and guarding against obsession or needless conflict",
    category: "fixed-star",
  },
  Fomalhaut: {
    quality: "Royal Star vision, creative reach, and idealism tested by reality",
    mechanism: "projects long-range imagination and inspiration onto",
    localExpression: "compelling strategic or artistic vision that succeeds when paired with grounded follow-through",
    category: "fixed-star",
  },
  Pleiades: {
    quality: "acute sensitivity, pattern intuition, and emotional depth",
    mechanism: "heightens subtle perception and protective feeling inside",
    localExpression: "reading unspoken tension quickly, deep empathy, and guarding against absorbing outside stress",
    category: "fixed-star",
  },
  Betelgeuse: {
    quality: "decisive momentum, direct execution, and fearless advancement",
    mechanism: "drives stalled efforts into visible motion inside",
    localExpression: "confident follow-through, clear answers, and acting boldly once facts are verified",
    category: "fixed-star",
  },
  Bellatrix: {
    quality: "strategic courage, sharp debate, and tactical poise",
    mechanism: "arms quick thinking and direct speech within",
    localExpression: "holding ground in tough negotiations, candid argument, and disciplined timing of words",
    category: "fixed-star",
  },
  Alnitak: {
    quality: "structured endurance, methodical precision, and reliability",
    mechanism: "builds disciplined staying power inside",
    localExpression: "organized effort, repeatable standards, and steady results over time",
    category: "fixed-star",
  },
  Alnilam: {
    quality: "quiet craftsmanship, public recognition, and visible poise",
    mechanism: "brings solid behind-the-scenes work into public notice inside",
    localExpression: "earned spotlight, clean presentation, and follow-through after recognition arrives",
    category: "fixed-star",
  },
  Mintaka: {
    quality: "balanced standards, clean structure, and principled fairness",
    mechanism: "establishes clear terms and orderly alignment within",
    localExpression: "even-handed agreements, disciplined teamwork, and resisting perfectionist stalls",
    category: "fixed-star",
  },
  Castor: {
    quality: "agile intellect, articulate framing, and quick synthesis",
    mechanism: "accelerates writing, speech, and analytical connection inside",
    localExpression: "clever problem-solving, rapid communication, and staying grounded against overthinking",
    category: "fixed-star",
  },
  Pollux: {
    quality: "tested resilience, candid grit, and hard-earned composure",
    mechanism: "converts past friction into steady durability inside",
    localExpression: "calm toughness under challenge, frank realism, and avoiding unnecessary defensiveness",
    category: "fixed-star",
  },
  Procyon: {
    quality: "fast timing, immediate feedback, and short-burst agility",
    mechanism: "accelerates early movement and quick responses within",
    localExpression: "rapid turnarounds, prompt conversations, and checking whether quick gains can endure",
    category: "fixed-star",
  },
  Capella: {
    quality: "curiosity, resourcefulness, and independent learning",
    mechanism: "sparks inventive workarounds and inquisitive movement inside",
    localExpression: "fast adaptation, clever solutions under constraints, and sustaining follow-through",
    category: "fixed-star",
  },
  Arcturus: {
    quality: "pioneering timing, fair judgment, and principled leadership",
    mechanism: "guides fresh initiatives with an eye for justice inside",
    localExpression: "blazing a better path, balanced decisions, and accepting genuine allies",
    category: "fixed-star",
  },
  Vega: {
    quality: "refined persuasion, artistic taste, and calm magnetism",
    mechanism: "polishes expression and draws receptive attention within",
    localExpression: "inviting communication, aesthetic clarity, and holding clear personal boundaries",
    category: "fixed-star",
  },
  Deneb: {
    quality: "broad perspective, adaptability, and lucid teaching",
    mechanism: "widens vantage point and nimble response inside",
    localExpression: "handling shifting environments smoothly, clear explanation, and choosing real commitment",
    category: "fixed-star",
  },
  Altair: {
    quality: "bold nerve, calculated risk, and decisive launch",
    mechanism: "pushes confident action when an opening appears inside",
    localExpression: "backing one's judgment decisively while separating true opportunity from pure adrenaline",
    category: "fixed-star",
  },
  Canopus: {
    quality: "long-range navigation, big-picture stewardship, and steady logistics",
    mechanism: "sets durable bearings for extended undertakings inside",
    localExpression: "strategic planning, reliable travel or coordination, and translating vision into step one",
    category: "fixed-star",
  },
  Alhena: {
    quality: "diplomatic grace, careful craft, and tactful speech",
    mechanism: "eases tense exchanges and refines detail within",
    localExpression: "constructive diplomacy, polished delivery, and keeping hard truths clear",
    category: "fixed-star",
  },
  Denebola: {
    quality: "candid critique, sharp standards, and willingness to dissent",
    mechanism: "cuts away weak assumptions and enforces cleaner criteria inside",
    localExpression: "spotting structural flaws quickly, simplifying standards, and tempering bluntness",
    category: "fixed-star",
  },
  Zubenelgenubi: {
    quality: "accountability, balanced terms, and honest reckoning",
    mechanism: "weighs reciprocity and fairness cleanly within",
    localExpression: "seeing both sides of an agreement and refusing lopsided bargains",
    category: "fixed-star",
  },
  Nunki: {
    quality: "direct honesty, lived conviction, and grounded authority",
    mechanism: "anchors candid speech and tested principle inside",
    localExpression: "speaking plainly from direct experience and respecting where others stand",
    category: "fixed-star",
  },
  Markab: {
    quality: "steady follow-through, practical grit, and reliable structure",
    mechanism: "stabilizes unglamorous duties and protective routines inside",
    localExpression: "finishing essential work, honoring commitments, and avoiding chronic overload",
    category: "fixed-star",
  },
};

const BODY_ALIASES: Record<string, string> = {
  ASC: "Ascendant",
  DSC: "Descendant",
  MC: "Midheaven",
  IC: "Imum Coeli",
  "True Node": "North Node",
  Rahu: "North Node",
  Ketu: "South Node",
  Fortune: "Lot of Fortune",
  "Part of Fortune": "Lot of Fortune",
  Spirit: "Lot of Spirit",
  "Part of Spirit": "Lot of Spirit",
  Eros: "Lot of Eros",
  "Part of Eros": "Lot of Eros",
  Necessity: "Lot of Necessity",
  "Part of Necessity": "Lot of Necessity",
  Courage: "Lot of Courage",
  Victory: "Lot of Victory",
  Nemesis: "Lot of Nemesis",
  Marriage: "Lot of Marriage",
  Career: "Lot of Career",
  Wealth: "Lot of Wealth",
  Siblings: "Lot of Siblings",
  Children: "Lot of Children",
  Travel: "Lot of Travel",
};

export const ALL_SUPPORTED_BODY_NATURES: Record<string, PlanetNature> = {
  ...PLANET_NATURES,
  ...ANGLE_NATURES,
  ...NODE_NATURES,
  ...MINOR_BODY_NATURES,
  ...LOT_NATURES,
  ...FIXED_STAR_NATURES,
};

export function resolveBodyNature(name: string): { canonicalName: string; nature: PlanetNature } | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const canonicalName = BODY_ALIASES[trimmed] ?? trimmed;
  const nature = ALL_SUPPORTED_BODY_NATURES[canonicalName];
  if (!nature) return null;
  return { canonicalName, nature };
}

const HOUSE_THEMES: Record<number, { label: string; themes: string[]; private: boolean; visible: boolean }> = {
  1: { label: "identity and initiative", themes: ["selfhood", "beginnings", "agency"], private: false, visible: true },
  2: { label: "resources and values", themes: ["money", "possessions", "self-worth"], private: false, visible: true },
  3: { label: "learning and exchange", themes: ["communication", "information", "movement"], private: false, visible: true },
  4: { label: "roots and foundations", themes: ["home", "family", "belonging"], private: true, visible: false },
  5: { label: "creative expression", themes: ["creativity", "pleasure", "romance"], private: false, visible: true },
  6: { label: "work and maintenance", themes: ["routine", "service", "skill-building"], private: false, visible: true },
  7: { label: "partnership and encounter", themes: ["relationships", "contracts", "mirroring"], private: false, visible: true },
  8: { label: "depth and shared entanglement", themes: ["shared resources", "intimacy", "transformation"], private: true, visible: false },
  9: { label: "meaning and horizons", themes: ["belief", "study", "long journeys"], private: false, visible: true },
  10: { label: "public direction", themes: ["career", "authority", "reputation"], private: false, visible: true },
  11: { label: "community and future aims", themes: ["networks", "alliances", "hopes"], private: false, visible: true },
  12: { label: "withdrawal and preparation", themes: ["private work", "closure", "behind-the-scenes development"], private: true, visible: false },
};

const GOD_HOUSE_FIELDS: Record<number, HouseField> = Object.fromEntries(
  Object.entries(HOUSE_THEMES).map(([house, value]) => [Number(house), { label: value.label, themes: value.themes }]),
);

const AGENT_HOUSE_CHANNELS: Record<number, AgentChannel> = {
  1: { label: "identity, embodiment, and initiative", manifestations: "self-presentation, bodily energy, first moves, and the way the person meets the world" },
  2: { label: "money, possessions, and self-worth", manifestations: "income choices, pricing, spending, possessions, and the felt value of one's contribution" },
  3: { label: "communication, information, and movement", manifestations: "messages, writing, study, short trips, conversations, and the handling of everyday information" },
  4: { label: "home, family, and belonging", manifestations: "living arrangements, family memory, private foundations, roots, and the need for emotional shelter" },
  5: { label: "creativity, pleasure, and romance", manifestations: "creative output, play, dating, children, risk, and the desire to be recognized for what one makes" },
  6: { label: "routine, service, and skill-building", manifestations: "work habits, health routines, duties, repair, apprenticeship, and the practical management of effort" },
  7: { label: "relationships, contracts, and mirroring", manifestations: "partners, clients, agreements, open rivals, and the qualities reflected back by another person" },
  8: { label: "shared resources, intimacy, and transformation", manifestations: "debts, taxes, joint finances, vulnerability, grief, crisis, and what must be surrendered or rebuilt" },
  9: { label: "belief, study, and long journeys", manifestations: "faith, teaching, publishing, higher education, legal or philosophical commitments, and travel beyond the familiar" },
  10: { label: "career, authority, and reputation", manifestations: "public direction, vocation, leadership, recognition, accountability, and visible consequences" },
  11: { label: "networks, alliances, and hopes", manifestations: "friends, communities, patrons, audiences, long-range goals, and support from the wider network" },
  12: { label: "private work, closure, and behind-the-scenes development", manifestations: "retreat, hidden labor, unfinished matters, isolation, subconscious pressure, and preparation outside public view" },
};

function houseThemes(house: number) {
  return HOUSE_THEMES[house] ?? { label: "unsupported house index", themes: [], private: false, visible: false };
}

function isOppositeHouse(first: number, second: number) {
  return ((first - 1 + 6) % 12) + 1 === second;
}

const CATEGORY_DESCRIPTOR: Record<BodySemanticCategory, string> = {
  planet: "planet",
  angle: "horizon/meridian angle",
  node: "lunar node",
  "minor-body": "minor body",
  lot: "calculated Lot",
  "fixed-star": "fixed star",
};

/**
 * Builds the deliberate translation between the fixed zodiac frame and the
 * observer-specific Equal House frame. It never recalculates a longitude.
 * Unsupported bodies or out-of-range houses are explicitly flagged rather
 * than filled with generic boilerplate.
 */
export function translationFor(planet: string, godHouse: number, agentHouse: number): {
  translation: string;
  synthesis: string;
  supported: boolean;
} {
  const god = GOD_HOUSE_FIELDS[godHouse];
  const agent = AGENT_HOUSE_CHANNELS[agentHouse];
  if (!god || !agent) {
    return {
      translation: `Unsupported house-frame translation for ${planet}: God House ${godHouse} and Agent House ${agentHouse} must both be valid Equal House indices (1–12). No interpretation was fabricated.`,
      synthesis: `Frame synthesis unavailable for ${planet} because one or more house indices (${godHouse}, ${agentHouse}) are outside the supported 1–12 Equal House range.`,
      supported: false,
    };
  }

  const resolved = resolveBodyNature(planet);
  if (!resolved) {
    return {
      translation: `${planet} occupies God House ${godHouse} (${god.label}) and Agent House ${agentHouse} (${agent.label}), but no canonical semantic profile is defined for "${planet}". Coordinates and houses are preserved without fabricated interpretation.`,
      synthesis: `Unsupported interpretive factor "${planet}" in God House ${godHouse} / Agent House ${agentHouse}: no semantic translation is fabricated.`,
      supported: false,
    };
  }

  const { nature } = resolved;
  const category = nature.category ?? "planet";
  const godThemes = godThemesSentence(god.themes);
  const isUndoing = agentHouse === 12;

  if (category === "planet") {
    const translation = isUndoing
      ? `${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) is routed through Agent House 12, the 1st-house undoing/opposition to the Agent (private work, closure, and behind-the-scenes development). ${planet}'s ${nature.quality} ${nature.mechanism} here by withdrawing the field from direct agency, so it appears as ${agent.manifestations}, colored by ${nature.localExpression}.`
      : `${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) is routed through Agent House ${agentHouse} (${agent.label}). ${planet}'s ${nature.quality} ${nature.mechanism} the wider field as it enters this local channel, showing up in ${agent.manifestations} through ${nature.localExpression}.`;
    const synthesis = isUndoing
      ? `${planet} makes the God House ${godHouse} field consequential through absence and preparation: its ${nature.quality} are felt in Agent House 12 as a limit on immediate agency, requiring retreat, containment, or work that matures before it can be seen through ${nature.localExpression}.`
      : `${planet} makes the God House ${godHouse} field concrete through Agent House ${agentHouse}: its ${nature.quality} determine how ${agent.manifestations} becomes the place where the wider pattern is expressed through ${nature.localExpression}.`;
    return { translation, synthesis, supported: true };
  }

  const roleLabel = CATEGORY_DESCRIPTOR[category];
  if (category === "fixed-star") {
    const translation = isUndoing
      ? `The ${roleLabel} ${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) falls in Agent House 12, the 1st-house undoing/opposition to the Agent (${agent.label}). As a fixed celestial anchor rather than a moving planet, ${planet} brings ${nature.quality}, which ${nature.mechanism} private background conditions so its weight appears through ${agent.manifestations}, marked by ${nature.localExpression}.`
      : `The ${roleLabel} ${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) falls in Agent House ${agentHouse} (${agent.label}). As a fixed celestial anchor rather than a moving planet, ${planet} carries ${nature.quality} and ${nature.mechanism} this local channel, highlighting ${agent.manifestations} through ${nature.localExpression} when activated by close contact.`;
    const synthesis = isUndoing
      ? `${planet} serves as a quiet fixed-star marker in Agent House 12: its themes of ${nature.quality} operate out of public sight until triggered, shaping ${agent.manifestations} through ${nature.localExpression}.`
      : `${planet} anchors the God House ${godHouse} field inside Agent House ${agentHouse}: when planets or angles closely contact this star, its ${nature.quality} color ${agent.manifestations} with ${nature.localExpression}.`;
    return { translation, synthesis, supported: true };
  }

  const translation = isUndoing
    ? `As a ${roleLabel}, ${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) is routed through Agent House 12, the 1st-house undoing/opposition to the Agent (${agent.label}). Its signature of ${nature.quality} ${nature.mechanism} behind-the-scenes conditions, showing up in ${agent.manifestations} through ${nature.localExpression}.`
    : `As a ${roleLabel}, ${planet} in God House ${godHouse} (the field of ${god.label}: ${godThemes}) is routed through Agent House ${agentHouse} (${agent.label}). Its signature of ${nature.quality} ${nature.mechanism} this local channel, expressing in ${agent.manifestations} through ${nature.localExpression}.`;
  const synthesis = isUndoing
    ? `${planet} channels the God House ${godHouse} themes through Agent House 12's quiet containment: its ${nature.quality} work behind the scenes in ${agent.manifestations}, shaped by ${nature.localExpression}.`
    : `${planet} links God House ${godHouse} (${god.label}) directly to Agent House ${agentHouse} (${agent.label}): its ${nature.quality} focus ${agent.manifestations} around ${nature.localExpression}.`;

  return { translation, synthesis, supported: true };
}

export function buildFrameRelationship(godHouse: number, agentHouse: number, planet = "Planet"): FrameRelationship {
  const god = houseThemes(godHouse);
  const agent = houseThemes(agentHouse);
  const same = godHouse === agentHouse;
  const concealment = agentHouse === 12;
  const tension = !same && !concealment && isOppositeHouse(godHouse, agentHouse);
  const type: FrameRelationshipType = same ? "convergence" : concealment ? "concealment" : tension ? "tension" : "translation";

  const planetSpecific = translationFor(planet, godHouse, agentHouse);
  const translation = planetSpecific.translation;
  const tensionText = tension
    ? `The two frames face one another across an axis: ${god.label} may pull against the way the experience is currently being lived through ${agent.label}.`
    : null;
  const synthesis = planetSpecific.synthesis;

  return {
    type,
    godThemes: god.themes,
    agentThemes: agent.themes,
    translation,
    tension: tensionText,
    synthesis,
    supported: planetSpecific.supported,
  };
}

function godThemesSentence(themes: string[]) {
  if (themes.length < 2) return themes[0] ?? "the supplied symbolism";
  return `${themes.slice(0, -1).join(", ")}, and ${themes[themes.length - 1]}`;
}

export function godHouseFor(longitude: number) {
  return Math.floor(normalizeLongitude(longitude) / 30) + 1;
}

export function agentHouseFor(longitude: number, ascendant: number) {
  return Math.floor(normalizeLongitude(longitude - ascendant) / 30) + 1;
}

export function equalHouseCusps(ascendant: number) {
  return Array.from({ length: 12 }, (_, index) => Number(normalizeLongitude(ascendant + index * 30).toFixed(6)));
}

export function angularDistance(a: number, b: number) {
  const distance = Math.abs(normalizeLongitude(a - b));
  return Math.min(distance, 360 - distance);
}

export function royalStarContacts(longitude: number, orb = 5): RoyalStarContact[] {
  return ROYAL_STARS.map(star => {
    const distance = Number(angularDistance(longitude, star.longitude).toFixed(4));
    const weight = distance <= orb ? Math.max(1, 5 - Math.floor(distance)) : 0;
    return { ...star, distance, contact: weight > 0, weight };
  });
}

export function godPlacement(longitude: number): { godHouse: number; royalStarContacts: RoyalStarContact[] } {
  return { godHouse: godHouseFor(longitude), royalStarContacts: royalStarContacts(longitude) };
}

export function agentPlacement(longitude: number, ascendant: number): { agentHouse: number } {
  return { agentHouse: agentHouseFor(longitude, ascendant) };
}

export function dualPlacement(longitude: number, ascendant?: number | null, planet = "Planet") {
  return ascendant == null
    ? godPlacement(longitude)
    : { ...godPlacement(longitude), ...agentPlacement(longitude, ascendant), frameRelationship: buildFrameRelationship(godHouseFor(longitude), agentHouseFor(longitude, ascendant), planet) };
}
