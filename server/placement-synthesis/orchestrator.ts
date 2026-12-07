import { synthesizeChartForReading } from "../astrologyKnowledge/synthesis/readingBridge";
import { runInterpretation } from "../astrologyKnowledge/synthesis/interpretationPipeline";
import { MINI_SYNTHESIS_STYLE } from "../master-interpreter";
import { scrubNonHoraryAstrologyJargon } from "../astrologyKnowledge/synthesis/narrative";
import { buildAstrologyEvidencePacket } from "../astrologyKnowledge";
import type { ChartResult } from "../astronomy";
import { PLACEMENT_METHODS } from "./registry";
import type { PlacementAdapterContext, PlacementContribution, PlacementPacket } from "./types";
import { formatLongitude, overlay } from "../../shared/hybrid";
import { agentHouseFor, dualPlacement, godHouseFor, type DualPlacement } from "../astrologyCore";
import { MINOR_BODY_NAMES, minorBodyEphemerisXYZ, type MinorBodyName } from "../minorBodies";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const signAt = (longitude: number) => SIGNS[Math.floor((((longitude % 360) + 360) % 360) / 30)];

function ensureMinorBodies(chart: ChartResult): ChartResult {
  if (chart.minorBodies && chart.minorBodies.length > 0) return chart;
  if (!Number.isFinite(chart.julianDay)) return chart;
  const asc = chart.ascendant?.longitude ?? null;
  const houseFor = (lon: number) =>
    chart.worldview === "god" ? godHouseFor(lon) : agentHouseFor(lon, asc ?? 0);
  const minorBodies = MINOR_BODY_NAMES.map((name: MinorBodyName) => {
    const ephem = minorBodyEphemerisXYZ(chart.julianDay, name);
    const dual = dualPlacement(ephem.longitude, asc, name) as DualPlacement;
    return {
      name,
      longitude: ephem.longitude,
      display: formatLongitude(ephem.longitude),
      house: houseFor(ephem.longitude),
      godHouse: dual.godHouse,
      ...(dual.agentHouse == null ? {} : { agentHouse: dual.agentHouse }),
      ...(dual.frameRelationship ? { frameRelationship: dual.frameRelationship } : {}),
      royalStarContacts: dual.royalStarContacts,
      retrograde: ephem.speed < 0,
      speed: ephem.speed,
      coordinateSource: ephem.coordinateSource,
      xyz: ephem.xyz,
      overlay: overlay(ephem.longitude),
    };
  });
  return { ...chart, minorBodies };
}

function findRow(chart: ChartResult, body: string) {
  return [
    ...chart.movingBodies,
    ...(chart.minorBodies ?? []),
    chart.ascendant,
    chart.descendant,
    chart.midheaven,
    chart.imumCoeli,
    chart.northNode,
    chart.southNode,
  ].find(row => row?.name.toLowerCase() === body.toLowerCase());
}

function promptFor(packet: PlacementPacket) {
  const methodText = packet.contributions.map(item => [
    `METHOD: ${item.label} (${item.method})`,
    `STATUS: ${item.status}`,
    `RELATION: ${item.relation}`,
    item.reason ? `REASON: ${item.reason}` : "",
    item.result.length ? item.result.map((result, index) => `RESULT [${item.evidenceIds?.[index]}]: ${result}`).join("\n") : "RESULT: none returned",
    item.sourceTrace.length ? `SOURCE TRACE: ${item.sourceTrace.join(" | ")}` : "",
  ].filter(Boolean).join("\n")).join("\n\n");
  const nonTimingIds = Array.from(
    new Set(
      packet.contributions
        .filter(item => item.method !== "transits")
        .flatMap(item => item.evidenceIds ?? [])
    )
  );
  const timingIdsList = Array.from(new Set(packet.timingEvidenceIds));
  return `You are the Firmament precision placement synthesizer. Interpret one exact placement, not a generic horoscope. This is a CHART-ONLY surface with NO user message — OMIT the "Speak the Unspoken" conversational layer completely and NEVER echo prompt phrases ("naming the unspoken", "the unspoken", "surface-level").

PLACEMENT: ${packet.body} at ${packet.display}; ${packet.sign}, ${packet.degree.toFixed(4)}°; House ${packet.house}; reading scope ${packet.mode}.

Every configured method below was executed and has an explicit status. Use every included result that is relevant. Do not invent a result for no-result, not-applicable, incomplete, reference-only, or failed methods. Do not merely name methods: intersect materially distinct witnesses (aspects, dignities, house/rulership chains, mansions/padas, fixed stars, Lots, Kabbalah/decan layers) to explain how their actual results reinforce, qualify, or collide with one another in lived behavior. Preserve distinct traditions and coordinate systems. KILL any generic personality compliment that could fit thousands of analytical or ambitious people (e.g., "a sharp, probing mind", "never satisfied with surface-level", "deeply invested in your convictions").

STRICT EVIDENCE TAG RULES (ZERO EXCEPTIONS):
- Every enduring placement claim MUST end with [evidence: id1, id2] using ONLY exact IDs copied verbatim from ALLOWED_EVIDENCE_IDS below.
- NEVER copy any ID from the appended "FULL CALCULATED CHART AND METHOD OUTCOMES" section at the bottom of this message — those are background context only and will fail validation.
${packet.activationUtc
    ? `- The calculated activation instant is ${packet.activationUtc}. Every time-specific claim MUST use [timing: activation-id, optional-evidence-id] with at least one exact ID from ALLOWED_TIMING_IDS below (and NEVER put a timing ID inside [evidence: ...]). Refer to the actual date if it differs from the current date.`
    : "- There is NO calculated placement activation. NEVER use [timing: ...]. Use enduring language and omit claims about the current period."}

ALLOWED_EVIDENCE_IDS (for [evidence: ...] ONLY):
${JSON.stringify(nonTimingIds)}
${timingIdsList.length ? `\nALLOWED_TIMING_IDS (for [timing: ...] ONLY):\n${JSON.stringify(timingIdsList)}` : ""}

${methodText}

CROSS-METHOD CONVERGENCES:
${packet.convergences.length ? packet.convergences.join("\n") : "None returned."}

CROSS-METHOD CONTRADICTIONS:
${packet.contradictions.length ? packet.contradictions.join("\n") : "None returned."}

Write your response in TWO parts:

PART 1 — PRIVATE PRE-PROSE AUDIT BLOCK (stripped before display; technical astrology terms ARE allowed inside WITNESSES):
<<<AUDIT
WITNESSES: List 3–5 materially distinct calculated witnesses from the RESULT lines above and note how they reinforce or collide (e.g., exact aspect + house/rulership + dignity + Nakshatra/Manzil/fixed star/Lot).
KILLED: Write 2 generic horoscope claims someone might lazily write here and mark each KILLED (never reuse their wording or frame below).
THESIS: Write ONE sharp, soul-reaching human conclusion born strictly from the collision of those witnesses so the reader feels unmistakably seen and understood (zero astrology jargon).
AUDIT>>>

PART 2 — READER-FACING SYNTHESIS (immediately after AUDIT>>> and one blank line):
Write exactly two flowing second-person paragraphs in sharp, warm, soul-reaching everyday language (separated by one blank line), targeting roughly 70% Vedic karmic soul-evolution & life-path trajectory and 30% behavioral response inside the turning point. Paragraph 1: lead immediately with your controlling thesis—what karmic role, destiny assignment, or life-path opening this placement drives (drawing on Nakshatra/Pada shakti, Vedic Yogas, D9/D10, Ashtakavarga, and rulership chains where populated), what soul-evolution direction it pulls you toward, and what genuine gift others rely on you for inside that path. Paragraph 2: name what old habit or attachment must be released, show the exact behavioral friction or choice (~30%) that either stalls or unlocks this karmic path, and end on one sharp, chart-specific cut that makes the reader feel deeply seen and known. Keep ALL astrology terminology out of both paragraphs—never name planets, zodiac signs, houses, degrees, aspects, lunar mansions, bounds, faces, or Lots. Treat any catalog lines strictly as raw signals—never copy stock phrases. Do not output bullet lists, headings, method inventories, or invented events/diagnoses/motives. Return one claim per sentence ending with punctuation BEFORE the tag and NOTHING after the closing bracket, e.g.: "Your sentence here. [evidence: id1, id2]" (or "[timing: activation-id, other-id]" ONLY when citing an ALLOWED_TIMING_IDS entry). Use a single blank line between the two paragraphs. These suffixes are private annotations stripped before display.`;
}

export const PRECISION_PLACEMENT_SYSTEM_INSTRUCTION = `${MINI_SYNTHESIS_STYLE}
Write a private <<<AUDIT ... AUDIT>>> pre-prose witness & KILL-IT gate followed by two flowing second-person paragraphs translating the supplied dossier silently into candid, soul-reaching everyday human prose with zero astrology terminology.`;

export function buildPlacementPacket(rawChart: ChartResult, body: string, question = "") : PlacementPacket {
  const chart = ensureMinorBodies(rawChart);
  const row = findRow(chart, body);
  if (!row) {
    if (["ascendant", "descendant", "midheaven", "imum coeli"].includes(body.toLowerCase())) {
      throw new Error(`Placement ${body} requires an exact birth time and location.`);
    }
    throw new Error(`Placement ${body} was not found in the calculated chart.`);
  }
  const packet = buildAstrologyEvidencePacket(chart, question || `Interpret ${body} as a precise placement`, chart.readingScope);
  const context: PlacementAdapterContext = { chart, body, row, packet };
  const contributions: PlacementContribution[] = PLACEMENT_METHODS.map(({ method, label, adapter }) => {
    try { return adapter(context); }
    catch (error) { return { method, label, status: "failed", relation: "unavailable", result: [], sourceTrace: [], reason: error instanceof Error ? error.message : String(error) }; }
  });
  const evidenceIds = new Set(contributions.flatMap(contribution => contribution.evidenceIds ?? []));
  const relatesToPlacement = (item: { evidenceIds: string[] }) =>
    item.evidenceIds.length > 0 && item.evidenceIds.every(id => evidenceIds.has(id));
  const convergences = packet.convergences.filter(relatesToPlacement).map(item => item.explanation);
  const contradictions = packet.contradictions.filter(relatesToPlacement).map(item => item.explanation);
  const timingEvidenceIds = contributions.find(item => item.method === "transits")?.evidenceIds ?? [];
  const result: PlacementPacket = {
    body,
    display: row.display,
    sign: signAt(row.longitude),
    degree: row.longitude % 30,
    house: row.house,
    mode: chart.readingScope,
    contributions,
    includedMethods: contributions.filter(item => item.status === "included").map(item => item.method),
    excludedMethods: contributions.filter(item => ["not-applicable", "reference-only"].includes(item.status)).map(item => item.method),
    unresolvedMethods: contributions.filter(item => ["no-result", "incomplete", "failed"].includes(item.status)).map(item => item.method),
    convergences,
    contradictions,
    activationUtc: timingEvidenceIds.length ? chart.transitDate : undefined,
    timingEvidenceIds,
    prompt: "",
  };
  result.prompt = promptFor(result);
  return result;
}

export async function synthesizePlacement(chart: ChartResult, body: string, question = "") {
  const packet = buildPlacementPacket(chart, body, question);
  const { synthesis: fullSynthesis } = await synthesizeChartForReading(chart, chart.readingScope, question || `Interpret ${body}`);
  const response = await runInterpretation("PLACEMENT_SYNTHESIS", fullSynthesis, {
    provider: "gemini",
    timeoutMs: 60_000,
    messages: [
      { role: "system", content: PRECISION_PLACEMENT_SYSTEM_INSTRUCTION },
      { role: "user", content: packet.prompt },
    ],
    maxTokens: 900,
  }, "placement-reference");
  const allowedIds = new Set(packet.contributions.flatMap(item => item.evidenceIds ?? []));
  const timingIds = new Set(packet.timingEvidenceIds);
  const nonTimingIds = Array.from(allowedIds).filter(id => !timingIds.has(id));
  const normalizeId = (raw: string) =>
    raw
      .trim()
      .replace(/^RESULT\s*\[/i, "")
      .replace(/^["'`\[]+|["'`\].,;]+$/g, "")
      .trim();

  function extractPreProseAudit(rawSynthesis: string): {
    body: string;
    audit?: { controllingThesis?: string; stackedWitnesses?: string[] };
  } {
    const cleanedRaw = rawSynthesis
      .trim()
      .replace(/^```(?:text|markdown)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const auditMatch = cleanedRaw.match(/<<<AUDIT\s*([\s\S]*?)\s*AUDIT>>>/i);
    if (!auditMatch) {
      return { body: cleanedRaw };
    }
    const auditText = auditMatch[1] ?? "";
    const witnessBlock = auditText.match(/WITNESSES:\s*([\s\S]*?)(?=\n\s*(?:KILLED|THESIS):|$)/i)?.[1]?.trim();
    const thesisLine = auditText.match(/THESIS:\s*([\s\S]*?)(?=\n\s*(?:WITNESSES|KILLED):|$)/i)?.[1]?.trim();
    const stackedWitnesses = witnessBlock
      ? witnessBlock
          .split(/\r?\n|;\s+/)
          .map(line => line.replace(/^[-*•\d.)\s]+/, "").trim())
          .filter(line => line.length >= 6)
          .slice(0, 6)
      : undefined;
    const controllingThesis = thesisLine
      ? scrubNonHoraryAstrologyJargon(thesisLine.replace(/\s+/g, " ").trim())
      : undefined;
    const body = cleanedRaw
      .replace(/<<<AUDIT[\s\S]*?AUDIT>>>/i, "")
      .replace(/^\s*(?:PART\s*2[^:\n]*:?\s*)/i, "")
      .trim();
    return {
      body,
      audit:
        controllingThesis || (stackedWitnesses && stackedWitnesses.length > 0)
          ? { controllingThesis, stackedWitnesses }
          : undefined,
    };
  }

  function parseClaims(rawSynthesis: string) {
    const { body, audit } = extractPreProseAudit(rawSynthesis);
    const groups = body.split(/\r?\n[ \t]*\r?\n/).map(group => group.trim()).filter(Boolean);
    if (groups.length !== 2)
      throw new Error("PLACEMENT_SYNTHESIS_INCOMPLETE: The provider did not return both paragraphs.");
    const claims = groups.map(group => {
      const parsed: Array<{ text: string; evidenceIds: string[]; timing: boolean }> = [];
      const annotationKind = /`?\[(evidence|timing):\s*([^\]]+)\]`?/gi;
      let cursor = 0;
      for (const match of Array.from(group.matchAll(annotationKind))) {
        const start = match.index ?? 0;
        let prose = group.slice(cursor, start).trim();
        // If the model placed sentence punctuation after the previous tag (e.g. "[evidence: id]. Next"),
        // reattach the leading punctuation cleanly to the previous claim.
        const leadingPunct = prose.match(/^([.,;:!?]+)\s*/);
        if (leadingPunct && parsed.length > 0) {
          const prev = parsed[parsed.length - 1];
          if (!/[.!?]$/.test(prev.text)) {
            prev.text = prev.text + leadingPunct[1];
          }
          prose = prose.slice(leadingPunct[0].length).trim();
        }
        if (!prose) throw new Error("PLACEMENT_SYNTHESIS_TRACE: An evidence annotation has no claim.");
        const tagKind = match[1].toLowerCase();
        const evidenceIds = Array.from(
          new Set(match[2].split(",").map(normalizeId).filter(Boolean))
        );
        const badIds = evidenceIds.filter(id => !allowedIds.has(id));
        const usesActivation = evidenceIds.some(id => timingIds.has(id));
        if (!evidenceIds.length || badIds.length > 0 || (tagKind === "timing") !== usesActivation) {
          const detail = badIds.length
            ? ` Unsupported IDs: ${badIds.join(", ")}.`
            : tagKind === "timing"
              ? " Used [timing: ...] without a valid ALLOWED_TIMING_IDS entry."
              : " Used [evidence: ...] with a timing activation ID (must use [timing: ...]).";
          throw new Error(
            `PLACEMENT_SYNTHESIS_TRACE: A claim cites unsupported placement or timing evidence.${detail}`
          );
        }
        parsed.push({ text: scrubNonHoraryAstrologyJargon(prose.replace(/\s+/g, " ")), evidenceIds, timing: usesActivation });
        cursor = start + match[0].length;
      }
      const trailing = group.slice(cursor).trim();
      if (trailing && /^[.,;:!?"'”’)\]]+$/.test(trailing) && parsed.length > 0) {
        const last = parsed[parsed.length - 1];
        if (!/[.!?]$/.test(last.text)) {
          last.text = last.text + trailing;
        }
      } else if (!parsed.length || trailing) {
        throw new Error("PLACEMENT_SYNTHESIS_TRACE: A claim is missing its evidence IDs.");
      }
      return parsed;
    });
    return { claims, audit };
  }
  const content = response.choices[0]?.message?.content;
  const rawSynthesis = typeof content === "string" ? content.trim() : "";
  let parsedResult: ReturnType<typeof parseClaims>;
  try {
    parsedResult = parseClaims(rawSynthesis);
  } catch (error) {
    if (!(error instanceof Error) || !/^PLACEMENT_SYNTHESIS_(TRACE|INCOMPLETE)/.test(error.message)) throw error;
    const repaired = await runInterpretation("PLACEMENT_SYNTHESIS_REPAIR", fullSynthesis, {
      provider: "gemini",
      timeoutMs: 60_000,
      maxTokens: 1400,
      messages: [
        {
          role: "system",
          content:
            "Repair evidence annotations only. Preserve the original chart-specific meaning, zero astrology jargon, and exact two-paragraph structure separated by a single blank line (you may omit <<<AUDIT ... AUDIT>>>). Every claim MUST end with [evidence: exact-id] using ONLY IDs from VALID_EVIDENCE_IDS, or [timing: exact-timing-id] using at least one ID from VALID_TIMING_IDS (ONLY if VALID_TIMING_IDS is non-empty). NEVER copy IDs from FULL CALCULATED CHART AND METHOD OUTCOMES. Put sentence punctuation BEFORE the tag and NOTHING after the closing bracket. Delete any claim that cannot be supported by VALID_EVIDENCE_IDS / VALID_TIMING_IDS. Output ONLY the two annotated paragraphs.",
        },
        {
          role: "user",
          content:
            packet.prompt +
            "\n\nPREVIOUS RESPONSE TO REPAIR:\n" +
            rawSynthesis +
            "\n\nVALIDATION ERROR:\n" +
            error.message +
            "\n\nVALID_EVIDENCE_IDS (ONLY use these inside [evidence: ...]):\n" +
            JSON.stringify(nonTimingIds) +
            "\n\nVALID_TIMING_IDS (ONLY use these inside [timing: ...]):\n" +
            JSON.stringify(Array.from(timingIds)),
        },
      ],
    }, "placement-reference");
    const repairedContent = repaired.choices[0]?.message?.content;
    parsedResult = parseClaims(typeof repairedContent === "string" ? repairedContent.trim() : "");
  }
  const synthesis = parsedResult.claims.map(group => group.map(claim => claim.text).join(" ")).join("\n\n");
  return {
    packet: { ...packet, prompt: undefined },
    synthesis,
    claimTrace: parsedResult.claims.flat(),
    ...(parsedResult.audit ? { audit: parsedResult.audit } : {}),
  };
}
