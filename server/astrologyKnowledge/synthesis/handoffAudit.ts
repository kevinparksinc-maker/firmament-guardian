import { createHash } from "node:crypto";
import { decodeEvidence, encodeEvidence } from "./evidenceTransport";

/** Verify transport locally; do not assume an LLM understands shared references. */
export function prepareVerifiedEvidence(value: unknown) {
  const original = JSON.stringify(value);
  const encoded = encodeEvidence(value);
  const lossless = JSON.stringify(decodeEvidence(encoded)) === original;
  const wire = lossless ? JSON.stringify(encoded) : original;
  return { wire, encoding: lossless ? "verified-lossless" as const : "plain-json-fallback" as const,
    sha256: createHash("sha256").update(wire).digest("hex"), bytes: Buffer.byteLength(wire, "utf8") };
}

export function verifyEvidenceInMessages(wire: string, messages: readonly { role: string; content: unknown }[]) {
  return messages.some(m => m.role === "user" && typeof m.content === "string" && m.content.includes(wire));
}
