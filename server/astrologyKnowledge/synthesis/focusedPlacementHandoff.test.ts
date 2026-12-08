import { beforeEach, expect, it, vi } from "vitest";
import { invokeLLM } from "../../_core/llm";
import { decodeEvidence } from "./evidenceTransport";
import { runInterpretation } from "./interpretationPipeline";
import type { SynthesisResult } from "./types";
vi.mock("../../_core/llm", () => ({
  invokeLLM: vi.fn(async () => ({ choices: [{ message: { content: "reading" }, finish_reason: "stop" }] })),
}));
beforeEach(() => vi.mocked(invokeLLM).mockClear());
function fixture(bodies: string[]) {
  const findingJudgments = bodies.map((subject, i) => ({
    id: "j" + i, subject, domain: "identity", valence: "neutral", strength: "moderate",
    judgment: "Detailed finding for " + subject, mechanism: "Calculated placement",
    evidenceIds: ["e" + i], rules: [],
  }));
  const calculatedFindings = findingJudgments.map((f,i) => ({
    evidenceId: f.evidenceIds[0], label: i === 3 ? "Moon reception" : f.subject + " placement", calculatedValue: f.judgment,
  }));
  const canonApplications = bodies.map((subject,i) => ({
    canonEvidenceId: "c"+i, ruleId: "r"+i, sourceId: "test", sourceTitle: "test", technique: "placements",
    subject, statement: "Distinct Canon doctrine for " + subject, calculationEvidenceIds: ["e"+i], confidence: "reference-only",
  }));
  const synthesis = {
    snapshotId: "contact-snapshot", mode: "natal",
    canonApplications, themes: [], contradictionsAndTensions: [],
    methodOutcomes: [{
      methodId: "placements", methodName: "Placements", tradition: "western", chartScope: "natal",
      status: "interpreted", frame: "agent", evidenceIds: calculatedFindings.map(f=>f.evidenceId),
      findingJudgments, calculatedFindings, strengthAndLimitations: [], canonApplications,
    }, {
      methodId: "fixed-stars-royal-watchers", methodName: "Fixed Stars", tradition: "babylonian", chartScope: "natal",
      status: "no-result", frame: "god", evidenceIds: [], findingJudgments: [], calculatedFindings: [], canonApplications: [], strengthAndLimitations: [],
    }],
    sourceSnapshot: { methodExecutionLedger: [
      { id: "placements", name: "Placements", status: "computed-with-result", tradition: "western", frame: "agent", evidenceIds: calculatedFindings.map(f=>f.evidenceId), results: calculatedFindings, prerequisites: [], sourceIds: [], technique: "placements" },
      { id: "fixed-stars-royal-watchers", name: "Fixed Stars", status: "computed-no-result", tradition: "babylonian", frame: "god", evidenceIds: [], results: [], prerequisites: [], sourceIds: [], technique: "fixed-stars" },
    ] },
  } as unknown as SynthesisResult;
  return synthesis;
}
async function packetFor(synthesis: SynthesisResult, focus: string) {
  await runInterpretation("FOCUSED_MINI", synthesis, {
    messages: [{ role: "user", content: focus }],
  }, { focusedPlacement: focus });
  const content = vi.mocked(invokeLLM).mock.calls.at(-1)![0].messages.map(m=>m.content).find(
    v=>typeof v === "string" && v.startsWith("FOCUSED PLACEMENT DOSSIER"));
  if (typeof content !== "string") throw new Error("Missing focus dossier");
  const [packet] = decodeEvidence(JSON.parse(content.slice(content.indexOf("\n") + 1))) as Array<{
    coverage: { methodsIncluded: number; omittedFindings: number; truncated: boolean };
    methods: Array<[string,string,string,string,string,string,unknown,unknown,Array<[string]>]>;
    calculations: Array<[string,string,unknown,string[]]>;
    canon: Array<[string]>;
    focusFindingIds: string[];
    focusEvidenceIds: string[];
    canonWorkOrder: { allMethodsAccountedFor: boolean; allCanonRowsAccountedFor: boolean; allComputedMethodsInterpreted: boolean };
  }>;
  return packet;
}
it("keeps every finding and Canon row, including indirect Moon reception and unrelated context", async () => {
  const packet = await packetFor(fixture(["Moon","Moon","Moon","Relationship","Mars"]), "Moon");
  expect(packet.methods[0][8].map(f=>f[0])).toEqual(["j0","j1","j2","j3","j4"]);
  expect(packet.calculations[0][3]).toEqual(["e0","e1","e2","e3","e4"]);
  expect(packet.canon.map(r=>r[0])).toEqual(["c0","c1","c2","c3","c4"]);
  expect(packet.focusFindingIds).toEqual(["j0","j1","j2","j3"]);
  expect(packet.coverage).toMatchObject({ methodsIncluded:2, omittedFindings:0, truncated:false });
  expect(packet.canonWorkOrder).toMatchObject({ allMethodsAccountedFor:true, allCanonRowsAccountedFor:true, allComputedMethodsInterpreted:true });
});
it("prioritizes both actors without removing the third or the empty method", async () => {
  const packet = await packetFor(fixture(["Moon","Mercury","Mars"]), "Moon|Mercury");
  expect(packet.focusFindingIds).toEqual(["j0","j1"]);
  expect(packet.methods.map(m=>m[0])).toEqual(["placements","fixed-stars-royal-watchers"]);
  expect(packet.methods[0][8].map(f=>f[0])).toEqual(["j0","j1","j2"]);
  expect(packet.canon.map(r=>r[0])).toEqual(["c0","c1","c2"]);
  expect(packet.coverage.omittedFindings).toBe(0);
});
