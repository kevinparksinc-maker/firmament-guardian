import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { User } from "../drizzle/schema";
import { buildAstrologyInterpreterSystem, CORE_PROMPT_VERSION, MASTER_INTERPRETER_PROMPT } from "./master-interpreter";
import { withUniversalCommunication } from "./astrologyKnowledge/synthesis/communicationPolicy";
import { getInterpretationPromptAuditSpecs } from "./interpretation";
import { PRECISION_PLACEMENT_SYSTEM_INSTRUCTION } from "./placement-synthesis/orchestrator";
import {
  CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION,
  PLACEMENT_PROMPT_VERSION,
} from "./chartPageReading";
import { ENERGY_READING_SYSTEM_INSTRUCTION } from "./energyReading";
import { MASTER_NARRATIVE_SYSTEM_INSTRUCTION } from "./astrologyKnowledge/synthesis/narrative";
import { COMPANION_CONSTITUTION } from "./interactiveNatalCompanion";
import { HORARY_SYSTEM } from "./horary";
import { LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS } from "./lifeStoryEngine";
import { SOUL_JOURNEY_SYSTEM_INSTRUCTIONS } from "./soulJourneyEngine";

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
  jargonPolicy: "mechanism-explicit" | "traditional-horary-verdict" | "internal-json-only";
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

export function buildPromptAuditReport(): PromptAuditReport {
  const master = MASTER_INTERPRETER_PROMPT;
  const planner = buildAstrologyInterpreterSystem(getInterpretationPromptAuditSpecs().analysisSystem);
  const coreDirectives: PromptDirectiveAuditItem[] = [{
    id: "reading-behavior-directive",
    name: "Genesis Master Interpretation Directive",
    role: "Sole system-level interpretation authority; feature scope and schemas are request context",
    sourceLabel: "server/astrologerDirective.ts",
    charCount: master.length,
    wordCount: wordCount(master),
    activeGuards: ["Complete applicable Canon synthesis", "Evidence integrity", "Symbolic uncertainty"],
    content: master,
  }];
  const specs = [
    ["precision-placement-synthesis", "Precision Placement Synthesis", "Selected placement and relevant chart relationships; exact claim evidence annotations", "Placement Synthesis Orchestrator", PRECISION_PLACEMENT_SYSTEM_INSTRUCTION, "omitted-chart-only", "mechanism-explicit"],
    ["chart-page-placement-minis", "Natal & Transit Placement Cards", "Selected placement interpretation in the existing JSON schema", "Chart Page Reading", CHART_PAGE_PLACEMENT_SYSTEM_INSTRUCTION, "omitted-chart-only", "mechanism-explicit"],
    ["energy-read", "Current Energy Overview", "Active sky and natal contacts in the existing Energy JSON schema", "Energy Reading", ENERGY_READING_SYSTEM_INSTRUCTION, "omitted-chart-only", "mechanism-explicit"],
    ["master-narrative", "Complete Reading & Master Narrative", "Complete chart or requested reading scope", "Master Narrative", MASTER_NARRATIVE_SYSTEM_INSTRUCTION, "active-when-user-words-supplied", "mechanism-explicit"],
    ["reading-planner", "Reading Planner", "Internal structured planning; not an independent narrative authority", "Interpretation Planner", planner, "internal-planner", "internal-json-only"],
    ["interactive-natal-companion", "Interactive Natal Companion", "Current question and supplied conversation context", "Interactive Natal Companion", COMPANION_CONSTITUTION, "active-when-user-words-supplied", "mechanism-explicit"],
    ["life-story-engine", "Chronological Life Story", "Selected life stage, supplied timing and the 70/30 lens", "Life Story", LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS, "omitted-chart-only", "mechanism-explicit"],
    ["soul-journey-engine", "Soul Journey", "Lifetime Karmic Evolution with six display chapters and traceable timing", "Soul Journey", SOUL_JOURNEY_SYSTEM_INSTRUCTIONS, "omitted-chart-only", "mechanism-explicit"],
    ["horary-reading", "Horary Reading", "Original question chart authority and Horary response format", "Horary", HORARY_SYSTEM, "active-when-user-words-supplied", "traditional-horary-verdict"],
  ] as const;
  const readingSurfaces: ReadingSurfaceAuditItem[] = specs.map(([id, name, description, sourceLabel, content, speakTheUnspokenMode, jargonPolicy]) => ({
    id, name, description, sourceLabel, speakTheUnspokenMode, jargonPolicy,
    preProseGate: "Shared master directive; feature evidence and response contract preserved",
    charCount: content.length, wordCount: wordCount(content), content,
  }));
  const sample = withUniversalCommunication([{ role: "system", content: master + "\n" + master + "\nReturn the selected schema." }, { role: "user", content: "Chart evidence" }]);
  const assembled = readingSurfaces.map(surface => withUniversalCommunication([{ role: "system", content: surface.content }, { role: "user", content: "Chart evidence" }]));
  const conflicting = readingSurfaces.filter(surface => /keep (?:all )?astrolog(?:ical|y) (?:terms|terminology) out|zero astrology (?:jargon|terminology)|no Sanskrit terms/i.test(surface.content));
  const filteringChecks: FilterHealthCheck[] = [
    { id: "single-master", label: "One exact Genesis system directive", passed: assembled.every(messages => messages.filter(m => m.role === "system").length === 1 && messages[0].content === master), detail: "Checks registered reader-facing surface assembly; not a live model coverage test." },
    { id: "dedup-system-assembly", label: "Repeated master text removed", passed: sample.filter(m => m.role === "system").length === 1 && sample[0].content === master && sample.every((m, i) => i === 0 || typeof m.content !== "string" || !m.content.includes(master)), detail: "No repeated master instruction in route context." },
    { id: "feature-context-preserved", label: "Feature schema and chart evidence retained", passed: sample.some(m => m.role === "user" && typeof m.content === "string" && m.content.includes("Return the selected schema.")) && sample.some(m => m.role === "user" && m.content === "Chart evidence"), detail: "Preserves the technical response contract without introducing another system authority." },
    { id: "no-stale-language-ban", label: "No competing astrology vocabulary ban in registered contracts", passed: conflicting.length === 0, detail: conflicting.length ? conflicting.map(s => s.name).join(", ") : "The master directive controls interpretation and explanation of named mechanisms." },
  ];
  const checksPassed = filteringChecks.filter(check => check.passed).length;
  return {
    promptVersion: CORE_PROMPT_VERSION,
    placementMiniVersion: PLACEMENT_PROMPT_VERSION,
    generatedAt: new Date().toISOString(),
    summary: {
      totalCoreDirectives: coreDirectives.length,
      totalReadingSurfaces: readingSurfaces.length,
      checksPassed, checksTotal: filteringChecks.length,
      allChecksPassed: checksPassed === filteringChecks.length,
    },
    filteringChecks,
    automaticKillList: [],
    coreDirectives,
    readingSurfaces,
  };
}
