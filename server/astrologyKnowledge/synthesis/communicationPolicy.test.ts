import { describe, expect, it } from "vitest";
import type { Message } from "../../_core/llm";
import { UNIVERSAL_COMMUNICATION_POLICY, withUniversalCommunication } from "./communicationPolicy";

describe("universal communication policy", () => {
  it("preserves the route contract, original evidence, and current question", () => {
    const messages: Message[] = [
      { role: "system", content: "Return JSON using the specified schema." },
      { role: "user", content: '{"orb":0.42,"id":"witness-1"}' },
      { role: "assistant", content: "Previous answer." },
      { role: "user", content: "How does this show up at work?" },
    ];
    const result = withUniversalCommunication(messages);
    expect(result[0]).toEqual({ role: "system", content: UNIVERSAL_COMMUNICATION_POLICY });
    expect(result[1]).toMatchObject({ role: "user" });
    expect(result[2].content).toContain(messages[0].content);
    expect(result.filter(message => message.role === "system")).toHaveLength(1);
    expect(messages).toHaveLength(4);
    expect(result[1]).toBe(messages[1]);
    expect(result).toHaveLength(messages.length + 1);
    expect(result.at(-1)).toBe(messages[3]);
    expect(withUniversalCommunication(result)).toEqual(result);
  });

  it("adds a system instruction even without an existing system message", () => {
    const messages: Message[] = [{ role: "user", content: "Explain this." }];
    expect(withUniversalCommunication(messages)).toEqual([
      { role: "system", content: UNIVERSAL_COMMUNICATION_POLICY },
      ...messages,
    ]);
  });
});
