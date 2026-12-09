import {describe,expect,it} from "vitest";
import {auditCanonRetrieval} from "./canonRetrievalAudit";
import type {CanonRuleApplication} from "./types";
const row=(id:string,statement:string,links:string[]=["moon"]):CanonRuleApplication=>({canonEvidenceId:id,ruleId:"r",sourceId:"source",sourceTitle:"Source",technique:"test",subject:"Moon",statement,calculationEvidenceIds:links,confidence:"moderate"});
describe("Canon retrieved-row audit",()=>{
  it("distinguishes intact source text, conflicting duplicates, missing rows and invalid links",()=>{
    const a=row("a","distinct meaning"), b=row("b","another meaning");
    expect(auditCanonRetrieval([a,b],[a,b],["moon"]).exactRetentionPassed).toBe(true);
    const audit=auditCanonRetrieval([a,b,row("a","conflicting text")],[row("a","distinct meaning",["invented"])],["moon"]);
    expect(audit.missingIds).toEqual(["b"]);
    expect(audit.conflictingIds).toEqual(["a"]);
    expect(audit.invalidLinkIds).toEqual(["a"]);
    expect(audit.exactRetentionPassed).toBe(false);
  });
});
