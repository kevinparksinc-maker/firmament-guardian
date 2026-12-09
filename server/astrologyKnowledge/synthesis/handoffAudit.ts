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

export function countEvidenceCopies(wire: string, messages: readonly { role: string; content: unknown }[]) {
  if (!wire) return 0;
  let copies = 0;
  for (const m of messages) {
    if (m.role !== "user" || typeof m.content !== "string") continue;
    let offset = 0;
    while (true) {
      const index = m.content.indexOf(wire, offset);
      if (index < 0) break;
      copies++;
      offset = index + wire.length;
    }
  }
  return copies;
}
export function verifyEvidenceInMessages(wire: string, messages: readonly { role: string; content: unknown }[]) {
  return countEvidenceCopies(wire,messages) > 0;
}
