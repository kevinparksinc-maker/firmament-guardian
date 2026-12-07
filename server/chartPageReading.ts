import { readingProse } from "../shared/readingProse";
import { createHash } from "node:crypto";
import {
  placementRows,
  placementMiniIdentity,
} from "../shared/placementMiniReadings";
import { z } from "zod";
import type { ChartResult } from "./astronomy";
import {
  runInterpretation,
  interpretationText,
  parseLlmJsonObject,
} from "./astrologyKnowledge/synthesis/interpretationPipeline";
import { buildAstrologyInterpreterSystem } from "./master-interpreter";
import {
  synthesizeChartForReading,
  synthesizeMasterSnapshot,
} from "./astrologyKnowledge/synthesis/readingBridge";
import { retrievePlacementDossier } from "./astrologyKnowledge/canon/retriever";
import type { SynthesisResult } from "./astrologyKnowledge/synthesis/types";
import { buildPlanetPersonaMatrix } from "../shared/planetPersonaMatrix";
import { chineseMansionAtLongitude } from "../shared/lunar-mansion-framework";
import { scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";

export const PLACEMENT_PROMPT_VERSION = "v4-synthesis-integrated";

export const CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION = buildAstrologyInterpreterSystem(
  `Write only the requested placement readings in candid, sharp, warm, soul-reaching second-person prose ("you / your") so the reader feels heard, seen, and known. This is a CHART-ONLY surface with NO user message — OMIT the "Speak the Unspoken" conversational layer completely and NEVER echo prompt phrases like "naming the unspoken", "the unspoken", or "surface-level".
Return JSON {"placements":[{"name":"Sun","stackedWitnesses":["..."],"killedGenericDrafts":["..."],"controllingThesis":"...","evidenceIds":["..."],"layerIds":["..."],"paragraph":"..."}]}.
EXECUTION ORDER (MANDATORY — FOLLOW THIS EXACT SEQUENCE IN EVERY OBJECT):
1. "stackedWitnesses": List 3–5 materially DISTINCT calculated witnesses from this placement's packet (e.g., exact sign/house/rulership + exact aspect + dignity/sovereignty/Shadbala + Nakshatra/Manzil/decan) and state HOW they reinforce or contradict each other. Technical astrology names ARE allowed inside "stackedWitnesses" (it goes only to the Evidence drawer).
2. "killedGenericDrafts": Write 2 generic horoscope claims someone might lazily write for this sign/house (e.g., "A sharp, probing mind that is never satisfied with surface-level information") and mark each KILLED because it could describe thousands of people. NEVER reuse their wording or frame in "paragraph".
3. "controllingThesis": Write ONE razor-sharp, soul-reaching human conclusion born strictly from the INTERSECTION or COLLISION of your "stackedWitnesses" (zero astrology jargon).
4. "evidenceIds" and "layerIds": Copy EVERY verbatim ID from this placement's "requiredEvidenceIds" into "evidenceIds" and EVERY verbatim ID from "requiredLayerIds" into "layerIds", plus any additional verbatim "evidenceIds" / "methodId" from THIS placement's own "methods" array that you stacked. NEVER copy IDs from the attached background full-chart dossier or invent any ID.
5. "paragraph": Write one rich, flowing paragraph of 95–145 words (max 175 words) built directly from "controllingThesis" and the lived tension/consequence of "stackedWitnesses".
   - Write in clear, grounded, everyday spoken English that anyone from any walk of life understands on the first read — NO big academic words, NO therapy jargon, NO Sanskrit terms, and NO stiff essay talk.
   - Lead immediately with the real-life pattern—paint a recognizable everyday moment (at work, with money, with family, in love, or under stress), show what you quietly carry, what real gift people lean on you for, and what it costs you when you push it too far.
   - End on one sharp, honest final sentence—no wrap-up, no generic praise, no coaching.
   - Keep all astrology terminology out of "paragraph" and "controllingThesis": never name planets, zodiac signs, houses, degrees, aspects, lunar mansions or stations, bounds, faces, or Lots in reader-facing text. Put all technical names strictly inside "stackedWitnesses", "evidenceIds", and "layerIds".
   - Treat any catalog lines strictly as raw signals—never copy stock phrases. Never use bullet points, headings, boilerplate openings, stock transitions, generic encouragement, recap endings, or invented events/diagnoses/motives.`
);

const summarySchema = z.object({
  placements: z.array(
    z.object({
      name: z.string(),
      stackedWitnesses: z.array(z.string().min(4)).optional(),
      killedGenericDrafts: z.array(z.string().min(4)).optional(),
      controllingThesis: z.string().optional(),
      paragraph: z
        .string()
        .transform(readingProse)
        .pipe(z.string().min(120).max(1600)),
      evidenceIds: z.array(z.string()).min(2),
      layerIds: z.array(z.string()).min(2),
    })
  ),
});
type Fact = { id: string; layerId: string; value: unknown };

/** Select planet-specific findings once; never ship the 575k-character life-story context. */
export function buildPlacementPackets(
  chart: ChartResult,
  synthesis: SynthesisResult
) {
  const sun = chart.movingBodies.find(p => p.name === "Sun");
  const personaMatrix = buildPlanetPersonaMatrix(chart);
  return placementRows(chart).map(row => {
    const dossier = retrievePlacementDossier(
      row,
      chart,
      Boolean(sun && sun.house >= 7)
    );
    const escaped = row.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const bodyMatch = new RegExp(`(^|[^A-Za-z])${escaped}([^A-Za-z]|$)`, "i");
    const slug = row.name.toLowerCase().replace(/\s+/g, "-");
    const facts: Fact[] = [
      {
        id: `planet-${slug}`,
        layerId: "western-planets-and-signs",
        value: {
          display: row.display,
          longitude: row.longitude,
          house: row.house,
          godHouse: row.godHouse,
          agentHouse: row.agentHouse,
          retrograde: row.retrograde,
        },
      },
    ];
    const judgments = synthesis.methodOutcomes
      .filter(
        o => o.status === "interpreted" && !o.methodId.startsWith("transit:")
      )
      .flatMap(outcome =>
        outcome.findingJudgments
          .filter(
            f =>
              (!outcome.methodId.includes("dasha-and-ashtakavarga") ||
                f.subject.startsWith("SAV ")) &&
              (bodyMatch.test(f.subject) ||
                f.evidenceIds.some(
                  id => id.includes(`-${slug}-`) || id.endsWith(`-${slug}`)
                ) ||
                f.subject === `House ${row.agentHouse ?? row.house}` ||
                f.subject === `SAV ${row.display.split(" ")[0]}`)
          )
          .map(f => ({
            findingId: f.id,
            methodId: outcome.methodId,
            frame: f.frame ?? outcome.frame,
            judgment: f.judgment,
            mechanism: f.mechanism,
            evidenceIds: f.evidenceIds,
            sources: Array.from(new Set(f.rules.map(r => r.sourceTitle))),
            limitation: f.limitation,
          }))
      );
    if (!judgments.length)
      throw new Error(`PLACEMENT_JUDGMENTS_MISSING: ${row.name}`);
    for (const j of judgments)
      for (const id of j.evidenceIds) {
        if (!facts.some(f => f.id === id && f.layerId === j.methodId))
          facts.push({
            id,
            layerId: j.methodId,
            value: {
              judgment: j.judgment,
              mechanism: j.mechanism,
              frame: j.frame,
              sources: j.sources,
              limitation: j.limitation,
            },
          });
      }
    const persona = personaMatrix.find(p => p.planet === row.name);
    return {
      name: row.name,
      placementEvidenceId: `planet-${slug}`,
      facts,
      judgments,
      persona,
      canon: {
        nakshatra: dossier.nakshatraRecord,
        manzil: dossier.manzilRecord,
        decan: dossier.decanRecord
          ? {
              number: dossier.decanRecord.decanNumber,
              elementalFamilyRuler: dossier.decanRecord.triplicitySubRuler,
            }
          : null,
      },
    };
  });
}

/** Retain every relevant judgment once; repeated doctrine is interned losslessly. */
export function packPlacementMiniPrompt(
  packets: ReturnType<typeof buildPlacementPackets>
) {
  const unique = Array.from(
    new Map(
      packets.flatMap(p => p.judgments).map(j => [j.findingId, j])
    ).values()
  );
  const split = (text: string) => text.split(/(?<=[.!?;:]|\s→|\s·)(?=\s)/);
  const counts = new Map<string, number>();
  for (const j of unique)
    for (const part of split(j.judgment))
      counts.set(part, (counts.get(part) ?? 0) + 1);
  const maxReferenceLength = String(counts.size).length;
  const textTable = Array.from(counts)
    .filter(([part, count]) => {
      const literalLength = JSON.stringify(part).length;
      return (count - 1) * literalLength > count * (maxReferenceLength + 1) + 4;
    })
    .map(([part]) => part);
  const textIndex = new Map(textTable.map((part, i) => [part, i]));
  const encodeJudgment = (text: string): Array<string | number> => {
    const encoded: Array<string | number> = [];
    for (const part of split(text)) {
      const ref = textIndex.get(part);
      if (ref !== undefined) {
        encoded.push(ref);
      } else if (
        encoded.length > 0 &&
        typeof encoded[encoded.length - 1] === "string"
      ) {
        encoded[encoded.length - 1] = `${encoded[encoded.length - 1]}${part}`;
      } else {
        encoded.push(part);
      }
    }
    return encoded;
  };
  const sources = Array.from(new Set(unique.flatMap(j => j.sources)));
  const methods = Array.from(new Set(unique.map(j => j.methodId)));
  const frames = Array.from(new Set(unique.map(j => j.frame)));
  const limitations = Array.from(
    new Set(unique.map(j => j.limitation).filter((l): l is string => Boolean(l)))
  );
  const methodIndex = new Map(methods.map((m, i) => [m, i]));
  const frameIndex = new Map(frames.map((f, i) => [f, i]));
  const limitationIndex = new Map(limitations.map((l, i) => [l, i]));
  const findingIndex = new Map(unique.map((j, i) => [j.findingId, i]));
  return {
    textTable,
    sources,
    methods,
    frames,
    limitations,
    findingColumns: [
      "judgmentParts",
      "methodRef",
      "evidenceIds",
      "frameRef",
      "sourceRefs",
      "limitationRef",
    ],
    findings: unique.map(j => [
      encodeJudgment(j.judgment),
      methodIndex.get(j.methodId)!,
      j.evidenceIds,
      frameIndex.get(j.frame)!,
      j.sources.map(s => sources.indexOf(s)),
      j.limitation ? limitationIndex.get(j.limitation)! : null,
    ]),
    placements: packets.map(p => ({
      name: p.name,
      position: p.facts[0].value,
      placementEvidenceId: p.placementEvidenceId,
      facts: p.facts.map(f => ({ id: f.id, layerId: f.layerId })),
      findingRefs: p.judgments.map(j => findingIndex.get(j.findingId)),
    })),
  };
}

export const MINI_REQUEST_CHAR_LIMIT = 56000;
/** Rich witness packet per placement: keeps stacked distinct witnesses (persona, canon, multi-finding methods) while respecting request budgets. */
export function boundedPlacementPacket(
  packets: ReturnType<typeof buildPlacementPackets>,
  limit = 260
) {
  return packets.map(p => {
    const methods = Array.from(new Set(p.judgments.map(j => j.methodId)));
    const witnessProfile = {
      sovereigntyTier: p.persona?.sovereigntyTier ?? null,
      shadbalaStatus: p.persona?.shadbalaStatus ?? null,
      houseSupportTier: p.persona?.houseSupportTier ?? null,
      activeAspects: p.persona?.activeAspects?.slice(0, 5) ?? [],
      chaldeanFaceRuler: p.persona?.chaldeanFaceRuler ?? null,
      decanSubRuler: p.canon.decan?.elementalFamilyRuler ?? p.persona?.decanSubRuler ?? null,
      boundsEgyptian: p.persona?.boundsEgyptian ?? null,
      nakshatra: p.canon.nakshatra
        ? {
            name: p.canon.nakshatra.name,
            deity: p.canon.nakshatra.deity,
            shakti: p.canon.nakshatra.shakti,
          }
        : null,
      manzil: p.canon.manzil ? { name: p.canon.manzil.name } : null,
      chineseXiu: (() => {
        const pos = p.facts[0]?.value as { longitude?: number } | undefined;
        if (!pos || !Number.isFinite(pos.longitude)) return null;
        const projected = chineseMansionAtLongitude(pos.longitude!);
        return {
          mansion: projected.mansion,
          determinativeStar: projected.determinativeStar,
          note: "Custom proportional projection (Jiǎo/Spica 180°, counterclockwise; non-historical symbolic reflection)",
        };
      })(),
    };
    const requiredLayerIds = [
      "western-planets-and-signs",
      "vedic-nakshatras-and-padas",
      "arabic-lunar-manazil",
      "elemental-decans",
    ].filter(id => id === "western-planets-and-signs" || methods.includes(id));
    const requiredEvidenceIds = [
      p.placementEvidenceId,
      ...["vedic-nakshatras-and-padas", "arabic-lunar-manazil", "elemental-decans"]
        .map(layer => p.facts.find(f => f.layerId === layer)?.id)
        .filter((id): id is string => Boolean(id)),
    ];
    return {
      name: p.name,
      position: p.facts[0].value,
      placementEvidenceId: p.placementEvidenceId,
      requiredLayerIds,
      requiredEvidenceIds,
      witnessProfile,
      methods: methods.map(methodId => {
        const matching = p.judgments.filter(j => j.methodId === methodId);
        const prioritized = [
          ...matching.filter(j => j.mechanism.includes(p.name)),
          ...matching.filter(j => !j.mechanism.includes(p.name)),
        ];
        const maxKeep =
          methodId.includes("aspect") || methodId.includes("dignit") || methodId.includes("rulership")
            ? 3
            : 2;
        const selectedGroup = prioritized.slice(0, maxKeep);
        const selected = selectedGroup[0];
        const combinedJudgment = selectedGroup
          .map(item =>
            item.judgment.length <= limit
              ? item.judgment
              : item.judgment.slice(0, limit) + "…"
          )
          .join(" | ");
        const evidenceIds = Array.from(
          new Set(selectedGroup.flatMap(item => item.evidenceIds.slice(0, 2)))
        ).slice(0, 4);
        return {
          methodId,
          judgment: combinedJudgment,
          evidenceIds,
          limitation: selected.limitation,
        };
      }),
    };
  });
}

export function validatePlacementSummaries(
  value: unknown,
  packets: ReturnType<typeof buildPlacementPackets>
) {
  const result = summarySchema.parse(value);
  const expected = new Map(packets.map(p => [p.name, p]));
  if (
    result.placements.length !== expected.size ||
    new Set(result.placements.map(p => p.name)).size !== expected.size
  ) {
    throw new Error(
      "PLACEMENT_SUMMARY_INCOMPLETE: A paragraph is required for each displayed planet."
    );
  }
  for (const placement of result.placements) {
    const packet = expected.get(placement.name);
    if (!packet)
      throw new Error("PLACEMENT_SUMMARY_UNGROUNDED: Unknown planet.");
    const ids = new Set(packet.facts.map(f => f.id));
    const layers = new Set(packet.facts.map(f => f.layerId));
    if (
      placement.evidenceIds.some(id => !ids.has(id)) ||
      placement.layerIds.some(id => !layers.has(id))
    ) {
      throw new Error(
        `PLACEMENT_SUMMARY_UNGROUNDED: ${placement.name} cites unavailable evidence.`
      );
    }
    if (
      placement.paragraph.trim().split(/\s+/).length > 175 ||
      /\n\s*\n/.test(placement.paragraph)
    ) {
      throw new Error(
        `PLACEMENT_SUMMARY_TOO_LONG: ${placement.name} must fit one short paragraph.`
      );
    }
    // Sign/house boilerplate alone cannot pass as a synthesized placement paragraph.
    for (const layer of [
      "vedic-nakshatras-and-padas",
      "arabic-lunar-manazil",
      "elemental-decans",
    ]) {
      if (
        layers.has(layer) &&
        (!placement.layerIds.includes(layer) ||
          !packet.facts.some(
            f => f.layerId === layer && placement.evidenceIds.includes(f.id)
          ))
      ) {
        throw new Error(
          `PLACEMENT_SUMMARY_SHALLOW: ${placement.name} omits its calculated mansion layers.`
        );
      }
    }
    if (!placement.evidenceIds.includes(packet.placementEvidenceId)) {
      throw new Error(
        `PLACEMENT_SUMMARY_UNGROUNDED: ${placement.name} lacks its own placement.`
      );
    }
  }
  return result;
}

const placementCache = new Map<
  string,
  {
    expiresAt: number;
    promise: Promise<ChartPageReading>;
  }
>();

export type ChartPageReading = {
  snapshotId: string;
  dominantConclusion: string;
  methodOutcomes: SynthesisResult["methodOutcomes"];
  themes: SynthesisResult["themes"];
  methodLedgerSummary: SynthesisResult["methodLedgerSummary"];
  qualityAudit: SynthesisResult["qualityAudit"];
  diagnostics?: {
    totalDurationMs: number;
    nvidiaDurationMs?: number;
    executionPath: "ai_generation" | "deterministic_fallback";
    payloadSizeBytes: number;
    errorReason?: string;
    timestamp: string;
  };
  placements: Array<
    Omit<z.infer<typeof summarySchema>["placements"][number], "killedGenericDrafts"> & {
      evidence: Fact[];
    }
  >;
};

export async function buildChartPageReading(
  chart: ChartResult,
  mode: "natal" | "transit" | "combined",
  names: string[] = ["Sun", "Moon"]
): Promise<ChartPageReading> {
  const verified = await synthesizeChartForReading(
    chart,
    mode === "transit" ? "combined" : mode,
    "Compact individual placement card summaries"
  );
  const event = verified.snapshot.transit?.framework;
  if (mode === "transit" && !event)
    throw new Error("TRANSIT_FRAMEWORK_MISSING: Refresh the event chart.");
  const { synthesis, canonicalChart } =
    mode === "transit"
      ? await synthesizeMasterSnapshot(
          event!,
          "natal",
          "Compact event placement card summaries"
        )
      : verified;
  if (!names.length || names.length > 2 || new Set(names).size !== names.length)
    throw new Error("PLACEMENT_MINI_SCOPE: Request one or two placements.");
  const allPackets = buildPlacementPackets(canonicalChart, synthesis);
  const packets = names.map(name => {
    const packet = allPackets.find(p => p.name === name);
    if (!packet)
      throw new Error(`PLACEMENT_MINI_SCOPE: Unknown placement ${name}`);
    return packet;
  });
  const key = createHash("sha256")
    .update(
      PLACEMENT_PROMPT_VERSION +
        ":" +
        placementMiniIdentity(chart, mode === "transit" ? "transit" : "natal") +
        JSON.stringify([mode, synthesis.snapshotId, names])
    )
    .digest("hex");
  const cached = placementCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = generatePlacementParagraphs(packets, synthesis);
  placementCache.set(key, { expiresAt: Date.now() + 30 * 60_000, promise });
  while (placementCache.size > 32)
    placementCache.delete(placementCache.keys().next().value!);
  try {
    return await promise;
  } catch (error) {
    if (placementCache.get(key)?.promise === promise)
      placementCache.delete(key);
    throw error;
  }
}

async function generatePlacementParagraphs(
  packets: ReturnType<typeof buildPlacementPackets>,
  synthesis: SynthesisResult
): Promise<ChartPageReading> {
  const instruction = CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION;
  const requestFor = (limit: number) => ({
    max_tokens: 2000,
    // Keep comfortably under Render reverse proxy gateway timeouts (which abort at 60s-100s).
    timeoutMs: 45_000,
    response_format: {
      type: "json_schema" as const,
      json_schema: {
        name: "placement_minis",
        strict: true,
        schema: {
          type: "object",
          properties: {
            placements: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string", enum: packets.map(p => p.name) },
                  stackedWitnesses: {
                    type: "array",
                    items: { type: "string" },
                  },
                  killedGenericDrafts: {
                    type: "array",
                    items: { type: "string" },
                  },
                  controllingThesis: { type: "string" },
                  evidenceIds: { type: "array", items: { type: "string" } },
                  layerIds: { type: "array", items: { type: "string" } },
                  paragraph: { type: "string" },
                },
                required: [
                  "name",
                  "stackedWitnesses",
                  "killedGenericDrafts",
                  "controllingThesis",
                  "evidenceIds",
                  "layerIds",
                  "paragraph",
                ],
                additionalProperties: false,
              },
            },
          },
          required: ["placements"],
          additionalProperties: false,
        },
      },
    },
    messages: [
      { role: "system" as const, content: instruction },
      {
        role: "user" as const,
        content: JSON.stringify({
          chartScope: synthesis.methodOutcomes[0]?.chartScope,
          placements: boundedPlacementPacket(packets, limit),
        }),
      },
    ],
  });
  // Retain all method IDs/evidence while tightening individual excerpts when
  // new Canon layers increase the packet. Split only if even minimum excerpts
  // cannot fit; never silently remove a method or invent substitute judgments.
  let request = requestFor(600);
  for (const excerptLimit of [400, 260, 180, 140, 110, 85, 60]) {
    if (JSON.stringify(request.messages).length <= MINI_REQUEST_CHAR_LIMIT) break;
    request = requestFor(excerptLimit);
  }
  if (
    JSON.stringify(request.messages).length > MINI_REQUEST_CHAR_LIMIT &&
    packets.length > 1
  ) {
    const first = await generatePlacementParagraphs([packets[0]], synthesis);
    const second = await generatePlacementParagraphs([packets[1]], synthesis);
    return {
      snapshotId: synthesis.snapshotId,
      dominantConclusion: synthesis.dominantConclusion,
      methodOutcomes: synthesis.methodOutcomes,
      themes: synthesis.themes,
      methodLedgerSummary: synthesis.methodLedgerSummary,
      qualityAudit: synthesis.qualityAudit,
      placements: [...first.placements, ...second.placements],
    };
  }
  if (JSON.stringify(request.messages).length > MINI_REQUEST_CHAR_LIMIT)
    throw new Error(
      "PLACEMENT_MINI_BUDGET: This placement exceeds the compact request budget."
    );
  const normalizeRawPlacements = (rawInput: unknown) => {
    const rawObj: { placements?: Array<Record<string, unknown>> } = Array.isArray(rawInput)
      ? { placements: rawInput as Array<Record<string, unknown>> }
      : ((rawInput ?? {}) as { placements?: Array<Record<string, unknown>> });
    if (rawObj && Array.isArray(rawObj.placements)) {
      rawObj.placements = rawObj.placements.map((p: any) => ({
        ...p,
        controllingThesis:
          typeof p?.controllingThesis === "string"
            ? scrubNonHoraryAstrologyJargon(p.controllingThesis)
            : undefined,
        paragraph: typeof p?.paragraph === "string" ? scrubNonHoraryAstrologyJargon(p.paragraph) : p?.paragraph,
      }));
    }
    return rawObj;
  };
  const result = await runInterpretation("PLACEMENT_SUMMARY", synthesis, request);
  const rawText = interpretationText(result);
  const raw = normalizeRawPlacements(
    parseLlmJsonObject(rawText, "PLACEMENT_SUMMARY_INVALID") as {
      placements?: Array<Record<string, unknown>>;
    }
  );
  let reading: ReturnType<typeof validatePlacementSummaries>;
  try {
    reading = validatePlacementSummaries(raw, packets);
  } catch (validationError) {
    const errMsg = validationError instanceof Error ? validationError.message : String(validationError);
    if (!/PLACEMENT_SUMMARY_(UNGROUNDED|SHALLOW|TOO_LONG)/.test(errMsg)) {
      throw validationError;
    }
    const allowedCatalog = packets.map(p => ({
      name: p.name,
      placementEvidenceId: p.placementEvidenceId,
      allowedLayerIds: Array.from(new Set(p.facts.map(f => f.layerId))),
      allowedEvidenceIdsByLayer: Array.from(new Set(p.facts.map(f => f.layerId))).reduce<Record<string, string[]>>((acc, layer) => {
        acc[layer] = p.facts.filter(f => f.layerId === layer).map(f => f.id).slice(0, 6);
        return acc;
      }, {}),
    }));
    const repairResult = await runInterpretation(
      "PLACEMENT_SUMMARY_REPAIR",
      synthesis,
      {
        ...request,
        messages: [
          ...request.messages,
          { role: "assistant" as const, content: rawText },
          {
            role: "user" as const,
            content: `Your JSON failed strict grounding/length validation: ${errMsg}\n\nKeep the sharp chart-specific prose (95–145 words, zero astrology jargon) and return the corrected JSON using ONLY verbatim IDs from this exact whitelist (always include placementEvidenceId, western-planets-and-signs, vedic-nakshatras-and-padas, arabic-lunar-manazil, and elemental-decans whenever listed):\n${JSON.stringify(allowedCatalog)}`,
          },
        ],
      },
      "authoritative-packet"
    );
    const repairedRaw = normalizeRawPlacements(
      parseLlmJsonObject(interpretationText(repairResult), "PLACEMENT_SUMMARY_INVALID") as {
        placements?: Array<Record<string, unknown>>;
      }
    );
    reading = validatePlacementSummaries(repairedRaw, packets);
  }
  return {
    snapshotId: synthesis.snapshotId,
    dominantConclusion: synthesis.dominantConclusion,
    methodOutcomes: synthesis.methodOutcomes,
    themes: synthesis.themes,
    methodLedgerSummary: synthesis.methodLedgerSummary,
    qualityAudit: synthesis.qualityAudit,
    placements: reading.placements.map(({ killedGenericDrafts: _discarded, ...p }) => ({
      ...p,
      evidence: packets
        .find(packet => packet.name === p.name)!
        .facts.filter(f => p.evidenceIds.includes(f.id)),
    })),
  };
}
