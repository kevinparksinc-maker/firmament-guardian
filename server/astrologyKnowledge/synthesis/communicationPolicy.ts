import type { Message } from "../../_core/llm";
import { ASTROLOGER_DIRECTIVE } from "../../astrologerDirective";
export const CREATOR_MASTER_PROMPT = ASTROLOGER_DIRECTIVE;
export const TECHNICAL_COMMUNICATION_CONTRACT = "Preserve calculated chart scope, exact metadata IDs and response format. Use the Canon's symbolic indications, not fabricated facts.";
export const UNIVERSAL_COMMUNICATION_POLICY = CREATOR_MASTER_PROMPT;

/** Preserve original user/assistant evidence ordering and byte content.
 * The sole system instruction is Genesis; route-specific context is separate request data.
 */
export function withUniversalCommunication(messages: readonly Message[]): Message[] {
  const original = messages.filter(m => m.role !== "system");
  const context: Message[] = [];
  for (const message of messages) {
    if (message.role !== "system") continue;
    if (typeof message.content === "string") {
      const content = message.content.split(CREATOR_MASTER_PROMPT).join("").trim();
      if (content) context.push({role:"user",content:"Feature scope, evidence context and response contract (Genesis remains authoritative):\n"+content});
    } else context.push({...message,role:"user"});
  }
  const result: Message[] = [{role:"system",content:CREATOR_MASTER_PROMPT}, ...original];
  if (context.length) {
    const firstUser = result.findIndex(m => m.role === "user");
    result.splice(firstUser < 0 ? result.length : firstUser + 1,0,...context);
  }
  return result;
}
