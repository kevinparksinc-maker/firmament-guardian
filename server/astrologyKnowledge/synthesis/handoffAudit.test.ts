import { describe, expect, it } from "vitest";
import { prepareVerifiedEvidence, verifyEvidenceInMessages, countEvidenceCopies } from "./handoffAudit";
import { decodeEvidence } from "./evidenceTransport";

describe("Canon handoff transport", () => {
  it("retains all findings and their distinct doctrine without truncation", () => {
    const findings = Array.from({length: 40}, (_, i) => ({id: "finding-" + i, meaning: "A distinct traditional meaning with repeated wording. " + i}));
    const packet = {snapshotId: "one-chart", findings};
    const prepared = prepareVerifiedEvidence(packet);
    const delivered = JSON.parse(prepared.wire);
    expect(prepared.encoding === "verified-lossless" ? decodeEvidence(delivered) : delivered).toEqual(packet);
    expect(verifyEvidenceInMessages(prepared.wire, [{role:"user", content: "Complete dossier:\n"+prepared.wire}])).toBe(true);
    expect(verifyEvidenceInMessages(prepared.wire, [{role:"user", content: prepared.wire.slice(0,-1)}])).toBe(false);
    expect(verifyEvidenceInMessages(prepared.wire, [{role:"system", content:prepared.wire}])).toBe(false);
    expect(countEvidenceCopies(prepared.wire,[{role:"user",content:prepared.wire+"\n"+prepared.wire}])).toBe(2);
    expect(countEvidenceCopies(prepared.wire,[{role:"user",content:prepared.wire},{role:"system",content:prepared.wire}])).toBe(1);
  });
});
