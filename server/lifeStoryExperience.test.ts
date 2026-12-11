import { describe, expect, it } from "vitest";
import { auditLifeExperience, lifeExperienceTopics, LIFE_HOUSE_DOMAINS, LIFE_TOPIC_HOUSES, LIFE_EXPERIENCE_TOPICS, lifeHouseExperiencePrompt, soulJourneyExperiencePrompt, auditSoulJourneyExperience } from "./lifeStoryExperience";
describe("Life Story human experience coverage", () => {
  it("requires gifts, parents, learning, excellence, recurring patterns and archetypes in childhood", () => {
    const ids=lifeExperienceTopics("childhood").map(t=>t.id);
    expect(ids).toEqual(expect.arrayContaining(["parents","family","learning","gifts","excellence","archetypes","patterns","continuity","timing"]));
  });
  it("does not count an invented ID, absent quote or duplicate attribution", () => {
    const quote="This is a sufficiently long passage about a child's natural gifts.";
    const beats=[{prose:quote,findingIds:["gift-1"],counterEvidenceIds:[]}];
    const good={topicId:"gifts",status:"supported",quote,evidenceId:"gift-1"};
    const report=auditLifeExperience("childhood",[good,{topicId:"parents",status:"supported",quote,evidenceId:"invented"},{topicId:"patterns",status:"insufficient-evidence",reason:"No supporting chart evidence was available for this subject."}],beats);
    expect(report.verified).toEqual(["gifts"]);
    expect(report.missing).toContain("parents");
    expect(report.limitations.map(x=>x.id)).toContain("patterns");
    expect(report.status).toBe("incomplete");
    expect(auditLifeExperience("childhood",[good,good],beats).verified).not.toContain("gifts");
  });
});

describe("Soul Journey whole-human scope", () => {
  it("requires distinct family, talent, shadow and non-career karmic domains", () => {
    const prompt = soulJourneyExperiencePrompt();
    expect(prompt).toContain("mother/nurturing figure");
    expect(prompt).toContain("Planetary strength measures capacity, not evolutionary importance");
    expect(prompt).toContain("school projects");
    expect(prompt).toContain("not an existing job");
    expect(prompt).toContain("EVERY supplied major period");
  });
  it("rejects missing subjects, invented references and copied passages", () => {
    const quote = "A long chart-grounded passage describing childhood temperament and how it might be experienced at home.";
    const chapter = {pillar:"foundational-karma",prose:quote,findingIds:["known"]};
    const row = {pillar:chapter.pillar,topicId:"temperament",status:"supported",quote,evidenceId:"known"};
    const audit = auditSoulJourneyExperience([row,{...row,topicId:"parents"},{...row,topicId:"family",evidenceId:"invented"}],[chapter]);
    expect(audit.verified).toEqual(["foundational-karma/temperament"]);
    expect(audit.missing).toContain("foundational-karma/parents");
    expect(audit.missing).toContain("foundational-karma/family");
    expect(audit.missing).toContain("dharma-and-destiny/gifts");
  });
});


describe("twelve-house human experience map", () => {
  it("maps 33 domains across all twelve houses and keeps childhood age appropriate", () => {
    expect(Object.keys(LIFE_EXPERIENCE_TOPICS)).toHaveLength(33);
    expect(LIFE_HOUSE_DOMAINS.map(h=>h.house)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
    expect(Object.keys(LIFE_TOPIC_HOUSES).sort()).toEqual(Object.keys(LIFE_EXPERIENCE_TOPICS).sort());
    expect(lifeExperienceTopics("childhood").map(t=>t.id)).toContain("play");
    expect(lifeExperienceTopics("childhood").map(t=>t.id)).not.toContain("work");
    expect(lifeHouseExperiencePrompt()).toContain("empty houses");
  });
  it("does not count repeated passages or timing-only IDs as independent human evidence", () => {
    const quote = "A meaningful possible experience of curiosity and creative discovery in daily life.";
    const beat = {prose:quote,findingIds:["natal:gift","vedic-dasha:period"],counterEvidenceIds:[]};
    const audit = auditLifeExperience("childhood",[
      {topicId:"gifts",status:"supported",quote,evidenceId:"natal:gift"},
      {topicId:"play",status:"supported",quote,evidenceId:"natal:gift"},
      {topicId:"joy",status:"supported",quote,evidenceId:"vedic-dasha:period"}
    ],[beat]);
    expect(audit.verified).toContain("gifts");
    expect(audit.missing).toContain("play");
    expect(audit.missing).toContain("joy");
    expect(audit.houseTopicCoverage).toHaveLength(12);
  });
});
