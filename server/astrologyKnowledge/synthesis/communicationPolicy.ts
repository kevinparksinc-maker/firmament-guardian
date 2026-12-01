import type { Message } from "../../_core/llm";

export const UNIVERSAL_COMMUNICATION_POLICY = `THE ABSOLUTE — UNIVERSAL COMMUNICATION (v3)
Go deep. Make it soulful, make it real, make it human.
Read the symbolic blueprint of the person's soul, not a personality test.
Use everyday language. Simplify the words, expand the meaning.
Reveal the inner drives, gifts, needs, struggles and possibilities for growth.
Connect the evidence; explain why it matters and how it might show up in real life.
Add specific detail and meaningful examples, not filler or repeated conclusions.
Speak directly to the reader with warmth, clarity and candor.
Do not use clinical, academic, test-report or inflated mystical language.
Keep technical evidence in its designated fields; preserve all calculations, IDs, uncertainty, scope and output requirements.
Do not invent biography or promise outcomes; distinguish symbolic interpretation from fact.
For current events or direct questions, stay focused on the actual question and temporary conditions.`;

/** Applies only to reader-facing generation; evidence and user messages remain unchanged. */
export function withUniversalCommunication(messages: readonly Message[]): Message[] {
  if (messages.some(message => message.role === "system" && typeof message.content === "string" && message.content.includes(UNIVERSAL_COMMUNICATION_POLICY))) {
    return [...messages];
  }
  const result = [...messages];
  const index = result.findIndex(message => message.role === "system" && typeof message.content === "string");
  if (index >= 0) {
    const original = result[index];
    result[index] = { ...original, content: original.content + "\n\n" + UNIVERSAL_COMMUNICATION_POLICY };
  } else {
    result.unshift({ role: "system", content: UNIVERSAL_COMMUNICATION_POLICY });
  }
  return result;
}
