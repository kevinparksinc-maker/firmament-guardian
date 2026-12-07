import { stringifyEvidence } from "./astrologyKnowledge/synthesis/evidenceTransport";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { ChartResult } from "./astronomy";
import { calculateEnergyRead, calculateIndependentEnergyRead } from "../shared/energyScoring";
import { calculateEnergyStarsAndLots } from "../shared/energyStarsAndLots";
import { synthesizeChartForReading } from "./astrologyKnowledge/synthesis/readingBridge";
import { buildAstrologyInterpreterSystem, MINI_SYNTHESIS_STYLE } from "./master-interpreter";
import { scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";
import {
  interpretationText,
  parseLlmJsonObject,
  runInterpretation,
} from "./astrologyKnowledge/synthesis/interpretationPipeline";

const DEPTH_METHOD_BASES = new Set([
  "vedic-nakshatras-and-padas",
  "arabic-lunar-manazil",
  "elemental-decans",
  "fixed-stars-royal-watchers",
]);

export const ENERGY_READING_SYSTEM_INSTRUCTION = buildAstrologyInterpreterSystem(
  MINI_SYNTHESIS_STYLE,
  `Write the final Energy overview: a clear, chart-specific "headline" plus 3 rich, flowing paragraphs (about 260–360 words total) in candid, warm, down-to-earth second-person English ("you / your") that ANY everyday person understands immediately — NO big academic words, NO therapy jargon, NO Sanskrit terms, and NO stiff essay talk. This is a CHART-ONLY surface with NO user message — OMIT the "Speak the Unspoken" conversational layer completely and NEVER echo prompt phrases ("naming the unspoken", "the unspoken", "surface-level").
Return JSON {"stackedWitnesses":["..."],"killedGenericDrafts":["..."],"headline":"...","paragraphs":[{"text":"...","contactIds":["..."],"methodIds":["..."],"evidenceIds":["..."]}],"methodsReviewed":["..."]}.
PRE-PROSE DISCIPLINE (MANDATORY):
- Emit "stackedWitnesses" FIRST (3–5 materially distinct active transits/dignities/timing witnesses and how they reinforce or collide today) and "killedGenericDrafts" SECOND (2 generic transit clichés you explicitly discard because they could fit anyone).
- THEN write "headline" and "paragraphs" strictly from the intersection of those witnesses in plain, grounded everyday English with concrete real-life detail: show what actually happens in your day, your work, your money, or your conversations when this energy hits, what you quietly carry, what real door is open right now, and what it costs you if you overreact or hold on too tight—ending on one sharp, honest sentence.
- Keep ALL astrology terminology out of "headline" and every paragraph's "text": never name planets, zodiac signs, houses, degrees, orbs, aspects, lunar mansions, decans, fixed stars, or Lots in reader-facing text—keep every calculated method, contact, and citation strictly in "stackedWitnesses" and the JSON metadata IDs.
STRICT CITATION RULES:
- "contactIds": Every paragraph MUST include >= 1 exact ID from "validPersonalContactIds" when "validPersonalContactIds" is non-empty (and [] when empty). Copy ONLY contact strings from "validPersonalContactIds" (NEVER put method IDs or evidence IDs like transit-..., aspect-..., dignity-..., star-..., manzil-..., nakshatra-..., decan-..., bhava-bala-... into "contactIds"). Across the 3 paragraphs combined, cover at least one ID from "harmoniousContactIds" AND at least one ID from "challengingContactIds".
- "methodIds": Every paragraph MUST include >= 3 exact IDs from "requiredMethodsReviewedIds". Across the 3 paragraphs combined, you MUST include EVERY SINGLE ID listed in "requiredDepthMethodIds" (both natal and "transit:..." variants — split all of "requiredDepthMethodIds" across paragraphs[0..2].methodIds so none are omitted).
- "evidenceIds": Every paragraph MUST include >= 2 exact leaf strings copied verbatim from the arrays inside "validEvidenceIdsByMethod" (NEVER use the dictionary key names like "transit-activation-layer" or "elemental-decans", and NEVER use contactIds like "Jupiter-square-Sun").
- "methodsReviewed": Copy ALL strings from "requiredMethodsReviewedIds" verbatim (${`every single entry`}), without dropping, renaming, or adding any.`
);

const readingSchema = z.object({
  stackedWitnesses: z.array(z.string()).optional(),
  headline: z.string().trim().min(10).max(240),
  paragraphs: z
    .array(
      z.object({
        text: z.string().trim().min(80).max(2200),
        contactIds: z.array(z.string()),
        methodIds: z.array(z.string()).min(1),
        evidenceIds: z.array(z.string()).min(2),
      })
    )
    .min(3)
    .max(6),
  methodsReviewed: z.array(z.string()),
});

type Synthesis = Awaited<
  ReturnType<typeof synthesizeChartForReading>
>["synthesis"];
type Score = NonNullable<ReturnType<typeof calculateEnergyRead>>;
export function validateEnergyReading(
  raw: unknown,
  score: Score,
  synthesis: Synthesis
) {
  const reading = readingSchema.parse(raw);
  const contacts = new Set(score.contacts.map(c => c.id));
  const methods = new Set(synthesis.methodFindings.map(m => m.id));
  const reviewed = new Set(reading.methodsReviewed);
  const missingReviewed = Array.from(methods).filter(id => !reviewed.has(id));
  const extraReviewed = Array.from(reviewed).filter(id => !methods.has(id));
  if (reviewed.size !== methods.size || missingReviewed.length > 0) {
    console.warn("[ENERGY_SYNTHESIS_INCOMPLETE]", { missingReviewed, extraReviewed });
    throw new Error(
      "ENERGY_SYNTHESIS_INCOMPLETE: Every method must be reviewed before output."
    );
  }
  const evidence = new Set(
    synthesis.methodFindings.flatMap(method => method.evidenceIds)
  );
  for (let i = 0; i < reading.paragraphs.length; i++) {
    const paragraph = reading.paragraphs[i];
    const emptyContacts = contacts.size > 0 && paragraph.contactIds.length === 0;
    const badContacts = paragraph.contactIds.filter(id => !contacts.has(id));
    const badMethods = paragraph.methodIds.filter(id => !methods.has(id));
    const badEvidence = paragraph.evidenceIds.filter(id => !evidence.has(id));
    if (emptyContacts || badContacts.length || badMethods.length || badEvidence.length) {
      console.warn("[ENERGY_SYNTHESIS_UNGROUNDED]", {
        paragraphIndex: i,
        emptyContacts,
        badContacts,
        badMethods,
        badEvidence,
      });
      throw new Error(
        "ENERGY_SYNTHESIS_UNGROUNDED: Reading cites unavailable contacts or methods."
      );
    }
  }
  const usedMethods = new Set(reading.paragraphs.flatMap(p => p.methodIds));
  const missingDepth = synthesis.methodFindings.filter(
    method =>
      method.status === "computed-with-result" &&
      DEPTH_METHOD_BASES.has(method.id.replace(/^transit:/, "")) &&
      !usedMethods.has(method.id)
  );
  if (missingDepth.length)
    throw new Error(
      `ENERGY_SYNTHESIS_SHALLOW: Reading omits ${missingDepth.map(m => m.id).join(", ")}.`
    );
  const cited = new Set(reading.paragraphs.flatMap(p => p.contactIds));
  for (const group of [score.harmonious, score.challenging]) {
    if (group.length && !group.some(c => cited.has(c.id)))
      throw new Error(
        "ENERGY_SYNTHESIS_INCOMPLETE: Reading must address both scored support and pressure."
      );
  }
  return reading;
}

function summarizeValidationIssues(
  raw: unknown,
  score: Score,
  synthesis: Synthesis
): string {
  try {
    const reading = readingSchema.parse(raw);
    const contacts = new Set(score.contacts.map(c => c.id));
    const methods = new Set(synthesis.methodFindings.map(m => m.id));
    const evidence = new Set(synthesis.methodFindings.flatMap(m => m.evidenceIds));
    const reviewed = new Set(reading.methodsReviewed);
    const missingReviewed = Array.from(methods).filter(id => !reviewed.has(id));
    const extraReviewed = Array.from(reviewed).filter(id => !methods.has(id));
    const issues: string[] = [];
    if (missingReviewed.length)
      issues.push(`methodsReviewed is missing: ${JSON.stringify(missingReviewed)}`);
    if (extraReviewed.length)
      issues.push(`methodsReviewed has invalid IDs: ${JSON.stringify(extraReviewed)}`);
    reading.paragraphs.forEach((p, idx) => {
      if (contacts.size > 0 && p.contactIds.length === 0)
        issues.push(`paragraph[${idx}].contactIds cannot be empty; pick from validPersonalContactIds`);
      const badContacts = p.contactIds.filter(id => !contacts.has(id));
      if (badContacts.length)
        issues.push(`paragraph[${idx}].contactIds has invalid IDs (not in validPersonalContactIds): ${JSON.stringify(badContacts)}`);
      const badMethods = p.methodIds.filter(id => !methods.has(id));
      if (badMethods.length)
        issues.push(`paragraph[${idx}].methodIds has invalid IDs (not in requiredMethodsReviewedIds): ${JSON.stringify(badMethods)}`);
      const badEvidence = p.evidenceIds.filter(id => !evidence.has(id));
      if (badEvidence.length)
        issues.push(`paragraph[${idx}].evidenceIds has invalid IDs (not in validEvidenceIdsByMethod): ${JSON.stringify(badEvidence)}`);
    });
    const usedMethods = new Set(reading.paragraphs.flatMap(p => p.methodIds));
    const missingDepth = synthesis.methodFindings
      .filter(
        m =>
          m.status === "computed-with-result" &&
          DEPTH_METHOD_BASES.has(m.id.replace(/^transit:/, "")) &&
          !usedMethods.has(m.id)
      )
      .map(m => m.id);
    if (missingDepth.length)
      issues.push(`paragraphs[].methodIds omitted required depth methods: ${JSON.stringify(missingDepth)}. Distribute ALL of them across paragraphs[0..2].methodIds`);
    const cited = new Set(reading.paragraphs.flatMap(p => p.contactIds));
    if (score.harmonious.length && !score.harmonious.some(c => cited.has(c.id)))
      issues.push(`At least one harmonious contact ID must appear in paragraphs[].contactIds: ${JSON.stringify(score.harmonious.slice(0, 6).map(c => c.id))}`);
    if (score.challenging.length && !score.challenging.some(c => cited.has(c.id)))
      issues.push(`At least one challenging contact ID must appear in paragraphs[].contactIds: ${JSON.stringify(score.challenging.slice(0, 6).map(c => c.id))}`);
    return issues.join("\n") || "Schema or citation mismatch.";
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

/** No Energy prose or scores leave this path until calculated synthesis passes. */
export async function generateEnergyReading(chart: ChartResult) {
  const { synthesis, canonicalChart } = await synthesizeChartForReading(
    chart,
    "combined",
    "Synthesize my current personal energy, support, pressure and concrete consequences today."
  );
  const score = calculateEnergyRead(canonicalChart);
  if (!score)
    throw new Error(
      "ENERGY_SYNTHESIS_MISSING: A natal plus transit chart is required."
    );
  const starsAndLots = calculateEnergyStarsAndLots(canonicalChart);
  const rawIndependentSky = calculateIndependentEnergyRead(canonicalChart, "transit");
  const independentSky = rawIndependentSky
    ? {
        signal: rawIndependentSky.signal,
        flowPct: rawIndependentSky.flowPct,
        frictionPct: rawIndependentSky.frictionPct,
        contactsCount: rawIndependentSky.contactsCount,
        skyPairs: rawIndependentSky.contacts.slice(0, 12).map(c => ({
          pair: `${c.transit} ${c.aspect} ${c.natal}`,
          orb: c.orb,
          flow: c.flow,
        })),
      }
    : null;
  const validPersonalContactIds = score.contacts.map(c => c.id);
  const harmoniousContactIds = score.harmonious.map(c => c.id);
  const challengingContactIds = score.challenging.map(c => c.id);
  const requiredMethodsReviewedIds = (synthesis.methodFindings ?? []).map(m => m.id);
  const requiredDepthMethodIds = (synthesis.methodFindings ?? [])
    .filter(
      m =>
        m.status === "computed-with-result" &&
        DEPTH_METHOD_BASES.has(m.id.replace(/^transit:/, ""))
    )
    .map(m => m.id);
  const validEvidenceIdsByMethod = Object.fromEntries(
    (synthesis.methodFindings ?? [])
      .filter(m => (m.evidenceIds?.length ?? 0) > 0)
      .map(m => [m.id, m.evidenceIds.slice(0, 12)])
  );
  const compactScore = {
    signal: score.signal,
    flowPct: score.flowPct,
    frictionPct: score.frictionPct,
    flowWeight: score.flowWeight,
    frictionWeight: score.frictionWeight,
    contactsCount: score.contactsCount,
    tightestId: score.tightest?.id ?? null,
    harmoniousIds: harmoniousContactIds,
    challengingIds: challengingContactIds,
    contacts: score.contacts.map(c => ({
      id: c.id,
      aspect: c.aspect,
      orb: c.orb,
      flow: c.flow,
      strength: c.strength,
    })),
  };

  const systemPrompt = ENERGY_READING_SYSTEM_INSTRUCTION;

  const outputContractMessage = stringifyEvidence({
    OUTPUT_CITATION_CONTRACT:
      "Use ONLY exact IDs from these lists in the JSON metadata arrays. Keep all astrological terms out of headline and paragraph.text.",
    VOICE_REMINDER:
      "Write headline and paragraphs in warm, straight-talking everyday English like talking across a kitchen table — NO stiff corporate phrases ('strategic friction', 'external demands', 'professional arena', 'clarified path'), NO academic or therapy words, NO astrology jargon. Go deep with real, recognizable everyday detail (work, money, family, love, habits, feelings, choices) so anyone immediately feels seen and understands every single word.",
    validPersonalContactIds,
    harmoniousContactIds,
    challengingContactIds,
    requiredDepthMethodIds,
    requiredMethodsReviewedIds,
    validEvidenceIdsByMethod,
  });

  const result = await runInterpretation("ENERGY_SYNTHESIS", synthesis, {
    max_tokens: 8192,
    timeoutMs: 180_000,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: stringifyEvidence({
          validPersonalContactIds,
          requiredDepthMethodIds,
          requiredMethodsReviewedIds,
          synthesis: {
            snapshotId: synthesis.snapshotId,
            methodFindings: (synthesis.methodFindings ?? []).map(m => ({
              id: m.id,
              status: m.status,
              frame: m.frame,
              evidenceIds: (m.evidenceIds ?? []).slice(0, 12),
            })),
            canonApplications: Array.from(
              new Map(
                (synthesis.canonApplications ?? []).map(r => [r.ruleId, { ruleId: r.ruleId }])
              ).values()
            ).slice(0, 24),
          },
          packetFormat: "Read the complete calculated interpretation dossier attached to this request alongside the Energy score and sky snapshot.",
          moment: canonicalChart.transitDate,
          independentSky,
          natal: {
            location: canonicalChart.input.location,
            planets: (canonicalChart.movingBodies ?? []).map((p: any) => ({
              name: p.name,
              display: p.display,
              house: p.house,
              godHouse: p.godHouse,
              agentHouse: p.agentHouse,
              retrograde: p.retrograde || undefined,
            })),
            ascendant: canonicalChart.ascendant
              ? { name: canonicalChart.ascendant.name, display: canonicalChart.ascendant.display }
              : null,
          },
          transit: {
            location: canonicalChart.input.transitLocation,
            planets: (canonicalChart.transits ?? []).map((p: any) => ({
              name: p.name,
              display: p.display,
              house: p.house,
              godHouse: p.godHouse,
              agentHouse: p.agentHouse,
              retrograde: p.retrograde || undefined,
            })),
          },
          fixedStarsAndLots: {
            sect: starsAndLots.sect,
            lotsAvailable: starsAndLots.lotsAvailable,
            liveSkyStars: starsAndLots.liveSkyStars.map(s => ({
              bodyName: s.bodyName,
              starName: s.starName,
              isRoyal: s.isRoyal,
              orbDeg: s.orbDeg,
              archetype: s.archetype,
            })),
            natalTriggeredStars: starsAndLots.natalTriggeredStars.map(s => ({
              bodyName: s.bodyName,
              starName: s.starName,
              isRoyal: s.isRoyal,
              orbDeg: s.orbDeg,
              liveTriggerContact: s.liveTriggerContact,
              archetype: s.archetype,
            })),
            activeLotHits: starsAndLots.activeLotHits.map(h => ({
              lot: h.lot.meta.name,
              sign: h.lot.sign,
              house: h.lot.house,
              houseArena: h.lot.houseArena,
              transit: h.aspect.transitPlanet,
              aspect: h.aspect.aspect,
              orbDeg: h.aspect.orbDeg,
              isMajor: h.aspect.isMajor,
              flow: h.aspect.flow,
            })),
          },
          score: compactScore,
        }),
      },
      {
        role: "user",
        content: outputContractMessage,
      },
    ],
  });
  const choice = result.choices[0];
  if (!choice || ["length", "max_tokens"].includes(choice.finish_reason ?? ""))
    throw new Error(
      "ENERGY_SYNTHESIS_INCOMPLETE: Provider returned a truncated reading."
    );
  const text = interpretationText(result);
  const raw = parseLlmJsonObject(text, "ENERGY_SYNTHESIS_INVALID");
  let validated: z.infer<typeof readingSchema>;
  try {
    validated = validateEnergyReading(raw, score, synthesis);
  } catch (validationError) {
    const issueReport = summarizeValidationIssues(raw, score, synthesis);
    console.warn("[ENERGY_SYNTHESIS_REPAIR_ATTEMPT]", {
      reason: validationError instanceof Error ? validationError.message : String(validationError),
      issueReport,
    });
    const repairResult = await runInterpretation(
      "ENERGY_SYNTHESIS_REPAIR",
      synthesis,
      {
        max_tokens: 8192,
        timeoutMs: 60_000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: outputContractMessage },
          { role: "assistant", content: text },
          {
            role: "user",
            content: `Your previous JSON failed strict grounding/completeness validation for these exact reasons:\n${issueReport}\n\nReturn the corrected complete JSON object with the prose intact (still free of any astrological jargon) and ONLY valid verbatim IDs from validPersonalContactIds, requiredDepthMethodIds, requiredMethodsReviewedIds, and validEvidenceIdsByMethod.`,
          },
        ],
      },
      "authoritative-packet"
    );
    const repairChoice = repairResult.choices[0];
    if (!repairChoice || ["length", "max_tokens"].includes(repairChoice.finish_reason ?? "")) {
      throw validationError;
    }
    const repairRaw = parseLlmJsonObject(
      interpretationText(repairResult),
      "ENERGY_SYNTHESIS_INVALID"
    );
    validated = validateEnergyReading(repairRaw, score, synthesis);
  }
  return {
    snapshotId: synthesis.snapshotId,
    moment: canonicalChart.transitDate,
    score,
    ...validated,
    headline: scrubNonHoraryAstrologyJargon(validated.headline) || validated.headline,
    paragraphs: validated.paragraphs.map(p => ({
      ...p,
      text: scrubNonHoraryAstrologyJargon(p.text) || p.text,
    })),
  };
}

// Share in-flight requests and reuse the same completed snapshot across Energy tabs.
// Failed requests are evicted so Retry always reaches the pipeline again.
const energyReadings = new Map<
  string,
  { expiresAt: number; promise: ReturnType<typeof generateEnergyReading> }
>();
export async function buildEnergyReading(chart: ChartResult) {
  const key = createHash("sha256").update(JSON.stringify(chart)).digest("hex");
  const cached = energyReadings.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = generateEnergyReading(chart);
  energyReadings.set(key, { expiresAt: Date.now() + 60 * 60_000, promise });
  while (energyReadings.size > 32)
    energyReadings.delete(energyReadings.keys().next().value!);
  try {
    return await promise;
  } catch (error) {
    if (energyReadings.get(key)?.promise === promise)
      energyReadings.delete(key);
    throw error;
  }
}
