import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { User } from "../drizzle/schema";
import {
  buildAstrologyInterpreterSystem,
  CORE_PROMPT_VERSION,
  DEEP_SYNTHESIS_METHOD,
  FULL_SYNTHESIS_STYLE,
  MASTER_INTERPRETER_PROMPT,
  MINI_SYNTHESIS_STYLE,
  PSYCHOLOGICAL_PORTRAIT_PROMPT,
  READING_BEHAVIOR_DIRECTIVE,
  SYNTHESIS_LAYERS_AND_EXAMPLES,
} from "./master-interpreter";
import { getInterpretationPromptAuditSpecs } from "./interpretation";
import { PRECISION_PLACEMENT_SYSTEM_INSTRUCTION } from "./placement-synthesis/orchestrator";
import {
  CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION,
  PLACEMENT_PROMPT_VERSION,
} from "./chartPageReading";
import { ENERGY_READING_SYSTEM_INSTRUCTION } from "./energyReading";
import { MASTER_NARRATIVE_SYSTEM_INSTRUCTION } from "./astrologyKnowledge/synthesis/narrative";
import { COMPANION_CONSTITUTION } from "./interactiveNatalCompanion";
import { HORARY_FULL_SYNTHESIS_STYLE, HORARY_SYSTEM } from "./horary";
import { LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS } from "./lifeStoryEngine";
import { SOUL_JOURNEY_SYSTEM_INSTRUCTIONS } from "./soulJourneyEngine";
import { COMBINATION_INTELLIGENCE_CANON } from "./astrologyKnowledge/canon/combinationIntelligence";

const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_ACTIVE_TOKENS = 32;
const MAX_FAILED_ATTEMPTS = 12;
const LOCKOUT_WINDOW_MS = 5 * 60 * 1000;

interface ClaimedPasscodeRecord {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

let claimedPasscode: ClaimedPasscodeRecord | null = null;
const activeTokens = new Map<string, { expiresAt: number; issuedAt: string }>();
let failedAttempts: number[] = [];

function getEnvPasscode(): string | null {
  const raw = process.env.ADMIN_AUDIT_PASSCODE;
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function constantTimeStringEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function pruneExpiredTokens(now = Date.now()) {
  for (const [token, meta] of Array.from(activeTokens.entries())) {
    if (meta.expiresAt <= now) activeTokens.delete(token);
  }
}

function pruneFailedAttempts(now = Date.now()) {
  failedAttempts = failedAttempts.filter(ts => now - ts < LOCKOUT_WINDOW_MS);
}

function issueSessionToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  pruneExpiredTokens(now);
  while (activeTokens.size >= MAX_ACTIVE_TOKENS) {
    const oldest = activeTokens.keys().next().value;
    if (!oldest) break;
    activeTokens.delete(oldest);
  }
  const token = randomBytes(32).toString("hex");
  const expiresAtMs = now + TOKEN_TTL_MS;
  activeTokens.set(token, {
    expiresAt: expiresAtMs,
    issuedAt: new Date(now).toISOString(),
  });
  return {
    token,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

export function resetPromptAuditAuthStateForTests() {
  claimedPasscode = null;
  activeTokens.clear();
  failedAttempts = [];
}

export function getPromptAuditAuthStatus(
  user: User | null | undefined,
  adminToken?: string
) {
  const envConfigured = Boolean(getEnvPasscode());
  const claimed = Boolean(claimedPasscode);
  const authorizedByRole = user?.role === "admin";
  const authorizedByToken = isValidAdminToken(adminToken);

  let mode: "env-passcode" | "claimed-passcode" | "unclaimed-first-run";
  if (envConfigured) {
    mode = "env-passcode";
  } else if (claimed) {
    mode = "claimed-passcode";
  } else {
    mode = "unclaimed-first-run";
  }

  const isProd = process.env.NODE_ENV === "production";

  return {
    authorized: authorizedByRole || authorizedByToken,
    authorizedVia: authorizedByRole
      ? ("admin-role" as const)
      : authorizedByToken
        ? ("passcode-session" as const)
        : ("none" as const),
    authMode: mode,
    requiresFirstRunClaim: !isProd && !authorizedByRole && mode === "unclaimed-first-run",
    promptVersion: CORE_PROMPT_VERSION,
  };
}

export function isValidAdminToken(token?: string | null): boolean {
  if (!token || typeof token !== "string") return false;
  const trimmed = token.trim();
  if (trimmed.length < 32) return false;
  const now = Date.now();
  pruneExpiredTokens(now);
  const entry = activeTokens.get(trimmed);
  if (!entry) return false;
  if (entry.expiresAt <= now) {
    activeTokens.delete(trimmed);
    return false;
  }
  return true;
}

export function claimAdminAuditPasscode(
  passcode: string,
  user?: User | null
): {
  token: string;
  expiresAt: string;
} {
  if (process.env.NODE_ENV === "production" && user?.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "First-run audit passcode claim is disabled in production without an administrator session or ADMIN_AUDIT_PASSCODE.",
    });
  }
  if (getEnvPasscode()) {
    throw new TRPCError({
      code: "CONFLICT",
      message:
        "An admin audit passcode is already configured in server environment settings. Use it to unlock.",
    });
  }
  if (claimedPasscode) {
    throw new TRPCError({
      code: "CONFLICT",
      message:
        "Admin audit access has already been claimed on this server. Enter the claimed passcode to unlock.",
    });
  }
  const normalized = passcode.trim();
  if (normalized.length < 10 || normalized.length > 128) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Choose an admin passcode between 10 and 128 characters.",
    });
  }
  const salt = randomBytes(16);
  const derived = scryptSync(normalized, salt, 64);
  claimedPasscode = {
    saltHex: salt.toString("hex"),
    hashHex: derived.toString("hex"),
    claimedAt: new Date().toISOString(),
  };
  return issueSessionToken();
}

export function unlockPromptAudit(passcode: string): {
  token: string;
  expiresAt: string;
} {
  const now = Date.now();
  pruneFailedAttempts(now);
  if (failedAttempts.length >= MAX_FAILED_ATTEMPTS) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message:
        "Too many unsuccessful unlock attempts. Please wait a few minutes before retrying.",
    });
  }

  const normalized = passcode.trim();
  if (!normalized || normalized.length > 128) {
    failedAttempts.push(now);
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid admin passcode.",
    });
  }

  const envPasscode = getEnvPasscode();
  let matched = false;

  if (envPasscode) {
    matched = constantTimeStringEqual(normalized, envPasscode);
  } else if (claimedPasscode) {
    const salt = Buffer.from(claimedPasscode.saltHex, "hex");
    const expectedHash = Buffer.from(claimedPasscode.hashHex, "hex");
    const candidateHash = scryptSync(normalized, salt, 64);
    matched =
      candidateHash.length === expectedHash.length &&
      timingSafeEqual(candidateHash, expectedHash);
  } else {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "No admin passcode has been set yet. Complete the first-run claim form to set one.",
    });
  }

  if (!matched) {
    failedAttempts.push(now);
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid admin passcode.",
    });
  }

  failedAttempts = [];
  return issueSessionToken();
}

export function revokePromptAuditToken(token?: string | null): { revoked: boolean } {
  if (!token) return { revoked: false };
  return { revoked: activeTokens.delete(token.trim()) };
}

export function assertAdminAuditAccess(
  user: User | null | undefined,
  adminToken?: string | null
) {
  if (user?.role === "admin") return;
  if (isValidAdminToken(adminToken)) return;
  throw new TRPCError({
    code: "FORBIDDEN",
    message:
      "Admin authentication is required to inspect live AI system prompts.",
  });
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export interface PromptDirectiveAuditItem {
  id: string;
  name: string;
  role: string;
  sourceLabel: string;
  charCount: number;
  wordCount: number;
  activeGuards: string[];
  content: string;
}

export interface ReadingSurfaceAuditItem {
  id: string;
  name: string;
  description: string;
  sourceLabel: string;
  speakTheUnspokenMode:
    | "omitted-chart-only"
    | "active-when-user-words-supplied"
    | "internal-planner";
  preProseGate: string;
  jargonPolicy: "zero-astrology-jargon" | "traditional-horary-verdict" | "internal-json-only";
  charCount: number;
  wordCount: number;
  content: string;
}

export interface FilterHealthCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PromptAuditReport {
  promptVersion: string;
  placementMiniVersion: string;
  generatedAt: string;
  summary: {
    totalCoreDirectives: number;
    totalReadingSurfaces: number;
    checksPassed: number;
    checksTotal: number;
    allChecksPassed: boolean;
  };
  filteringChecks: FilterHealthCheck[];
  automaticKillList: string[];
  coreDirectives: PromptDirectiveAuditItem[];
  readingSurfaces: ReadingSurfaceAuditItem[];
}

function detectActiveGuards(text: string): string[] {
  const guards: string[] = [];
  if (/KILL IT/i.test(text)) guards.push("KILL-IT Specificity Gate");
  if (/AUTOMATIC KILL LIST/i.test(text)) guards.push("Automatic Kill List");
  if (/RAW CATALOG SIGNAL RULE/i.test(text)) guards.push("Raw Catalog Signal Rule");
  if (/CHART-ONLY BOUNDARY|OMIT the "Speak the Unspoken"/i.test(text))
    guards.push("Chart-Only Anti-Echo Boundary");
  if (/heard,\s*seen,\s*and\s*known/i.test(text))
    guards.push("Soul-Reaching Recognition");
  if (/Keep all astrology terminology out|zero astrology terminology|Keep ALL astrology terminology out/i.test(text))
    guards.push("Zero Jargon Output");
  if (/<<<AUDIT|killedGenericDrafts|stackedWitnesses/i.test(text))
    guards.push("Pre-Prose Witness & Kill Gate");
  return guards;
}

export function buildPromptAuditReport(): PromptAuditReport {
  const interpretationSpecs = getInterpretationPromptAuditSpecs();
  const plannerAssembledSystem = buildAstrologyInterpreterSystem(
    interpretationSpecs.analysisSystem
  );
  const dedupProbe = buildAstrologyInterpreterSystem(
    `${PSYCHOLOGICAL_PORTRAIT_PROMPT}\n\n${READING_BEHAVIOR_DIRECTIVE}\n\nSurface-specific test line.`
  );

  const countOccurrences = (haystack: string, needle: string) =>
    haystack.split(needle).length - 1;

  const coreDirectives: PromptDirectiveAuditItem[] = [
    {
      id: "reading-behavior-directive",
      name: "Core Reading-Behavior & KILL-IT Contract",
      role: "Lead directive prepended to every interpreter surface",
      sourceLabel: "Master Interpreter · READING_BEHAVIOR_DIRECTIVE",
      charCount: READING_BEHAVIOR_DIRECTIVE.length,
      wordCount: wordCount(READING_BEHAVIOR_DIRECTIVE),
      activeGuards: detectActiveGuards(READING_BEHAVIOR_DIRECTIVE),
      content: READING_BEHAVIOR_DIRECTIVE,
    },
    {
      id: "psychological-portrait-prompt",
      name: "Psychological Portrait Voice & Delivery Rules",
      role: "Secondary voice contract paired beneath the lead KILL-IT contract",
      sourceLabel: "Master Interpreter · PSYCHOLOGICAL_PORTRAIT_PROMPT",
      charCount: PSYCHOLOGICAL_PORTRAIT_PROMPT.length,
      wordCount: wordCount(PSYCHOLOGICAL_PORTRAIT_PROMPT),
      activeGuards: detectActiveGuards(PSYCHOLOGICAL_PORTRAIT_PROMPT),
      content: PSYCHOLOGICAL_PORTRAIT_PROMPT,
    },
    {
      id: "master-interpreter-prompt",
      name: "Master Interpreter Combined Base Prompt",
      role: "Combined root system prompt injected by buildAstrologyInterpreterSystem()",
      sourceLabel: "Master Interpreter · MASTER_INTERPRETER_PROMPT",
      charCount: MASTER_INTERPRETER_PROMPT.length,
      wordCount: wordCount(MASTER_INTERPRETER_PROMPT),
      activeGuards: detectActiveGuards(MASTER_INTERPRETER_PROMPT),
      content: MASTER_INTERPRETER_PROMPT,
    },
    {
      id: "mini-synthesis-style",
      name: "Compact / Mini Synthesis Style",
      role: "Short-form precision contract for placements and compact Energy overview",
      sourceLabel: "Master Interpreter · MINI_SYNTHESIS_STYLE",
      charCount: MINI_SYNTHESIS_STYLE.length,
      wordCount: wordCount(MINI_SYNTHESIS_STYLE),
      activeGuards: detectActiveGuards(MINI_SYNTHESIS_STYLE),
      content: MINI_SYNTHESIS_STYLE,
    },
    {
      id: "deep-synthesis-method",
      name: "Deep Multi-Layer Reasoning Architecture",
      role: "Silent witness-stacking method for full readings and narrative chapters",
      sourceLabel: "Master Interpreter · DEEP_SYNTHESIS_METHOD",
      charCount: DEEP_SYNTHESIS_METHOD.length,
      wordCount: wordCount(DEEP_SYNTHESIS_METHOD),
      activeGuards: detectActiveGuards(DEEP_SYNTHESIS_METHOD),
      content: DEEP_SYNTHESIS_METHOD,
    },
    {
      id: "full-synthesis-style",
      name: "Full Synthesis Combined Style",
      role: "Lead KILL-IT + Psychological Portrait + Deep Reasoning stack for full readings",
      sourceLabel: "Master Interpreter · FULL_SYNTHESIS_STYLE",
      charCount: FULL_SYNTHESIS_STYLE.length,
      wordCount: wordCount(FULL_SYNTHESIS_STYLE),
      activeGuards: detectActiveGuards(FULL_SYNTHESIS_STYLE),
      content: FULL_SYNTHESIS_STYLE,
    },
    {
      id: "synthesis-layers-and-examples",
      name: "Silent Multi-Layer Synthesis Directive",
      role: "Cross-tradition silent reasoning instruction with zero jargon leak",
      sourceLabel: "Master Interpreter · SYNTHESIS_LAYERS_AND_EXAMPLES",
      charCount: SYNTHESIS_LAYERS_AND_EXAMPLES.length,
      wordCount: wordCount(SYNTHESIS_LAYERS_AND_EXAMPLES),
      activeGuards: detectActiveGuards(SYNTHESIS_LAYERS_AND_EXAMPLES),
      content: SYNTHESIS_LAYERS_AND_EXAMPLES,
    },
    {
      id: "combination-intelligence-canon",
      name: "Cross-Tradition Combination Intelligence Canon",
      role: "Open-ended Jyotish, Arabic-Persian, Hellenistic & Modern configuration grammar shared across Whole-Chart & Life Story readings",
      sourceLabel: "Astrology Knowledge Canon · COMBINATION_INTELLIGENCE_CANON",
      charCount: COMBINATION_INTELLIGENCE_CANON.length,
      wordCount: wordCount(COMBINATION_INTELLIGENCE_CANON),
      activeGuards: ["Cross-Tradition Combination Grammar", "Open Discovery / Anti-Fabrication"],
      content: COMBINATION_INTELLIGENCE_CANON,
    },
  ];

  const readingSurfaces: ReadingSurfaceAuditItem[] = [
    {
      id: "precision-placement-synthesis",
      name: "Precision Placement Synthesis",
      description:
        "Two-paragraph individual placement reading (major planets, angles, nodes, and minor bodies) with strict [evidence: ...] tracing and private pre-prose <<<AUDIT>>> gate.",
      sourceLabel: "Placement Synthesis Orchestrator",
      speakTheUnspokenMode: "omitted-chart-only",
      preProseGate: "<<<AUDIT WITNESSES / KILLED / THESIS AUDIT>>> stripped before display",
      jargonPolicy: "zero-astrology-jargon",
      charCount: PRECISION_PLACEMENT_SYSTEM_INSTRUCTION.length,
      wordCount: wordCount(PRECISION_PLACEMENT_SYSTEM_INSTRUCTION),
      content: PRECISION_PLACEMENT_SYSTEM_INSTRUCTION,
    },
    {
      id: "chart-page-placement-minis",
      name: "Chart Page Placement Minis",
      description:
        "Compact one-paragraph placement cards on the Natal & Transit chart pages using strict JSON schema with mandatory pre-prose witness stacking and killed drafts.",
      sourceLabel: "Chart Page Reading Engine",
      speakTheUnspokenMode: "omitted-chart-only",
      preProseGate: "JSON fields: stackedWitnesses → killedGenericDrafts → controllingThesis → paragraph",
      jargonPolicy: "zero-astrology-jargon",
      charCount: CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION.length,
      wordCount: wordCount(CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION),
      content: CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION,
    },
    {
      id: "energy-read",
      name: "Current Energy Overview",
      description:
        "Daily headline + 3-paragraph natal-vs-transit synthesis using major natal aspects, depth methods, fixed stars, and Hermetic Lots.",
      sourceLabel: "Energy Reading Engine",
      speakTheUnspokenMode: "omitted-chart-only",
      preProseGate: "JSON fields: stackedWitnesses → killedGenericDrafts → headline & paragraphs",
      jargonPolicy: "zero-astrology-jargon",
      charCount: ENERGY_READING_SYSTEM_INSTRUCTION.length,
      wordCount: wordCount(ENERGY_READING_SYSTEM_INSTRUCTION),
      content: ENERGY_READING_SYSTEM_INSTRUCTION,
    },
    {
      id: "master-narrative",
      name: "Complete Reading & Master Narrative",
      description:
        "Long-form multi-section life synthesis uniting all calculated chart systems into flowing human prose.",
      sourceLabel: "Master Narrative Synthesizer",
      speakTheUnspokenMode: "active-when-user-words-supplied",
      preProseGate: "Silent witness intersection + KILL-IT rejection prior to each section",
      jargonPolicy: "zero-astrology-jargon",
      charCount: MASTER_NARRATIVE_SYSTEM_INSTRUCTION.length,
      wordCount: wordCount(MASTER_NARRATIVE_SYSTEM_INSTRUCTION),
      content: MASTER_NARRATIVE_SYSTEM_INSTRUCTION,
    },
    {
      id: "reading-planner",
      name: "Silent Reading Planner (12-Chapter Architecture)",
      description:
        "Hidden first-pass JSON planner that identifies 4–6 converging threads, 2–4 real tensions, and non-overlapping chapter angles before chapter writers run.",
      sourceLabel: "Interpretation Planner · ANALYSIS_SYSTEM",
      speakTheUnspokenMode: "internal-planner",
      preProseGate: "Internal JSON planner (threads + tensions + chapter angles)",
      jargonPolicy: "internal-json-only",
      charCount: plannerAssembledSystem.length,
      wordCount: wordCount(plannerAssembledSystem),
      content: plannerAssembledSystem,
    },
    {
      id: "interactive-natal-companion",
      name: "Interactive Natal Companion",
      description:
        "Conversational chart Q&A using pure calculated witnesses (generic catalog blurbs stripped) and conditional Speak-the-Unspoken observation on verbatim user words.",
      sourceLabel: "Interactive Natal Companion · COMPANION_CONSTITUTION",
      speakTheUnspokenMode: "active-when-user-words-supplied",
      preProseGate: "Silent dossier reasoning + verbatim user-wording check",
      jargonPolicy: "zero-astrology-jargon",
      charCount: COMPANION_CONSTITUTION.length,
      wordCount: wordCount(COMPANION_CONSTITUTION),
      content: COMPANION_CONSTITUTION,
    },
    {
      id: "life-story-engine",
      name: "Chronological Life Story Engine (70/30 Vedic)",
      description:
        "70% Vedic karmic life journey / 30% behavioral turning-point biography grounded in overlapping Vimshottari Mahadasha/Antardasha windows, Period Lord rulership/occupation/Graha Drishti, Rahu/Ketu soul-evolution axis, Atmakaraka, Ashtakavarga, Planet Persona Matrix, and structured Genesis JSON witness/kill gate.",
      sourceLabel: "Life Story Engine · LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS",
      speakTheUnspokenMode: "omitted-chart-only",
      preProseGate: "Structured Genesis JSON: stackedWitnesses / killedGenericDrafts / soulEvolutionArc / beats[] with traceable evidence IDs",
      jargonPolicy: "zero-astrology-jargon",
      charCount: LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.length,
      wordCount: wordCount(LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS),
      content: LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS,
    },
    {
      id: "soul-journey-engine",
      name: "Soul Journey Engine (23-Layer Matrix · Configuration Intelligence · 70/30 Vedic)",
      description:
        "Dedicated Vedic-led Soul Journey decoupled from Standard Behavioral ('WHO ARE YOU') mode. Synthesizes a single authoritative lossless packet ranked by the deterministic Configuration Intelligence Engine across all 23 honest astrological layers (separating calculated Arabic Manazil from custom projected Chinese Xiu, and strictly isolating natal blueprints from live transits), enforced by a deterministic post-generation KILL-IT & chronological acceptance gate.",
      sourceLabel: "Soul Journey Engine · SOUL_JOURNEY_SYSTEM_INSTRUCTIONS",
      speakTheUnspokenMode: "omitted-chart-only",
      preProseGate: "Configuration Intelligence Engine + Structured 3-Level / 6-Chapter JSON + Deterministic Acceptance Validator",
      jargonPolicy: "zero-astrology-jargon",
      charCount: SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.length,
      wordCount: wordCount(SOUL_JOURNEY_SYSTEM_INSTRUCTIONS),
      content: SOUL_JOURNEY_SYSTEM_INSTRUCTIONS,
    },
    {
      id: "horary-reading",
      name: "Horary Reading Engine",
      description:
        "Traditional horary verdict system combining classical significator judgment, perfection testimony, and the KILL-IT spoken-insight filter.",
      sourceLabel: "Horary Engine · HORARY_SYSTEM",
      speakTheUnspokenMode: "active-when-user-words-supplied",
      preProseGate: "Traditional verdict + radicality + reception testimony before prose",
      jargonPolicy: "traditional-horary-verdict",
      charCount: HORARY_SYSTEM.length,
      wordCount: wordCount(HORARY_SYSTEM),
      content: HORARY_SYSTEM,
    },
  ];

  const filteringChecks: FilterHealthCheck[] = [
    {
      id: "kill-it-lead-position",
      label: "KILL-IT contract leads Master & Full Synthesis prompts",
      passed:
        MASTER_INTERPRETER_PROMPT.startsWith(READING_BEHAVIOR_DIRECTIVE) &&
        FULL_SYNTHESIS_STYLE.startsWith(READING_BEHAVIOR_DIRECTIVE),
      detail:
        "Ensures the specificity filter overrides softer voice wrappers instead of getting buried below them.",
    },
    {
      id: "dedup-system-assembly",
      label: "System prompt builder deduplicates repeated base contracts",
      passed:
        countOccurrences(dedupProbe, READING_BEHAVIOR_DIRECTIVE) === 1 &&
        countOccurrences(dedupProbe, PSYCHOLOGICAL_PORTRAIT_PROMPT) === 1,
      detail:
        "Prevents bloated duplicated system blocks from diluting model attention on downstream surfaces.",
    },
    {
      id: "automatic-kill-list",
      label: "Automatic Kill List blocks recurring generic clichés",
      passed:
        READING_BEHAVIOR_DIRECTIVE.includes("AUTOMATIC KILL LIST") &&
        READING_BEHAVIOR_DIRECTIVE.includes("a sharp, probing mind") &&
        READING_BEHAVIOR_DIRECTIVE.includes("gifted at naming the unspoken"),
      detail:
        "Explicitly forbids generic analytical flattery and prompt-phrase echoes from surviving into reader output.",
    },
    {
      id: "raw-catalog-signal-rule",
      label: "Raw Catalog Signal Rule prevents deterministic template paraphrasing",
      passed: READING_BEHAVIOR_DIRECTIVE.includes("RAW CATALOG SIGNAL RULE"),
      detail:
        "Forces the interpreter to treat engine summary strings as raw symbolic signals rather than copyable personality blurbs.",
    },
    {
      id: "chart-only-anti-echo-boundary",
      label: "Chart-Only Boundary disables Speak-the-Unspoken when no user message exists",
      passed:
        READING_BEHAVIOR_DIRECTIVE.includes("CHART-ONLY BOUNDARY") &&
        CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION.includes("CHART-ONLY surface") &&
        ENERGY_READING_SYSTEM_INSTRUCTION.includes("CHART-ONLY surface"),
      detail:
        "Stops chart-only surfaces from hallucinating 'naming the unspoken' traits when the user never wrote a prompt.",
    },
    {
      id: "soul-reaching-standard",
      label: "Soul-Reaching Recognition standard active (heard, seen, known)",
      passed:
        READING_BEHAVIOR_DIRECTIVE.includes("heard, seen, and known") &&
        PRECISION_PLACEMENT_SYSTEM_INSTRUCTION.includes("soul-reaching") &&
        CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION.includes("heard, seen, and known") &&
        ENERGY_READING_SYSTEM_INSTRUCTION.includes("heard, seen, and known") &&
        COMPANION_CONSTITUTION.includes("heard, seen, and known"),
      detail:
        "Balances fearless precision with warmth, gravity, and moral clarity across every major reading surface.",
    },
    {
      id: "no-stale-aspect-contradiction",
      label: "Stale 'no natal-to-natal aspects calculated' contradiction eliminated",
      passed:
        !/no\s+(?:aspects\s+between\s+natal\s+planets|natal-to-natal\s+aspects)\s+were\s+calculated/i.test(
          interpretationSpecs.analysisSystem
        ),
      detail:
        "Planner now explicitly instructs the model to intersect real calculated natal-to-natal aspects rather than ignoring them.",
    },
    {
      id: "pre-prose-gates-enabled",
      label: "Pre-prose witness stacking & KILL-IT gates enforced on key short surfaces",
      passed:
        PRECISION_PLACEMENT_SYSTEM_INSTRUCTION.includes("<<<AUDIT") &&
        CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION.includes("killedGenericDrafts") &&
        ENERGY_READING_SYSTEM_INSTRUCTION.includes("killedGenericDrafts"),
      detail:
        "Forces explicit witness collision and generic-draft rejection before a single reader-facing sentence is written.",
    },
    {
      id: "life-story-wired-with-kill-it",
      label: "Life Story Engine leads with 70/30 Vedic KILL-IT contract & structured witness gate",
      passed:
        LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.startsWith(READING_BEHAVIOR_DIRECTIVE) &&
        LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.includes("stackedWitnesses") &&
        LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.includes("leadingVedicEvidence") &&
        LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.includes("CHART-ONLY surface"),
      detail:
        "Ensures chronological Life Story chapters deliver 70% Vedic karmic life journey & 30% behavioral turning points with traceable evidence IDs.",
    },
    {
      id: "horary-clarity-preserved",
      label: "Horary surface preserves traditional verdict + KILL-IT filter",
      passed:
        HORARY_SYSTEM.includes(HORARY_FULL_SYNTHESIS_STYLE) &&
        HORARY_SYSTEM.includes(READING_BEHAVIOR_DIRECTIVE),
      detail:
        "Keeps classical horary radicality and significator judgment intact while sharpening spoken delivery.",
    },
    {
      id: "combination-canon-and-medical-boundary",
      label: "Open Combination Intelligence Canon, 70/30 Vedic Soul-Evolution standard, Who Are You mode & non-medical boundaries active",
      passed:
        MASTER_INTERPRETER_PROMPT.includes("COMBINATION INTELLIGENCE — TRADITIONAL RULES AND OPEN DISCOVERY") &&
        READING_BEHAVIOR_DIRECTIVE.includes("VEDIC-LED KARMIC SOUL EVOLUTION & DESTINY STANDARD") &&
        READING_BEHAVIOR_DIRECTIVE.includes("WHO ARE YOU — WHOLE-CHART HOMEPAGE MODE") &&
        READING_BEHAVIOR_DIRECTIVE.includes("Never infer a symptom, disease") &&
        LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS.includes("COMBINATION INTELLIGENCE — TRADITIONAL RULES AND OPEN DISCOVERY"),
      detail:
        "Confirms 70/30 Vedic karmic soul-evolution weighting and cross-tradition combination intelligence are active without relaxing medical or fabrication safeguards.",
    },
    {
      id: "soul-journey-karmic-module",
      label: "Soul Journey module runs decoupled Vedic-led Configuration Intelligence with KILL-IT gate & 3-level architecture",
      passed:
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("COMPLETE NATAL EVIDENCE MATRIX") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("CONFIGURATION INTELLIGENCE") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("interpretive conclusion level") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("THREE LEVELS OF INTELLIGENCE") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("stackedWitnesses") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("threeLevelSummary") &&
        SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("soulEvolutionArc") &&
        !SOUL_JOURNEY_SYSTEM_INSTRUCTIONS.includes("WHO ARE YOU — WHOLE-CHART HOMEPAGE MODE"),
      detail:
        "Verifies the Soul Journey module is decoupled from Western behavioral 'WHO ARE YOU' framing, ranks interconnected configurations via the deterministic Configuration Intelligence Engine, separates permanent destiny from current timing, and enforces conclusion-level 70% Vedic / 30% Western weighting.",
    },
  ];

  const checksPassed = filteringChecks.filter(check => check.passed).length;

  return {
    promptVersion: CORE_PROMPT_VERSION,
    placementMiniVersion: PLACEMENT_PROMPT_VERSION,
    generatedAt: new Date().toISOString(),
    summary: {
      totalCoreDirectives: coreDirectives.length,
      totalReadingSurfaces: readingSurfaces.length,
      checksPassed,
      checksTotal: filteringChecks.length,
      allChecksPassed: checksPassed === filteringChecks.length,
    },
    filteringChecks,
    automaticKillList: [
      "a sharp, probing mind",
      "never satisfied with surface-level",
      "deeply invested in your convictions",
      "you value authenticity / depth",
      "gifted at naming the unspoken",
      "quiet strength",
      "complex inner world",
      "rare intensity",
      "natural magnetism",
      "X-ray mental focus",
      "probing motives",
      "unspoken dynamics",
    ],
    coreDirectives,
    readingSurfaces,
  };
}
