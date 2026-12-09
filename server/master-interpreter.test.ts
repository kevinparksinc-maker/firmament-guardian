import { ASTROLOGER_DIRECTIVE } from "./astrologerDirective";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({ invokeLLM: vi.fn() }));
vi.mock("./_core/llm", () => ({ invokeLLM: mocked.invokeLLM }));

import { askHost } from "./host";
import { followUp, generateChapter } from "./interpretation";
import { calculateChart, type ChartResult } from "./astronomy";
import {
  MASTER_INTERPRETER_PROMPT,
  FULL_SYNTHESIS_STYLE,
  DEEP_SYNTHESIS_METHOD,
  MINI_SYNTHESIS_STYLE,
  READING_BEHAVIOR_DIRECTIVE,
  buildAstrologyInterpreterSystem,
} from "./master-interpreter";

let chart: ChartResult;
beforeAll(async () => {
  chart = await calculateChart({
    location: "Dallas, Texas, USA", latitude: 32.7767, longitude: -96.797,
    timezone: "America/Chicago", date: "1986-11-20", time: "10:06",
    worldview: "agent", readingScope: "combined",
    transitLocation: "Las Vegas, Nevada, USA", transitLatitude: 36.1699,
    transitLongitude: -115.1398, transitTimezone: "America/Los_Angeles",
    transitDate: "2026-11-06", transitTime: "11:06",
  });
});

function systemPromptFromLastCall() {
  const request = mocked.invokeLLM.mock.calls.at(-1)?.[0] as { messages: Array<{ role: string; content: string }> };
  return request.messages.find(message => message.role === "system")?.content ?? "";
}

beforeEach(() => {
  mocked.invokeLLM.mockReset();
  mocked.invokeLLM.mockResolvedValue({
    choices: [{ message: { role: "assistant", content: "A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. A synthetic interpretation grounded in the supplied chart evidence. " } }],
  });
});

describe("Master Interpreter prompt coverage", () => {
  it("retains exactly one interpretation directive and the feature contract", () => {
    for (const alias of [MASTER_INTERPRETER_PROMPT, FULL_SYNTHESIS_STYLE, MINI_SYNTHESIS_STYLE, READING_BEHAVIOR_DIRECTIVE]) expect(alias).toBe(ASTROLOGER_DIRECTIVE);
    expect(DEEP_SYNTHESIS_METHOD).toBe("");
    expect(ASTROLOGER_DIRECTIVE).toContain("GENESIS SYNTHESIS PROTOCOL");
    expect(ASTROLOGER_DIRECTIVE).toContain("every applicable finding");
    expect(ASTROLOGER_DIRECTIVE).toContain("Use astrological names and mechanisms naturally");
    expect(ASTROLOGER_DIRECTIVE).toContain("Do not predict diagnoses");
    expect(buildAstrologyInterpreterSystem(MINI_SYNTHESIS_STYLE, FULL_SYNTHESIS_STYLE, "fixture domain instruction")).toBe(ASTROLOGER_DIRECTIVE+"\n\nfixture domain instruction");
  });

  it("writes chapters from a distilled prompt, the evidence sheet, and the reading plan", async () => {
    const analysis = JSON.stringify({
      threads: [{ title: "Test thread", insight: "A synthetic insight.", evidence: ["Sun — Aries 1°"], chapters: ["identity"] }],
      tensions: [],
      chapters: { identity: { angle: "A synthetic angle.", evidence: ["Sun — Aries 1°"] } },
    });
    await generateChapter(chart, "natal", "synthetic chart intelligence", "identity", [], analysis);
    const request = mocked.invokeLLM.mock.calls.at(-1)?.[0] as { messages: Array<{ role: string; content: string }> };
    const system = systemPromptFromLastCall();
    const user = request.messages.find(message => message.role === "user")?.content ?? "";
    expect(system).toContain(MASTER_INTERPRETER_PROMPT);
    expect(system).not.toContain("What this means for you");
    expect(user).toContain("READING PLAN (decided after reading the whole chart; follow it)");
    expect(request.messages.filter(m=>m.role==="system")).toHaveLength(1);
    expect(user).toContain("CHART EVIDENCE SHEET");
    expect(user).toContain("READING PLAN");
    expect(user).toContain("Test thread");
  });

  it("attaches the Master Interpreter to chart-anchored interpretive follow-ups", async () => {
    await followUp(chart, { intelligence: "synthetic", reading: "synthetic" }, [], "What does this pattern mean?", "combined");
    expect(systemPromptFromLastCall()).toContain(MASTER_INTERPRETER_PROMPT);
  });

  it("attaches the Master Interpreter to model-backed Host responses", async () => {
    await askHost([], "What might a supplied Saturn placement mean in relationships?");
    expect(systemPromptFromLastCall()).toContain(MASTER_INTERPRETER_PROMPT);
    expect(systemPromptFromLastCall()).toBe(ASTROLOGER_DIRECTIVE);
    const request = mocked.invokeLLM.mock.calls.at(-1)?.[0];
    expect(request.messages.some((m:{role:string;content:string})=>m.role==="user" && m.content.includes("Feature scope: answer the user’s actual question"))).toBe(true);
  });
});
