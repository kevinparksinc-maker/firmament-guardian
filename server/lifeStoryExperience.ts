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
  continuity: "Connections across life stages: how early gifts, tensions and learned choices may develop over time",
  timing: "Supplied timing windows and how the actual period lords activate distinct potentials, with explicit uncertainty and no guaranteed events"
} as const;
export type LifeExperienceTopic = keyof typeof LIFE_EXPERIENCE_TOPICS;
const TOPICS_BY_STAGE = {
  birth_origins: ["temperament","parents","family","gifts","archetypes","wellbeing","continuity","timing"],
  childhood: ["temperament","parents","family","learning","gifts","excellence","archetypes","patterns","peers","autonomy","wellbeing","continuity","timing"],
  adolescence: ["temperament","parents","family","learning","gifts","excellence","archetypes","patterns","peers","autonomy","love","adversity","wellbeing","continuity","timing"],
  early_adulthood: ["gifts","excellence","archetypes","patterns","learning","peers","autonomy","love","work","resources","adversity","wellbeing","purpose","continuity","timing"],
  adult_development: ["family","gifts","excellence","archetypes","patterns","autonomy","love","work","resources","parenting","adversity","wellbeing","purpose","continuity","timing"],
  later_life: ["family","gifts","excellence","archetypes","patterns","love","work","resources","parenting","adversity","wellbeing","purpose","legacy","continuity","timing"],
  turning_points: Object.keys(LIFE_EXPERIENCE_TOPICS) as LifeExperienceTopic[],
  future_chapters: ["family","gifts","excellence","archetypes","patterns","autonomy","love","work","resources","adversity","wellbeing","purpose","legacy","continuity","timing"]
} as const;
export function lifeExperienceTopics(stage: keyof typeof TOPICS_BY_STAGE) {
  return TOPICS_BY_STAGE[stage].map(id => ({ id, description: LIFE_EXPERIENCE_TOPICS[id] }));
}
export function auditLifeExperience(
  stage: keyof typeof TOPICS_BY_STAGE, raw: unknown,
  beats: readonly { prose: string; findingIds: readonly string[]; counterEvidenceIds: readonly string[] }[]
) {
  const topics = lifeExperienceTopics(stage);
  const rows = Array.isArray(raw) ? raw : [];
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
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
        beats.some(b => normalize(b.prose).includes(quote) && [...b.findingIds,...b.counterEvidenceIds].includes(row.evidenceId))) {
      verified.push(id);
    } else missing.push(id);
  }
  return {expected:topics.length, traced:verified.length, verified, limitations, missing,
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
