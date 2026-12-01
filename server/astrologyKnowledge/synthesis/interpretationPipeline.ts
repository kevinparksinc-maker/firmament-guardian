import { createHash } from "node:crypto";
import { withUniversalCommunication } from "./communicationPolicy";
import { synthesisMethodLedger } from "./methodOutcomes";
import { invokeLLM, type InvokeResult } from "../../_core/llm";
import { READING_BEHAVIOR_DIRECTIVE } from "../../master-interpreter";
import { COMBINATION_INTELLIGENCE_CANON } from "../canon/combinationIntelligence";
import { packCompactSynthesisForLLM } from "./context";
import { stringifyEvidence } from "./evidenceTransport";
import type { SynthesisResult } from "./types";

type Request = Parameters<typeof invokeLLM>[0];
type EvidenceLayout = "complete" | "placement-reference" | "authoritative-packet";

export interface GenerationProvenance {
  route: string;
  evidenceLayout: EvidenceLayout;
  sourceSnapshotIds: string[];
  messageCount: number;
  promptChars: number;
  promptSha256: string;
  requestedMaxOutputTokens: number | null;
  provider: InvokeResult["provider"] | null;
  model: string;
  responseId: string;
  finishReason: string | null;
  fallbackUsed: boolean;
  fallbackReason?: string;
  providerFailures?: InvokeResult["providerFailures"];
}

export interface ReadingGenerationAudit {
  selectedAttempt: number;
  completedAttempts: Array<{ attempt: number; provenance: GenerationProvenance }>;
}

function truncateEvidenceText(text: unknown, maxChars: number): string {
  const raw = typeof text === "string" ? text : text == null ? "" : String(text);
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars - 1);
  const stop = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("; "), slice.lastIndexOf(" "));
  return (stop > maxChars * 0.55 ? slice.slice(0, stop) : slice).trim() + "…";
}

function compactCalculationResults(value: unknown, depth = 0): unknown {
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") return truncateEvidenceText(value, 65);
  if (Array.isArray(value)) {
    if (depth >= 1) return `[${value.length} items]`;
    const limit = 4;
    const head = value.slice(0, limit).map(item => compactCalculationResults(item, depth + 1));
    return value.length > limit ? [...head, `…(+${value.length - limit})`] : head;
  }
  if (typeof value === "object") {
    if (depth >= 1) return "[summary]";
    const entries = Object.entries(value as Record<string, unknown>);
    const limit = 5;
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries.slice(0, limit)) {
      out[k] = compactCalculationResults(v, depth + 1);
    }
    if (entries.length > limit) {
      out._more = entries.length - limit;
    }
    return out;
  }
  return value;
}

function findingPriorityScore(finding: { subject?: string; strength?: string | number }): number {
  const subj = finding.subject ?? "";
  const primaryMatch = /\b(Sun|Moon|Ascendant|Descendant|Midheaven|North Node|Mercury|Venus|Mars|Jupiter|Saturn|D9|D10|Lagna)\b/i.test(subj) ? 10 : 0;
  const s = finding.strength;
  const strScore =
    typeof s === "number"
      ? s
      : s === "dominant"
        ? 4
        : s === "strong"
          ? 3
          : s === "moderate"
            ? 2
            : 1;
  return primaryMatch + strScore;
}

export function interpretationEvidence(synthesis: SynthesisResult) {
  const selectedFindingsByMethod = new Map<
    string,
    SynthesisResult["methodOutcomes"][number]["findingJudgments"]
  >();

  for (const method of synthesis.methodOutcomes) {
    const findings = method.findingJudgments ?? [];
    const baseId = method.methodId.replace(/^transit:/, "");
    const maxForMethod =
      baseId === "transit-activation-layer"
        ? 4
        : baseId === "vedic-vargas-divisional"
          ? 2
          : 3;
    const picked =
      findings.length <= maxForMethod
        ? findings
        : [...findings]
            .sort((a, b) => findingPriorityScore(b) - findingPriorityScore(a))
            .slice(0, maxForMethod);
    selectedFindingsByMethod.set(`${method.methodId}:${method.frame}`, picked);
  }

  const canonMap = new Map<
    string,
    SynthesisResult["canonApplications"][number]
  >();
  for (const findings of Array.from(selectedFindingsByMethod.values())) {
    for (const finding of findings) {
      for (const rule of (finding.rules ?? []).slice(0, 1)) {
        if (!canonMap.has(rule.canonEvidenceId)) {
          canonMap.set(rule.canonEvidenceId, rule);
        }
      }
    }
  }
  if (canonMap.size === 0) {
    for (const rule of synthesis.canonApplications.slice(0, 8)) {
      canonMap.set(rule.canonEvidenceId, rule);
    }
  }
  const canon = Array.from(canonMap.values());
  const canonIndex = new Map(
    canon.map((rule, index) => [rule.canonEvidenceId, index])
  );

  const findingsTotal = synthesis.methodOutcomes.reduce(
    (n, method) => n + method.findingJudgments.length,
    0
  );
  const findingsIncluded = synthesis.methodOutcomes.reduce((n, method) => {
    const picked =
      selectedFindingsByMethod.get(`${method.methodId}:${method.frame}`) ??
      method.findingJudgments;
    return n + picked.length;
  }, 0);

  return {
    snapshotId: synthesis.snapshotId,
    scope: synthesis.mode,
    coverage: {
      methodsTotal: synthesis.methodOutcomes.length,
      methodsIncluded: synthesis.methodOutcomes.length,
      findingsTotal,
      findingsIncluded,
      omittedFindings: Math.max(0, findingsTotal - findingsIncluded),
      truncated: findingsIncluded < findingsTotal,
    },
    methodColumns: [
      "id",
      "name",
      "tradition",
      "chartScope",
      "frame",
      "outcomeStatus",
      "limitations",
      "judgmentFailure",
      "findingJudgments",
    ],
    findingColumns: [
      "id",
      "subject",
      "domain",
      "judgment",
      "mechanism",
      "valence",
      "strength",
      "evidenceIds",
      "canonRefs",
      "frame",
      "limitation",
    ],
    methods: synthesis.methodOutcomes.map(method => {
      const picked =
        selectedFindingsByMethod.get(`${method.methodId}:${method.frame}`) ??
        method.findingJudgments;
      const limitations =
        method.status === "failed" || method.status === "reference-only"
          ? Array.isArray(method.strengthAndLimitations)
            ? method.strengthAndLimitations
                .slice(0, 1)
                .map(entry => truncateEvidenceText(entry, 65))
                .filter(Boolean)
            : method.strengthAndLimitations
              ? [truncateEvidenceText(method.strengthAndLimitations, 65)]
              : []
          : [];
      return [
        method.methodId,
        method.methodName,
        method.tradition,
        method.chartScope,
        method.frame,
        method.status,
        limitations,
        method.status === "failed"
          ? truncateEvidenceText(method.interpretation ?? "", 90)
          : null,
        picked.map(finding => [
          finding.id,
          finding.subject,
          finding.domain,
          truncateEvidenceText(finding.judgment ?? "", 120),
          truncateEvidenceText(finding.mechanism ?? "", 95),
          finding.valence,
          finding.strength,
          (finding.evidenceIds ?? []).slice(0, 1),
          (finding.rules ?? [])
            .slice(0, 1)
            .map(rule => canonIndex.get(rule.canonEvidenceId))
            .filter((idx): idx is number => typeof idx === "number"),
          finding.frame ?? method.frame,
          finding.limitation ? truncateEvidenceText(finding.limitation, 60) : null,
        ]),
      ];
    }),
    calculationColumns: [
      "id",
      "executionStatus",
      "results",
      "evidenceIds",
      "prerequisites",
      "sourceIds",
      "technique",
      "errorCode",
      "notes",
    ],
    calculations: synthesisMethodLedger(synthesis.sourceSnapshot).map(method => [
      method.id,
      method.status,
      compactCalculationResults(method.results),
      (method.evidenceIds ?? []).slice(0, 1),
      method.prerequisites,
      method.sourceIds,
      method.technique,
      method.errorCode ?? null,
      method.notes ? truncateEvidenceText(method.notes, 65) : null,
    ]),
    canonColumns: [
      "id",
      "ruleId",
      "sourceId",
      "sourceTitle",
      "technique",
      "subject",
      "statement",
      "calculationEvidenceIds",
      "confidence",
      "implementationStatus",
    ],
    canon: canon.map(rule => [
      rule.canonEvidenceId,
      rule.ruleId,
      rule.sourceId,
      truncateEvidenceText(rule.sourceTitle ?? "", 28),
      rule.technique,
      rule.subject,
      truncateEvidenceText(rule.statement ?? "", 115),
      (rule.calculationEvidenceIds ?? []).slice(0, 1),
      rule.confidence,
      rule.implementationStatus ?? null,
    ]),
    convergences: synthesis.themes.slice(0, 5).map(theme => ({
      id: theme.id,
      theme: truncateEvidenceText(theme.humanTheme ?? "", 100),
      conclusion: truncateEvidenceText(theme.primaryConclusion ?? "", 115),
      convergence: theme.convergenceAssessment,
      evidenceIds: (theme.evidenceIds ?? []).slice(0, 3),
    })),
    tensions: synthesis.contradictionsAndTensions.slice(0, 3),
    timing: synthesis.timingOverview,
  };
}

export function interpretationText(
  response: Awaited<ReturnType<typeof invokeLLM>>
) {
  const content = response.choices?.[0]?.message?.content;
  return (
    typeof content === "string"
      ? content
      : (content ?? [])
          .filter(part => part.type === "text")
          .map(part => part.text)
          .join("")
  ).trim();
}

export function parseLlmJsonObject(
  rawText: string,
  errorCode = "INTERPRETATION_INVALID_JSON"
): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
  if (!cleaned) {
    throw new Error(`${errorCode}: Provider returned empty structured output.`);
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through to contextual error below
      }
    }
    throw new Error(
      `${errorCode}: Provider returned unreadable structured output.`
    );
  }
}

/** A single evidence handoff. Placement retains the original wire format; authoritative-packet sends one lossless caller-assembled packet without duplicating or truncating it. */
export async function runInterpretation(
  route: string,
  synthesis: SynthesisResult | readonly SynthesisResult[],
  request: Request,
  layout: EvidenceLayout = "complete"
): Promise<InvokeResult & { provenance?: GenerationProvenance }> {
  const ledgers = (
    Array.isArray(synthesis) ? synthesis : [synthesis]
  ) as readonly SynthesisResult[];
  if (!ledgers.length)
    throw new Error(
      `${route}_EVIDENCE_MISSING: No calculated synthesis was provided.`
    );
  const messages = [...request.messages];
  const firstUser = messages.findIndex(message => message.role === "user");
  if (layout === "authoritative-packet") {
    if (firstUser < 0) {
      throw new Error(
        `${route}_EVIDENCE_MISSING: Authoritative packet layout requires a user evidence message.`
      );
    }
    // Preserve the single lossless structured evidence packet supplied by the caller.
  } else if (layout === "placement-reference") {
    const placement = messages[firstUser];
    if (
      ledgers.length !== 1 ||
      !placement ||
      typeof placement.content !== "string"
    )
      throw new Error(
        "PLACEMENT_SYNTHESIS_EVIDENCE_MISSING: Expected one placement packet."
      );
    messages[firstUser] = {
      ...placement,
      content:
        placement.content +
        "\n\nFULL CALCULATED CHART AND METHOD OUTCOMES:\n" +
        stringifyEvidence(
          packCompactSynthesisForLLM(ledgers[0], {
            maxJudgmentChars: 75,
            maxVargaRows: 1,
            maxTransitRows: 3,
            maxHouseRows: 2,
            maxOtherRows: 2,
            preserveFullMethodRegistry: false,
          })
        ),
    };
  } else {
    const evidence = stringifyEvidence(ledgers.map(interpretationEvidence));
    const dossier = {
      role: "user" as const,
      content:
        "COMPLETE CALCULATED INTERPRETATION DOSSIER. Consider every applicable method, connecting agreement and tension to the specific question. Read each table using its matching column names. canonRefs index the canon table. Respect frames, evidence IDs and method status. Never fill gaps from inference. Previous prose is conversation context only.\n" +
        evidence,
    };
    // Preserve the domain packet and keep the current turn last in conversations.
    const index =
      firstUser < 0
        ? messages.length
        : firstUser === messages.length - 1
          ? firstUser + 1
          : messages.length - 1;
    messages.splice(index, 0, dossier);
  }
  // Apply the behavior contract to standard routes while avoiding duplicate or
  // conflicting instructions on dedicated Karmic Evolution (SOUL_JOURNEY) and LIFE_STORY routes.
  const alreadyUsesReadingBehavior = messages.some(
    message =>
      message.role === "system" &&
      typeof message.content === "string" &&
      message.content.includes("NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT")
  );
  const alreadyUsesCombinationCanon = messages.some(
    message =>
      message.role === "system" &&
      typeof message.content === "string" &&
      message.content.includes("COMBINATION INTELLIGENCE — TRADITIONAL RULES AND OPEN DISCOVERY")
  );
  // Life Story and Soul Journey have dedicated architectural system contracts;
  // never overwrite them with the Standard Behavioral WHO ARE YOU directive.
  const isLifeStory = route === "LIFE_STORY";
  const isSoulJourney = route === "SOUL_JOURNEY";
  if (isLifeStory && !alreadyUsesCombinationCanon) {
    const firstNonSystem = messages.findIndex(m => m.role !== "system");
    const insertAt = firstNonSystem < 0 ? messages.length : firstNonSystem;
    messages.splice(insertAt, 0, {
      role: "system",
      content: [
        COMBINATION_INTELLIGENCE_CANON,
        "LIFE STORY — CHRONOLOGICAL BIOGRAPHY AND DEPTH CONTRACT",
        "The dedicated Life Historian instructions control this route. Use the Genesis inquiry, complete supplied chart testimony and stage-specific timing to construct a distinct life chapter, not a psychological portrait. The Canon is shared with Who Are You, but its application here is to changing worldly circumstances across time.",
        "Aim for 6–9 substantial, connected paragraphs (roughly 600–1000 words where the evidence supports that depth). Establish the stage's opening circumstances, develop the strongest connected life domains, show turning points and their consequences, and close on the transition to the next era. Do not stretch weak evidence or repeat a central personality label just to meet length.",
        "Give supported achievements, opportunities, relationships, family responsibilities, education, work, material conditions, setbacks, recoveries and contribution their rightful place. Select the domains from the chart rather than forcing a fixed life script. Use distinct configurations and cross-method testimony to explain each development; do not manufacture dates, events, diagnoses or actual biographical knowledge.",
        "Write in direct second person using deep, honest, grounded everyday English that any regular person understands on the first read — never academic, literary, clinical, or textbook phrasing. Give MORE real-life detail using plain, clear words (real scenes of family, work, money, love, pressure, and turning points). Avoid generic motivational advice, repetitive abstractions, and canned moral endings. Keep all technical evidence in the evidence view. Preserve uncertainty for unverified past events and future possibilities, and distinguish supplied timing from symbolic inference.",
      ].join("\n\n"),
    });
  } else if (!isLifeStory && !isSoulJourney && !alreadyUsesReadingBehavior) {
    const firstNonSystem = messages.findIndex(m => m.role !== "system");
    const insertAt = firstNonSystem < 0 ? messages.length : firstNonSystem;
    messages.splice(insertAt, 0, {
      role: "system",
      content: READING_BEHAVIOR_DIRECTIVE,
    });
  }
  const requestedMaxOutputTokens =
    request.max_tokens ?? request.maxTokens ?? (isLifeStory ? 6000 : null);
  // Fingerprint the assembled messages at the shared handoff without retaining chart data or prompts.
  const finalMessages = withUniversalCommunication(messages);
  const serializedMessages = JSON.stringify(finalMessages);
  const response = await invokeLLM({
    ...request,
    ...(isLifeStory && request.max_tokens == null && request.maxTokens == null
      ? { max_tokens: 6000 }
      : {}),
    messages: finalMessages,
  });
  const finish = response.choices?.[0]?.finish_reason;
  if (
    finish &&
    !["stop", "end_turn", "stop_sequence", "completed"].includes(
      finish.toLowerCase()
    )
  )
    throw new Error(
      `${route}_INCOMPLETE: The provider truncated or stopped the interpretation (${finish}).`
    );
  if (!interpretationText(response))
    throw new Error(
      `${route}_EMPTY: The interpretation service returned no reading.`
    );
  return {
    ...response,
    provenance: {
      route,
      evidenceLayout: layout,
      sourceSnapshotIds: ledgers.map(ledger => ledger.snapshotId).filter(id => Boolean(id)),
      messageCount: finalMessages.length,
      promptChars: finalMessages.reduce((sum, message) =>
        sum + (typeof message.content === "string"
          ? message.content.length
          : (JSON.stringify(message.content)?.length ?? 0)), 0),
      promptSha256: createHash("sha256").update(serializedMessages).digest("hex"),
      requestedMaxOutputTokens,
      provider: response.provider ?? null,
      model: response.model,
      responseId: response.id,
      finishReason: finish ?? null,
      fallbackUsed: Boolean(response.fallbackUsed),
      ...(response.providerFailures?.length ? { providerFailures: response.providerFailures } : {}),
      ...(response.fallbackReason ? { fallbackReason: response.fallbackReason } : {}),
    },
  };
}
