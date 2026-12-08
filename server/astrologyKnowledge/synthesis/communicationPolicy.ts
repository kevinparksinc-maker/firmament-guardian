import type { Message } from "../../_core/llm";

import { ASTROLOGER_DIRECTIVE } from "../../astrologerDirective";
export const CREATOR_MASTER_PROMPT = ASTROLOGER_DIRECTIVE;
export const TECHNICAL_COMMUNICATION_CONTRACT = "Preserve calculated chart scope, exact metadata IDs and response format. Use the Canon's symbolic indications, not fabricated facts.";
export const UNIVERSAL_COMMUNICATION_POLICY = CREATOR_MASTER_PROMPT;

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
