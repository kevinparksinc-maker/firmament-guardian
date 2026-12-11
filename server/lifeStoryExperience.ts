/** Life-stage subject scope, not a second interpretation philosophy.
 * Each stage asks what the full natal Canon contributes to these human domains.
 * No biographical assertion is implied by asking a question.
 */
export const LIFE_EXPERIENCE_TOPICS = {
  temperament: "Temperament, emerging identity, natural emotional responses and needs",
  parents: "Mother or nurturing figure, father or authority figure, caregiver dynamics, expectations, and the child's experience of home",
  family: "Siblings, extended family, ancestry, belonging, safety, family roles and boundaries",
  learning: "Learning style, schooling, curiosity, intellectual strengths, obstacles and educational opportunities",
  gifts: "Natural gifts, talents, interests, creative or practical aptitudes, what comes naturally and how it develops",
  excellence: "Specific fields or activities in which abilities could excel, enabling conditions, obstacles, and how potential develops into mastery",
  archetypes: "Recurring chart-supported archetypal roles and their constructive, difficult and changing expressions",
  patterns: "Recurring self-defeating habits, triggers, strengths taken too far, consequences, protective factors and alternative choices",
  peers: "Friendship, social identity, loyalty, collaboration, competition, belonging and conflict",
  autonomy: "Growing independence, decision-making, responsibility, boundaries and response to authority",
  love: "Age-appropriate affection, attraction, intimacy, commitment, partnership and changing relationship patterns",
  work: "Vocation, work style, service, leadership, craft, enterprise and professional development",
  resources: "Money, possessions, financial habits, security, shared resources and material opportunities or constraints",
  parenting: "Caregiving, family-building, possible parenting roles, intergenerational responsibility and mentorship without assuming children",
  adversity: "Challenges, setbacks, conflict, turning points, resilience, compensation and rebuilding",
  wellbeing: "Everyday energy, rest, balance, routines and sustainable demands; no diagnosis",
  purpose: "Meaning, beliefs, values, spirituality, contribution, vocation and personal direction",
  legacy: "Maturity, mentorship, accumulated wisdom, changing priorities and contributions to others",
  attachment: "Trust, affection, separation, emotional safety and closeness without diagnosing attachment styles",
  play: "Play, humor, imagination, recreation and exploration without achievement pressure",
  identity: "Self-image, dignity, authenticity, values, changing roles and self-acceptance",
  belonging: "Community, acceptance, exclusion, chosen family and finding one's place without assuming background",
  agency: "Choices, consent, boundaries, accountability and circumstances outside one's control",
  loss: "Possible endings, disappointment, grief, changing hopes and rebuilding; never assert death or trauma occurred",
  home: "Roots, independence, sanctuary, family and changing relationships to place",
  repair: "Apologies, forgiveness where freely chosen, conflict resolution, reconciliation or distance",
  joy: "Pleasure, gratitude, beauty, celebration, creativity and peace",
  care: "Receiving and giving support, compassion, interdependence and mentorship",
  faith: "Faith, doubt, conscience, moral discernment and spiritual searching within the reader's beliefs",
  renewal: "Starting over, adapting, reimagining identity and reclaiming hope without promising outcomes",
  aging: "Changing capacities, companionship, independence, new learning and acceptance; no medical or lifespan prediction",
  continuity: "Connections across life stages: how early gifts, tensions and learned choices may develop over time",
  timing: "Supplied timing windows and how the actual period lords activate distinct potentials, with explicit uncertainty and no guaranteed events"
} as const;
export type LifeExperienceTopic = keyof typeof LIFE_EXPERIENCE_TOPICS;
/** Subject map only: actual houses must come from the calculated Equal House chart. */
export const LIFE_HOUSE_DOMAINS = [
  {house:1,title:"Self and embodiment",scope:"Birth, identity, temperament, vitality, agency and independence"},
  {house:2,title:"Sustenance and values",scope:"Resources, livelihood, possessions, speech, self-worth and security"},
  {house:3,title:"Learning and everyday encounters",scope:"Siblings, communication, courage, early education, curiosity and skills"},
  {house:4,title:"Roots and inner foundations",scope:"Parents, caregivers, ancestry, home, childhood, belonging and emotional security"},
  {house:5,title:"Creation and joy",scope:"Gifts, intelligence, play, creativity, romance, children and pleasure"},
  {house:6,title:"Trials and everyday care",scope:"Routines, discipline, service, competition, obstacles, wellbeing and resilience"},
  {house:7,title:"Relationships and reciprocity",scope:"Partnership, commitment, cooperation, boundaries, negotiation and open conflict"},
  {house:8,title:"Transformation and vulnerability",scope:"Intimacy, shared resources, endings, grief, uncertainty, inheritance and renewal"},
  {house:9,title:"Higher understanding",scope:"Faith, ethics, teachers, higher learning, exploration, wisdom and spiritual searching"},
  {house:10,title:"Responsibility and contribution",scope:"Authority, accountability, public roles, achievement and age-appropriate vocation"},
  {house:11,title:"Community and aspirations",scope:"Friendships, alliances, hopes, gains, acceptance and collective experience"},
  {house:12,title:"Release and inner life",scope:"Solitude, rest, sacrifice, dreams, hidden patterns, forgiveness and spiritual reflection"}
] as const;
type LifeHouse = typeof LIFE_HOUSE_DOMAINS[number]["house"];
export const LIFE_TOPIC_HOUSES: Record<LifeExperienceTopic, readonly LifeHouse[]> = {
  temperament:[1,4],parents:[4,9,10],family:[2,3,4],learning:[3,5,9],
  gifts:[1,3,5],excellence:[3,5,6,10],archetypes:[1,4,8,12],patterns:[1,6,8,12],
  peers:[3,7,11],autonomy:[1,4,10],love:[5,7,8],work:[2,6,10],resources:[2,8,11],
  parenting:[4,5,10],adversity:[6,8,12],wellbeing:[1,6,12],purpose:[1,9,10,12],legacy:[4,5,9,10,11],
  attachment:[4,7,8],play:[3,5],identity:[1,2,4],belonging:[4,7,11],agency:[1,3,7,10],
  loss:[4,8,12],home:[4,12],repair:[6,7,8,12],joy:[5,11,12],care:[4,5,6,7,12],
  faith:[9,12],renewal:[1,8,12],aging:[1,4,6,8,9,12],continuity:[],timing:[]
};
export function lifeHouseExperiencePrompt(): string {
  return [
    "## TWELVE HOUSES — PRIMARY HUMAN EXPERIENCE MAP",
    "Investigate every calculated Equal House for this life stage, including empty houses through their actual rulers. Use occupants, ruler placement and condition, aspects/drishti, Bhava Bala, Ashtakavarga and other applicable Canon witnesses when available. Trace cross-house relationships through computed rulership, not generic zodiac-to-house substitution. Consider convergent, contradictory and missing testimony. Houses describe WHERE symbolic experience may arise, planets describe operating forces, signs describe expression, and supplied timing describes activation. Prioritize by actual evidence and age, not occupancy or house number. House 10 is not automatically career; houses 8 and 12 do not establish death, trauma, enemies or persecution. Never invent events or calculations.",
    ...LIFE_HOUSE_DOMAINS.map(h => `House ${h.house}: ${h.title} — ${h.scope}`),
    "The 33 topics refine the house map, not a separate astrological method. House links are inquiry cues, not proof of actual placements. Timing and continuity span all houses. Preserve the 72 Genesis questions, 70/30 lens, all applicable Canon evidence and supplied timing. Explore possible ordinary human experiences, including affection, joy, grief, belonging, agency, faith, repair, renewal and wisdom. Distinguish past, present and future relative to actual age; never assert unknown biography, hostile intent, fixed fate or guaranteed events. Give private happiness equal dignity with achievement. Use age-appropriate hypothetical scenes, inner experience, outward circumstances, choices and cross-stage continuity. Narrate connected experiences, not a checklist."
  ].join("\n");
}
const TOPICS_BY_STAGE = {
  birth_origins: ["temperament","parents","family","attachment","home","gifts","play","archetypes","care","wellbeing","continuity","timing"],
  childhood: ["temperament","parents","family","attachment","home","learning","gifts","excellence","play","joy","archetypes","patterns","peers","belonging","autonomy","agency","adversity","care","wellbeing","continuity","timing"],
  adolescence: ["temperament","identity","parents","family","attachment","learning","gifts","excellence","play","joy","archetypes","patterns","peers","belonging","autonomy","agency","love","adversity","loss","repair","faith","wellbeing","continuity","timing"],
  early_adulthood: ["identity","family","attachment","home","gifts","excellence","archetypes","patterns","learning","peers","belonging","autonomy","agency","love","work","resources","adversity","loss","repair","joy","care","faith","renewal","wellbeing","purpose","continuity","timing"],
  adult_development: ["identity","family","attachment","home","gifts","excellence","archetypes","patterns","peers","belonging","autonomy","agency","love","work","resources","parenting","adversity","loss","repair","joy","care","faith","renewal","wellbeing","purpose","continuity","timing"],
  later_life: ["identity","family","attachment","home","gifts","excellence","archetypes","patterns","peers","belonging","love","work","resources","parenting","adversity","loss","repair","joy","care","faith","renewal","aging","wellbeing","purpose","legacy","continuity","timing"],
  turning_points: Object.keys(LIFE_EXPERIENCE_TOPICS) as LifeExperienceTopic[],
  future_chapters: ["identity","family","attachment","home","gifts","excellence","archetypes","patterns","learning","peers","belonging","autonomy","agency","love","work","resources","adversity","loss","repair","joy","care","faith","renewal","wellbeing","purpose","legacy","continuity","timing"]
} as const;
export function lifeExperienceTopics(stage: keyof typeof TOPICS_BY_STAGE) {
  return TOPICS_BY_STAGE[stage].map(id => ({ id, description: LIFE_EXPERIENCE_TOPICS[id], houses: LIFE_TOPIC_HOUSES[id] }));
}
export function auditLifeExperience(
  stage: keyof typeof TOPICS_BY_STAGE, raw: unknown,
  beats: readonly { prose: string; findingIds: readonly string[]; counterEvidenceIds: readonly string[] }[]
) {
  const topics = lifeExperienceTopics(stage);
  const rows = Array.isArray(raw) ? raw : [];
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
  const usedQuotes = new Set<string>();
  const traces: Array<{id:string;quote:string;evidenceId:string}> = [];
  const verified: string[] = [], limitations: Array<{id:string; reason:string}> = [], missing: string[] = [];
  for (const {id} of topics) {
    const candidates = rows.filter(r => r && typeof r === "object" && r.topicId === id);
    if (candidates.length !== 1) { missing.push(id); continue; }
    const row = candidates[0];
    if (row.status === "insufficient-evidence" && typeof row.reason === "string" && row.reason.trim().length >= 25) {
      // A model-reported limitation is not a verified use of knowledge.
      limitations.push({id, reason: row.reason.trim()}); continue;
    }
    const quote = typeof row.quote === "string" ? normalize(row.quote) : "";
    if (row.status === "supported" && quote.length >= 35 && typeof row.evidenceId === "string" &&
        (id === "timing" || !/^vedic-dasha:|^vedic-dasha-time-uncertain$/.test(row.evidenceId)) &&
        !usedQuotes.has(quote) && beats.some(b => normalize(b.prose).includes(quote) && [...b.findingIds,...b.counterEvidenceIds].includes(row.evidenceId))) {
      verified.push(id); usedQuotes.add(quote); traces.push({id, quote, evidenceId:row.evidenceId});
    } else missing.push(id);
  }
  // Topic links are a subject-coverage proxy, not proof of actual house use.
  const houseTopicCoverage = LIFE_HOUSE_DOMAINS.map(h => {
    const ids = topics.filter(t => (t.houses as readonly number[]).includes(h.house)).map(t=>t.id);
    return {house:h.house,title:h.title,expected:ids.length,traced:ids.filter(id=>verified.includes(id)).length,
      missing:ids.filter(id=>missing.includes(id)),limitations:ids.filter(id=>limitations.some(l=>l.id===id))};
  });
  return {expected:topics.length, traced:verified.length, verified, traces, limitations, missing, houseTopicCoverage,
    status: missing.length ? "incomplete" as const : limitations.length ? "limitations-reported" as const : "all-topics-traced" as const,
    verification: "exact-quote-and-evidence-link-not-semantic-proof" as const};
}
export type LifeExperienceAudit = ReturnType<typeof auditLifeExperience>;

/** Required human domains in the Soul Journey's existing chapter containers. */
export const SOUL_JOURNEY_EXPERIENCE = {
  "foundational-karma": ["temperament","parents","family","learning","peers","archetypes","patterns"],
  "dharma-and-destiny": ["gifts","excellence","purpose","autonomy"],
  "artha-karma-mastery": ["work","resources","adversity"],
  "kama-moksha-legacy": ["love","parenting","wellbeing","legacy","continuity"],
  "lifetime-dasha-arc": ["timing"],
  "current-activation": ["timing","patterns","resources","love","work","purpose"]
} as const satisfies Record<string, readonly LifeExperienceTopic[]>;

export const HUMAN_LIFETIME_PRIORITY = "Karmic evolution is the whole human journey, not career advancement. Planetary strength measures capacity, not evolutionary importance. Prioritize the nodal axis, Atmakaraka, their rulers, condition, tensions and timing when explaining karmic development. Distinguish Dharma (meaning and ethics), Artha (material life), Kama (desire and relationships) and Moksha (inner freedom and release). Do not turn all four into professional ambition. Interpret private and public poles independently before connecting them. Strong vocational testimony belongs primarily in its own domain; a weak house or planet may carry a central developmental lesson. Never use a single dominant configuration to erase independent testimony. Age is a hard scope boundary: for children and adolescents emphasize temperament, parents, home, siblings, school, learning, friendships, play, emerging talents, identity and age-appropriate autonomy. Translate 10th-house and vocational symbolism into present responsibilities, authority figures, school projects and potential future abilities, not an existing job, career, professional reputation, marriage or parenthood. Clearly separate future adult possibilities from the person's present and past. Do not assume employment or family status at any age.";

export function soulJourneyExperiencePrompt(): string {
  return [
    "## REQUIRED READER-FACING HUMAN EXPERIENCE",
    HUMAN_LIFETIME_PRIORITY,
    lifeHouseExperiencePrompt(),
    "The six chapter containers are not six short summaries. Give each assigned topic a substantial distinct narrative paragraph or more, normally 90–180 words when supported. Connect natural ability, ordinary lived expression, origins, constructive use, and challenges. Separately explore mother/nurturing figure, father/authority figure, home and siblings, school years and adolescence. Explain specific gifts and fields of excellence, distinct archetypes, and self-defeating patterns as trigger, response, consequence and alternative. In adult life address friendship, intimacy, material security, caregiving, adversity and inner development distinctly. Preserve all applicable methods and the 70/30 lens. Do not invent biography or guaranteed events. For not-yet-reached stages, write potential only, and discuss present relevance first.",
    ...Object.entries(SOUL_JOURNEY_EXPERIENCE).map(([pillar, topics]) => pillar + ": " + topics.map(id => id + " — " + LIFE_EXPERIENCE_TOPICS[id]).join("; ")),
    "In lifetime-dasha-arc give EVERY supplied major period its own substantial paragraph with exact lord, dates and ages, natal condition, activated life domains, gifts/challenges and transition. A date list is not an interpretation. Respect any historical end date.",
    "Return top-level humanExperienceTrace: one row for each pillar/topic pair: {pillar, topicId, status:'supported', quote, evidenceId}, with a verbatim substantive passage from that chapter and a valid evidenceId in its findingIds; or {pillar, topicId, status:'insufficient-evidence', reason}, with a specific chart-data or age-scope limitation stated in that chapter. Do not substitute headings, repeated quotes or generic labels for actual coverage. Keep trace outside visible prose."
  ].join("\n");
}

export function auditSoulJourneyExperience(raw: unknown, chapters: readonly {pillar: string; prose: string; findingIds: readonly string[]}[]) {
  const rows = Array.isArray(raw) ? raw : [];
  const normalize = (s: string) => s.replace(/\s+/g," ").trim();
  const missing: string[] = [], limitations: string[] = [], verified: string[] = [];
  const usedQuotes = new Set<string>();
  for (const [pillar, topics] of Object.entries(SOUL_JOURNEY_EXPERIENCE)) {
    const chapter = chapters.find(c=>c.pillar===pillar);
    for (const topicId of topics) {
      const key = pillar + "/" + topicId;
      const matches = rows.filter(r=>r && typeof r==="object" && r.pillar===pillar && r.topicId===topicId);
      if (!chapter || matches.length!==1) { missing.push(key); continue; }
      const row = matches[0];
      const prose = normalize(chapter.prose);
      if (row.status==="insufficient-evidence" && typeof row.reason==="string" && normalize(row.reason).length>=25 && prose.includes(normalize(row.reason))) { limitations.push(key); continue; }
      const quote=typeof row.quote==="string" ? normalize(row.quote) : "";
      if (row.status==="supported" && quote.length>=80 && typeof row.evidenceId==="string" && chapter.findingIds.includes(row.evidenceId) && prose.includes(quote) && !usedQuotes.has(quote)) {
        usedQuotes.add(quote); verified.push(key);
      } else missing.push(key);
    }
  }
  return {missing, limitations, verified};
}
