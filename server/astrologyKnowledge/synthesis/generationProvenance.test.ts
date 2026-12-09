import { createHash } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { invokeLLM, type InvokeResult } from "../../_core/llm";
import { runInterpretation } from "./interpretationPipeline";
import { UNIVERSAL_COMMUNICATION_POLICY } from "./communicationPolicy";
import type { SynthesisResult } from "./types";

vi.mock("../../_core/llm", () => ({ invokeLLM: vi.fn() }));

const synthesis = { snapshotId: "test-snapshot" } as SynthesisResult;
const messages = [
  { role: "system", content: "Read the supplied evidence." },
  { role: "user", content: "Synthetic evidence packet." },
] as const;
const response: InvokeResult = {
  id: "response-1",
  created: 0,
  provider: "gemini",
  model: "test-model",
  choices: [
    { index: 0, message: { role: "assistant", content: "A reading." }, finish_reason: "stop" },
  ],
};

beforeEach(() => vi.mocked(invokeLLM).mockReset());

it("records the exact assembled prompt fingerprint and provider response metadata", async () => {
  vi.mocked(invokeLLM).mockResolvedValue(response);
  const result = await runInterpretation(
    "SOUL_JOURNEY",
    synthesis,
    { messages: [...messages], maxTokens: 8192 },
    "authoritative-packet"
  );
  const request = vi.mocked(invokeLLM).mock.calls[0][0];
  expect(request.messages[0]).toEqual({role:"system",content:UNIVERSAL_COMMUNICATION_POLICY});
  expect(request.messages[1]).toEqual(messages[1]);
  expect(request.messages[2].content).toContain(messages[0].content);
  expect(request.messages.filter(m=>m.role==="system")).toHaveLength(1);
  expect(result.provenance).toEqual({
    route: "SOUL_JOURNEY",
    evidenceLayout: "authoritative-packet",
    sourceSnapshotIds: ["test-snapshot"],
    messageCount: request.messages.length,
    promptChars: request.messages.reduce((sum, message) => sum + (typeof message.content === "string" ? message.content.length : JSON.stringify(message.content).length), 0),
    performance: expect.objectContaining({ preparationMs:expect.any(Number), providerMs:expect.any(Number), reviewMs:expect.any(Number), promptBytes:expect.any(Number) }),
    promptSha256: createHash("sha256").update(JSON.stringify(request.messages)).digest("hex"),
    requestedMaxOutputTokens: 8192,
    provider: "gemini",
    model: "test-model",
    responseId: "response-1",
    finishReason: "stop",
    fallbackUsed: false,
  });
});

it("rejects a cutoff instead of returning a completed trace", async () => {
  vi.mocked(invokeLLM).mockResolvedValue({
    ...response,
    choices: [{ ...response.choices[0], finish_reason: "max_tokens" }],
  });
  await expect(runInterpretation(
    "SOUL_JOURNEY", synthesis, { messages: [...messages] }, "authoritative-packet"
  )).rejects.toThrow("SOUL_JOURNEY_INCOMPLETE");
});

it.each(["supported", "missing", "out-of-scope"])("checks scoped review decisions: %s", async status => {
  vi.stubEnv("GENESIS_STRICT_REVIEW", "1");
  try {
    const chart = { ...synthesis, methodOutcomes: [
      { methodId: "timing", status: "interpreted", evidenceIds: ["id1"], findingJudgments: [] }
    ] } as unknown as SynthesisResult;
    const quote = "You take on extra duties before the next change at work.";
    const reply = (content: string) => ({ ...response, choices: [{ ...response.choices[0],
      message: { ...response.choices[0].message, content } }] });
    vi.mocked(invokeLLM).mockResolvedValueOnce(reply(quote)).mockResolvedValueOnce(reply(JSON.stringify({
      reviews: [{ layerId: "timing", status, quote, evidenceId: "id1", contribution: "Responsibility precedes the change at work." }]
    })));
    const result = runInterpretation("LIFE_STORY", chart, { messages: [...messages] }, "authoritative-packet");
    if (status === "supported") expect((await result).provenance?.semanticReview?.supported).toBe(1);
    else await expect(result).rejects.toThrow("SEMANTIC_REVIEW_FAILED");
  } finally { vi.unstubAllEnvs(); }
});
