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
    expect(result).toEqual([{ ...messages[0], content: messages[0].content + "\n\n" + UNIVERSAL_COMMUNICATION_POLICY }, ...messages.slice(1)]);
    expect(messages).toHaveLength(4);
    expect(result[1]).toBe(messages[1]);
    expect(result).toHaveLength(messages.length);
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
