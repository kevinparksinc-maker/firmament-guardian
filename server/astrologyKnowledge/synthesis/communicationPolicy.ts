import type { Message } from "../../_core/llm";
import { ASTROLOGER_DIRECTIVE } from "../../astrologerDirective";
export const CREATOR_MASTER_PROMPT = ASTROLOGER_DIRECTIVE;
export const TECHNICAL_COMMUNICATION_CONTRACT = "Preserve calculated chart scope, exact metadata IDs and response format. Use the Canon's symbolic indications, not fabricated facts.";
export const UNIVERSAL_COMMUNICATION_POLICY = CREATOR_MASTER_PROMPT;

/** One authoritative interpretation instruction. Route scope, schemas and chart
 * context are request data, not additional system-level interpretation voices.
 * Preserve non-system conversation messages verbatim; remove duplicate master text.
 */
export function withUniversalCommunication(messages: readonly Message[]): Message[] {
  const result: Message[] = [{ role: "system", content: CREATOR_MASTER_PROMPT }];
  for (const message of messages) {
    if (message.role !== "system") {
      result.push(message);
      continue;
    }
    if (typeof message.content === "string") {
      const context = message.content.split(CREATOR_MASTER_PROMPT).join("").trim();
      if (context) result.push({ role: "user", content: "Feature scope, evidence context and response contract (the master interpretation directive remains authoritative):\n" + context });
    } else {
      result.push({ ...message, role: "user" });
    }
  }
  return result;
}
