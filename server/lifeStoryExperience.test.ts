import { describe, expect, it } from "vitest";
import { auditLifeExperience, lifeExperienceTopics } from "./lifeStoryExperience";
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
