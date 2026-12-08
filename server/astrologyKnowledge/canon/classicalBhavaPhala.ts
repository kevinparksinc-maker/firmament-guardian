/**
 * First executable, locally retrieved classical life-result records.
 * Source: Varahamihira, Brihat Jataka, N. Chidambaram Aiyar, 1905,
 * Chapter XX, pp. 189–194. Original paraphrases checked against the
 * archived OCR, not yet checked against a critical Sanskrit edition.
 * This is deliberately partial; the archive preserves the original text.
 */
export const CLASSICAL_BHAVA_SOURCE_ID = "brihat-jataka-iyer-1905";
export type ClassicalBhavaRule = {
  id: string;
  planet: string;
  house: number;
  verse: string;
  teaching: string;
  valence: "supportive" | "challenging" | "neutral" | "mixed";
};
const seeds: Array<[string, number, string, string, ClassicalBhavaRule["valence"]]> = [
  ["Sun", 2, "XX.1", "The text associates this placement with considerable wealth and the possibility of its seizure by royal authority.", "mixed"],
  ["Sun", 3, "XX.2", "The text associates this placement with intellectual ability and power.", "supportive"],
  ["Sun", 4, "XX.2", "The text associates this placement with grief and mental suffering; this is a historical indication, not a diagnosis.", "challenging"],
  ["Sun", 10, "XX.3", "The text associates this placement with comfort and power.", "supportive"],
  ["Sun", 11, "XX.3", "The text associates this placement with considerable wealth.", "supportive"],
  ["Moon", 2, "XX.4", "The text associates this placement with a large family.", "supportive"],
  ["Moon", 4, "XX.4", "The commentary associates this placement with happiness, kin, houses and learning.", "supportive"],
  ["Moon", 5, "XX.4", "The text and commentary associate this placement with enjoyment of fifth-house affairs, including learning and children.", "supportive"],
  ["Moon", 6, "XX.4", "The text includes numerous opponents and slowness in work among its indications.", "challenging"],
  ["Moon", 7, "XX.5", "The text associates this placement with jealousy of others' prosperity and strong sexual desire; these are historical claims, not established traits.", "challenging"],
  ["Moon", 9, "XX.5", "The text associates this placement with social approval, friends, relatives, children and wealth.", "supportive"],
  ["Moon", 10, "XX.5", "The text associates this placement with success, virtue, wealth, intelligence and courage.", "supportive"],
  ["Moon", 11, "XX.5", "The text associates this placement with fame and material gains.", "supportive"],
  ["Mars", 2, "XX.6", "The text associates this placement with humble meals, an adverse material-circumstances indication in its historical setting.", "challenging"],
  ["Mercury", 1, "XX.6", "The text associates this placement with learning.", "supportive"],
  ["Mercury", 2, "XX.6", "The text associates this placement with wealth.", "supportive"],
  ["Mercury", 4, "XX.6", "The text associates this placement with learning.", "supportive"],
  ["Mercury", 5, "XX.6", "The text associates this placement with serving as a minister to a ruler, historically a position of counsel and responsibility.", "supportive"],
  ["Mercury", 6, "XX.6", "The text associates this placement with freedom from enemies; this is not a claim about actual people's intentions.", "supportive"],
  ["Mercury", 7, "XX.6", "The text associates this placement with knowledge of law.", "supportive"],
  ["Mercury", 8, "XX.6", "The text associates this placement with a reputation for virtue.", "supportive"],
  ["Jupiter", 1, "XX.7", "The text associates this placement with learning.", "supportive"],
  ["Jupiter", 2, "XX.7", "The text associates this placement with good speech.", "supportive"],
  ["Jupiter", 3, "XX.7", "The text associates this placement with miserliness, an unfavorable traditional judgment rather than an established character trait.", "challenging"],
  ["Jupiter", 4, "XX.7", "The text associates this placement with material comfort.", "supportive"],
  ["Jupiter", 5, "XX.7", "The text associates this placement with intelligence.", "supportive"],
  ["Jupiter", 6, "XX.7", "The text associates this placement with freedom from enemies.", "supportive"],
  ["Jupiter", 7, "XX.7", "The text associates this placement with virtues surpassing those of one's father.", "supportive"],
  ["Jupiter", 8, "XX.7", "The text associates this placement with conduct regarded as unsuitable to one's social rank in its historical context.", "challenging"],
  ["Jupiter", 9, "XX.7", "The text associates this placement with religious devotion.", "supportive"],
  ["Jupiter", 10, "XX.7", "The text associates this placement with wealth.", "supportive"],
  ["Jupiter", 11, "XX.7", "The text associates this placement with abundant gains.", "supportive"],
  ["Venus", 1, "XX.8", "The text associates this placement with skill in love and material comfort.", "supportive"],
  ["Venus", 5, "XX.8", "The text associates this placement with comfort.", "supportive"],
  ["Venus", 7, "XX.8", "The text associates this placement with quarrels and strong sexual desire; this is a traditional indication, not a fact about the individual.", "mixed"],
];
const inherited: ClassicalBhavaRule[] = [];
function inherit(planet: string, from: string, houses: number[], verse: string) {
  for (const house of houses) {
    const source = seeds.find(s => s[0] === from && s[1] === house);
    if (source) inherited.push({
      id: `bj-xx-${planet.toLowerCase()}-h${house}`, planet, house,
      verse: `${verse}, referring to ${source[2]}`,
      teaching: source[3], valence: source[4],
    });
  }
}
// Explicit cross-references in verses 6, 8 and 9, only for reviewed seed records.
inherit("Mars", "Sun", [3,4,10,11], "XX.6");
inherit("Mercury", "Sun", [10,11], "XX.6");
inherit("Venus", "Jupiter", [2,3,4,6,8,9,10,11], "XX.8");
inherit("Saturn", "Sun", [2,3,4,10,11], "XX.9");
export const CLASSICAL_BHAVA_RULES: readonly ClassicalBhavaRule[] = [
  ...seeds.map(([planet, house, verse, teaching, valence]) => ({
    id: `bj-xx-${planet.toLowerCase()}-h${house}`, planet, house, verse, teaching, valence,
  })),
  ...inherited,
];
export const CLASSICAL_BHAVA_LIMITATION =
  "Historical astrological teaching, not an empirically established personal outcome. The source uses houses/signs counted from the Ascendant; this application explicitly adapts the rule to The Absolute's calculated local Equal House occupancy. Chapter XX.10–11 requires dignity and other conditions to qualify results. OCR-based reference; critical-edition verification pending. This record may cover only selected clauses; the full historical text remains archived.";
export function classicalBhavaRule(planet: string, agentHouse: number): ClassicalBhavaRule | undefined {
  if (!Number.isInteger(agentHouse) || agentHouse < 1 || agentHouse > 12) return undefined;
  return CLASSICAL_BHAVA_RULES.find(r => r.planet === planet && r.house === agentHouse);
}
