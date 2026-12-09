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
