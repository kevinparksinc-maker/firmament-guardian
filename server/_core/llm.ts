import { GoogleGenAI } from "@google/genai";
import { ENV } from "./env";

export type Role = "system" | "user" | "assistant" | "tool" | "function";

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4" ;
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  model?: string;
  provider?: "gemini";
  signal?: AbortSignal;
  /** Per-request timeout for provider response headers. */
  timeoutMs?: number;
  thinking?: Record<string, unknown>;
  reasoning?: Record<string, unknown>;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type ProviderFailure = {
  provider: FreeProviderId;
  code: string;
  status: string;
  finishReason: string | null;
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  provider?: "gemini" | "groq" | "openrouter";
  primaryModelAttempted?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  providerFailures?: ProviderFailure[];
  durationMs?: number;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }

  if (part.type === "text") {
    return part;
  }

  if (part.type === "image_url") {
    return part;
  }

  if (part.type === "file_url") {
    return part;
  }

  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");

    return {
      role,
      name,
      tool_call_id,
      content,
    };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);

  // If there's only text content, collapse to a single string for compatibility
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text,
    };
  }

  return {
    role,
    name,
    content: contentParts,
  };
};

const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): "none" | "auto" | ToolChoiceExplicit | undefined => {
  if (!toolChoice) return undefined;

  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }

  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }

    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }

    return {
      type: "function",
      function: { name: tools[0].function.name },
    };
  }

  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name },
    };
  }

  return toolChoice;
};

const assertApiKey = () => {
  if (!ENV.groqApiKey && !ENV.geminiApiKey && !ENV.openrouterApiKey) {
    throw new Error("AI_FREE_PROVIDER_UNCONFIGURED: Configure GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY.");
  }
};

const contentToText = (content: Message["content"]): string =>
  ensureArray(content).map(part => typeof part === "string" ? part : part.type === "text" ? part.text : "").join("\n");

const responseContentToText = (content: unknown): string => {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map(part => {
    if (typeof part === "string") return part;
    return part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "";
  }).filter(Boolean).join("\n");
};

// All interpretation callers use this adapter, including legacy Claude model hints.
// A Groq failure stays a Groq failure: never fall through to paid providers.
async function invokeGroq(params: InvokeParams, apiKey: string = ENV.groqApiKey): Promise<InvokeResult> {
  const messages = params.messages.map(message => {
    const { name: _name, ...normalized } = normalizeMessage(message);
    if (ensureArray(message.content).some(part => typeof part !== "string" && part.type !== "text")) {
      throw new Error("GROQ_UNSUPPORTED_CONTENT: The configured interpreter accepts text only.");
    }
    return normalized;
  });
  const payload: Record<string, unknown> = {
    model: ENV.groqModel,
    messages,
    max_completion_tokens: params.max_tokens ?? params.maxTokens ?? 4096,
  };
  if (ENV.groqModel.startsWith("openai/gpt-oss-")) {
    payload.reasoning_effort = "medium";
    payload.include_reasoning = false;
  }
  if (params.tools?.length) payload.tools = params.tools;
  const toolChoice = normalizeToolChoice(params.toolChoice ?? params.tool_choice, params.tools);
  if (toolChoice) payload.tool_choice = toolChoice;
  const format = normalizeResponseFormat(params);
  if (format) payload.response_format = format;
  let response = await fetchWithBackoff("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(payload),
    signal: params.signal,
    timeoutMs: params.timeoutMs,
  });
  let safeCode="";
  if(response.status===400){
    try { const body=await response.clone().json() as {error?:{code?:unknown}};
      const code=body.error?.code;
      if(typeof code==="string" && ["json_validate_failed","invalid_request_error","model_not_found","model_decommissioned","unsupported_parameter"].includes(code)) safeCode=code;
    } catch { /* Never expose a provider body that might echo the chart. */ }
    if(safeCode==="json_validate_failed" && format && !params.tools?.length){
      // Retry only a provider JSON-generation failure, once. The caller's JSON
      // parser and evidence validation still apply to the returned text.
      delete payload.response_format;
      response=await fetchWithBackoff("https://api.groq.com/openai/v1/chat/completions",{
        method:"POST",headers:{"content-type":"application/json",authorization:`Bearer ${apiKey}`},body:JSON.stringify(payload),signal:params.signal,timeoutMs:params.timeoutMs,
      });
    }
  }
  if (!response.ok) {
    // Provider response bodies can echo private chart prompts; expose only status.
    const retryAfter = response.headers.get("retry-after");
    throw new Error(`GROQ_REQUEST_FAILED: HTTP ${response.status}${safeCode ? ` (${safeCode})` : ""}. ${response.status === 429
      ? `Groq usage limit reached.${retryAfter ? ` Retry after ${retryAfter} seconds.` : " Try again later."}`
      : response.status === 401 ? "Check GROQ_API_KEY in the server environment."
      : response.status === 413 ? "This reading exceeds the Groq account request limit."
      : "Groq could not complete this reading; check account limits and model access."}`);
  }
  const groqStartMs = Date.now();
  const result = await response.json() as InvokeResult;
  const choice = result.choices?.[0];
  if (choice?.finish_reason === "length") {
    throw new Error("GROQ_INCOMPLETE_READING: The response reached its token limit. Request a shorter section.");
  }
  if (!responseContentToText(choice?.message?.content).trim() && !choice?.message?.tool_calls?.length) {
    throw new Error("GROQ_EMPTY_READING: Groq returned no interpretation.");
  }
  return {
    ...result,
    provider: "groq",
    primaryModelAttempted: ENV.groqModel,
    fallbackUsed: false,
    durationMs: Date.now() - groqStartMs,
  };
}

const normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema,
}: {
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
}):
  | { type: "json_schema"; json_schema: JsonSchema }
  | { type: "text" }
  | { type: "json_object" }
  | undefined => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (
      explicitFormat.type === "json_schema" &&
      !explicitFormat.json_schema?.schema
    ) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
    }
    return explicitFormat;
  }

  const schema = outputSchema || output_schema;
  if (!schema) return undefined;

  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }

  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...(typeof schema.strict === "boolean" ? { strict: schema.strict } : {}),
    },
  };
};

const RETRY_MAX_RETRIES = 4;
const RETRY_BASE_DELAY_MS = 500;
const RETRY_MAX_DELAY_MS = 30_000;
const LLM_REQUEST_TIMEOUT_MS = 150_000;

export const GEMINI_PRIMARY_MODEL = "gemini-3-flash-preview";
export const GEMINI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
export const GEMINI_TERTIARY_MODEL = "gemini-4-hydrogen";

type FreeProviderId = "gemini" | "groq" | "openrouter";

function freeProviderOrder(): FreeProviderId[] {
  const providers: FreeProviderId[] = [];
  if (ENV.geminiApiKey) providers.push("gemini");
  if (ENV.groqApiKey) providers.push("groq");
  if (ENV.openrouterApiKey) providers.push("openrouter");
  return providers;
}

export function getLLMProviderStatus() {
  const ordered = freeProviderOrder();
  const configuredModel = ENV.geminiModel?.trim();
  const geminiModels = ENV.geminiApiKey
    ? configuredModel
      ? configuredModel === GEMINI_PRIMARY_MODEL
        ? [GEMINI_PRIMARY_MODEL]
        : [configuredModel, GEMINI_PRIMARY_MODEL]
      : [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL, GEMINI_TERTIARY_MODEL]
    : [];
  return {
    configured: ordered.length > 0,
    provider: ordered[0] ?? "unconfigured",
    fallbackProviders: ordered.slice(1),
    geminiModels,
    requestTimeoutMs: LLM_REQUEST_TIMEOUT_MS,
    maxRetries: RETRY_MAX_RETRIES,
  } as const;
}

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

const sleep = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new Error("LLM request aborted."));
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      reject(signal?.reason ?? new Error("LLM request aborted."));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });

const parseRetryAfter = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
};

// Equal-jitter exponential backoff. The cap/2 floor guarantees a minimum
// delay so a misbehaving caller loop slows down instead of hammering the
// upstream while it keeps returning errors.
const computeBackoffDelay = (
  attempt: number,
  retryAfterMs?: number
): number => {
  const cap = Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);
  const jittered = cap / 2 + Math.random() * (cap / 2);
  return Math.min(Math.max(jittered, retryAfterMs ?? 0), RETRY_MAX_DELAY_MS);
};

// Retries non-2xx responses and network errors with exponential backoff, then
// returns the final Response so callers keep their existing error handling.
const fetchWithBackoff = async (
  url: string,
  init: FetchInit & { timeoutMs?: number }
): Promise<Response> => {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    try {
      if (init.signal?.aborted) throw init.signal.reason ?? new Error("LLM request aborted.");
      const controller = new AbortController();
      const onAbort = () => controller.abort(init.signal?.reason);
      init.signal?.addEventListener("abort", onAbort, { once: true });
      const timeoutMs = init.timeoutMs ?? LLM_REQUEST_TIMEOUT_MS;
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let response: Response;
      try {
        const { timeoutMs: _timeoutMs, ...requestInit } = init;
        try {
          response = await fetch(url, { ...requestInit, signal: controller.signal });
        } catch (error) {
          if (controller.signal.aborted && !init.signal?.aborted) {
            throw new Error(`AI_REQUEST_TIMEOUT: The AI service did not respond within ${Math.round(timeoutMs / 1000)} seconds. Retry this summary.`, { cause: error });
          }
          throw error;
        }
      } finally {
        clearTimeout(timeout);
        init.signal?.removeEventListener("abort", onAbort);
      }
      // Preserve the original body for billing, invalid-input and auth errors.
      // Repeating a rejected 400 request hides the useful provider explanation.
      if (response.ok || ![408, 409, 429, 500, 502, 503, 504, 529].includes(response.status) || attempt === RETRY_MAX_RETRIES) {
        return response;
      }

      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after")
      );
      try {
        await response.body?.cancel();
      } catch {
        // Body already settled; nothing to clean up.
      }
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status}`
      );
      await sleep(computeBackoffDelay(attempt, retryAfterMs), init.signal);
    } catch (error) {
      lastError = error;
      if (init.signal?.aborted || attempt === RETRY_MAX_RETRIES ||
          (error instanceof Error && error.message.startsWith("AI_REQUEST_TIMEOUT:"))) throw error;
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error`
      );
      await sleep(computeBackoffDelay(attempt), init.signal);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("LLM request failed after exhausting retries");
};

function isFallbackEligibleProviderError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return false;
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (
    /GROQ_UNSUPPORTED_CONTENT|GROQ_EMPTY_READING|GROQ_INCOMPLETE_READING|Check GROQ_API_KEY|invalid_request_error|model_decommissioned|unsupported_parameter|tool_choice/i.test(
      message
    )
  ) {
    return false;
  }
  // Never fall over on explicit client 400 validation errors (e.g. billing/bad payload)
  if (/Anthropic invoke failed:\s*400\b|HTTP 400\b|API_KEY_INVALID/i.test(message)) {
    return false;
  }
  return /429|413|500|502|503|504|529|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|Deadline expired|AI_RATE_LIMIT|UNAVAILABLE|AI_REQUEST_TIMEOUT|AI_EMPTY_RESPONSE|NOT_FOUND|ECONNRESET|ETIMEDOUT|fetch failed|network/i.test(
    message
  );
}

const geminiModelCooldownUntil = new Map<string, number>();
let geminiQueueTail: Promise<void> = Promise.resolve();
let geminiLastCompletedAt = 0;

async function withGeminiConcurrencySlot<T>(
  signal: AbortSignal | undefined,
  fn: () => Promise<T>
): Promise<T> {
  if (signal?.aborted) {
    throw signal.reason ?? new Error("LLM request aborted.");
  }
  const previous = geminiQueueTail;
  let release!: () => void;
  geminiQueueTail = new Promise<void>(resolve => {
    release = resolve;
  });

  let acquired = false;
  try {
    await new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? new Error("LLM request aborted."));
        return;
      }
      const onAbort = () => reject(signal?.reason ?? new Error("LLM request aborted."));
      signal?.addEventListener("abort", onAbort, { once: true });
      previous.finally(() => {
        signal?.removeEventListener("abort", onAbort);
        if (signal?.aborted) {
          reject(signal.reason ?? new Error("LLM request aborted."));
        } else {
          acquired = true;
          resolve();
        }
      });
    });

    const isTestEnv = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
    if (!isTestEnv && geminiLastCompletedAt > 0) {
      const gapMs = 400 - (Date.now() - geminiLastCompletedAt);
      if (gapMs > 0) {
        await sleep(gapMs, signal);
      }
    }

    return await fn();
  } finally {
    if (acquired) {
      geminiLastCompletedAt = Date.now();
      release();
    } else {
      previous.finally(() => release());
    }
  }
}

async function invokeGemini(params: InvokeParams): Promise<InvokeResult> {
  return withGeminiConcurrencySlot(params.signal, () => invokeGeminiInner(params));
}

async function invokeGeminiInner(params: InvokeParams): Promise<InvokeResult> {
  const configuredModel = ENV.geminiModel?.trim();
  const explicitGeminiModel =
    params.model &&
    params.model.startsWith("gemini-") &&
    params.model !== "gemini-3.8-flash"
      ? params.model
      : undefined;
  const baseCandidates = explicitGeminiModel
    ? Array.from(new Set([explicitGeminiModel, GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL, GEMINI_TERTIARY_MODEL]))
    : configuredModel
      ? configuredModel === GEMINI_PRIMARY_MODEL
        ? [GEMINI_PRIMARY_MODEL]
        : [configuredModel, GEMINI_PRIMARY_MODEL]
      : [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL, GEMINI_TERTIARY_MODEL];

  const isTestEnv = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
  const now = Date.now();
  const primaryModelAttempted = baseCandidates[0];
  const modelCandidates =
    !isTestEnv && baseCandidates.length > 1
      ? [
          ...baseCandidates.filter(m => (geminiModelCooldownUntil.get(m) ?? 0) <= now),
          ...baseCandidates
            .filter(m => (geminiModelCooldownUntil.get(m) ?? 0) > now)
            .sort(
              (a, b) =>
                (geminiModelCooldownUntil.get(a) ?? 0) -
                (geminiModelCooldownUntil.get(b) ?? 0)
            ),
        ]
      : baseCandidates;

  const timeoutMs = params.timeoutMs ?? LLM_REQUEST_TIMEOUT_MS;
  const systemInstruction = params.messages
    .filter(message => message.role === "system")
    .map(message => contentToText(message.content))
    .join("\n\n");
  const contents = params.messages
    .filter(message => message.role !== "system" && (message.role === "user" || message.role === "assistant"))
    .map(message => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: contentToText(message.content) }],
    }));

  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat: params.responseFormat,
    response_format: params.response_format,
    outputSchema: params.outputSchema,
    output_schema: params.output_schema,
  });

  const geminiStartMs = Date.now();
  let fallbackReason: string | undefined =
    modelCandidates[0] !== primaryModelAttempted
      ? `Primary model ${primaryModelAttempted} is in rate-limit cooldown; routed directly to ${modelCandidates[0]}.`
      : undefined;
  let lastError: unknown;
  const hasDownstreamProvider = Boolean(ENV.groqApiKey || ENV.openrouterApiKey);

  for (let modelIdx = 0; modelIdx < modelCandidates.length; modelIdx++) {
    const model = modelCandidates[modelIdx];
    const hasFallbackModel = modelIdx < modelCandidates.length - 1;
    // Long narrative requests must have a real chance to finish on the first model.
    // The outer provider deadline remains authoritative; immediate errors still fall back.
    const longNarrative = (params.max_tokens ?? params.maxTokens ?? 4096) >= 8192;
    const attemptTimeoutMs = hasFallbackModel && longNarrative
      ? Math.max(1000, Math.floor(timeoutMs * 0.85))
      : hasFallbackModel
      ? timeoutMs >= 35_000
        ? Math.min(timeoutMs, 40_000)
        : Math.min(timeoutMs, Math.max(Math.min(timeoutMs, 25_000), Math.floor(timeoutMs * 0.6)))
      : timeoutMs;
    const ai = new GoogleGenAI({
      apiKey: ENV.geminiApiKey,
      httpOptions: {
        timeout: Math.max(attemptTimeoutMs, 10_000),
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const requestedMaxTokens = params.max_tokens ?? params.maxTokens ?? 4096;
    const isGemini3 = model.startsWith("gemini-3");
    const effectiveMaxTokens = isGemini3
      ? requestedMaxTokens >= 3500
        ? Math.min(16_384, requestedMaxTokens + 2048)
        : Math.min(8_192, requestedMaxTokens + 1024)
      : requestedMaxTokens;
    const thinkingConfig = model.startsWith("gemini-2.5")
      ? { thinkingBudget: 0 }
      : isGemini3
        ? { thinkingLevel: (requestedMaxTokens < 3500 ? "minimal" : "low") as any }
        : undefined;

    const generateWithTimeout = async () => {
      if (params.signal?.aborted) {
        throw params.signal.reason ?? new Error("LLM request aborted.");
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      let onAbort: (() => void) | undefined;
      const attemptController = new AbortController();
      const attemptSignal = params.signal ? AbortSignal.any([params.signal,attemptController.signal]) : attemptController.signal;
      try {
        return await Promise.race([
          ai.models.generateContent({
            model,
            contents: contents.length > 0 ? contents : "Hello",
            config: {
              maxOutputTokens: effectiveMaxTokens,
              ...(thinkingConfig ? { thinkingConfig } : {}),
              abortSignal: attemptSignal,
              ...(systemInstruction ? { systemInstruction } : {}),
              ...(normalizedResponseFormat?.type === "json_object" || normalizedResponseFormat?.type === "json_schema"
                ? { responseMimeType: "application/json" }
                : {}),
            },
          }),
          new Promise<never>((_resolve, reject) => {
            timer = setTimeout(() => {
              reject(
                new Error(
                  `AI_REQUEST_TIMEOUT: The AI service did not respond within ${Math.max(1, Math.round(attemptTimeoutMs / 1000))} seconds. Retry this summary.`
                )
              );
            }, attemptTimeoutMs);
            if (params.signal) {
              onAbort = () =>
                reject(params.signal?.reason ?? new Error("LLM request aborted."));
              params.signal.addEventListener("abort", onAbort, { once: true });
            }
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
        attemptController.abort();
        if (onAbort && params.signal) params.signal.removeEventListener("abort", onAbort);
      }
    };

    const maxAttemptsForModel = hasFallbackModel ? 2 : hasDownstreamProvider ? 3 : 4;
    for (let attempt = 0; attempt < maxAttemptsForModel; attempt++) {
      try {
        const response = await generateWithTimeout();
        const text = response?.text ?? "";
        if (!text.trim()) {
          throw new Error(`AI_EMPTY_RESPONSE: Gemini model ${model} returned no text.`);
        }
        geminiModelCooldownUntil.delete(model);
        const usageMeta = (response as {
          usageMetadata?: {
            promptTokenCount?: number;
            candidatesTokenCount?: number;
            totalTokenCount?: number;
          };
        })?.usageMetadata;
        const usage =
          usageMeta &&
          (typeof usageMeta.promptTokenCount === "number" ||
            typeof usageMeta.candidatesTokenCount === "number" ||
            typeof usageMeta.totalTokenCount === "number")
            ? {
                prompt_tokens: usageMeta.promptTokenCount ?? 0,
                completion_tokens: usageMeta.candidatesTokenCount ?? 0,
                total_tokens:
                  usageMeta.totalTokenCount ??
                  (usageMeta.promptTokenCount ?? 0) + (usageMeta.candidatesTokenCount ?? 0),
              }
            : undefined;
        const usedFallback = model !== primaryModelAttempted;
        return {
          id: `gemini-${Date.now()}`,
          created: Math.floor(Date.now() / 1000),
          model,
          provider: "gemini",
          primaryModelAttempted,
          fallbackUsed: usedFallback,
          ...(usedFallback && fallbackReason ? { fallbackReason } : {}),
          durationMs: Date.now() - geminiStartMs,
          ...(usage ? { usage } : {}),
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: text },
              finish_reason: response?.candidates?.[0]?.finishReason?.toLowerCase() ?? null,
            },
          ],
        };
      } catch (err: any) {
        if (params.signal?.aborted || (err instanceof Error && err.message === "LLM request aborted.")) {
          throw err instanceof Error ? err : new Error(String(err));
        }
        const errStr = typeof err?.message === "string" ? err.message : JSON.stringify(err);
        const isTimeout =
          errStr.startsWith("AI_REQUEST_TIMEOUT:") ||
          err?.status === "DEADLINE_EXCEEDED" ||
          err?.status === 504 ||
          err?.code === 504 ||
          /DEADLINE_EXCEEDED|Deadline expired|timed out|ETIMEDOUT/i.test(errStr);
        const isModelMissing =
          err?.status === "NOT_FOUND" ||
          err?.status === 404 ||
          err?.code === 404 ||
          /\b404\b|NOT_FOUND/i.test(errStr);
        const isRateLimit =
          err?.status === "RESOURCE_EXHAUSTED" ||
          err?.status === 429 ||
          err?.code === 429 ||
          errStr.includes("429") ||
          errStr.includes("RESOURCE_EXHAUSTED") ||
          errStr.includes("Quota exceeded") ||
          errStr.includes("rate-limits");

        let retryAfterSec: number | undefined;
        const match =
          errStr.match(/retry in ([0-9.]+)s/i) ||
          errStr.match(/"retryDelay":\s*"([0-9.]+)s"/i);
        if (match && match[1]) {
          const parsed = parseFloat(match[1]);
          if (!isNaN(parsed) && parsed > 0) {
            retryAfterSec = Math.ceil(parsed);
          }
        }

        const isTransientDemand =
          err?.status === "UNAVAILABLE" ||
          err?.status === 503 ||
          err?.code === 503 ||
          errStr.includes("503") ||
          errStr.includes("UNAVAILABLE") ||
          errStr.startsWith("AI_EMPTY_RESPONSE:") ||
          /high demand|temporarily unavailable/i.test(errStr);

        if ((isRateLimit || isTimeout || isTransientDemand) && !isTestEnv) {
          const cooldownMs = isRateLimit
            ? retryAfterSec
              ? Math.min(60_000, Math.max(15_000, retryAfterSec * 1000))
              : 45_000
            : 30_000;
          geminiModelCooldownUntil.set(model, Date.now() + cooldownMs);
        }

        const canSwitchModel =
          hasFallbackModel &&
          (configuredModel && !explicitGeminiModel
            ? isModelMissing
            : isRateLimit || isTransientDemand || isTimeout || isModelMissing);

        // If a fallback Gemini model is available and this model hit 429, 503, empty response,
        // timeout, or 404, switch immediately instead of sleeping or retrying the failing model.
        if (canSwitchModel) {
          const reasonCode = isRateLimit
            ? "rate_limit_429"
            : isTimeout
              ? "timeout"
              : isModelMissing
                ? "model_not_found_404"
                : "transient_unavailable";
          fallbackReason = `Primary model ${model} failed (${reasonCode}); fell back to ${modelCandidates[modelIdx + 1]}.`;
          console.warn(
            `[invokeGemini] Falling back immediately from ${model} to ${modelCandidates[modelIdx + 1]} (${reasonCode}).`
          );
          lastError = err;
          break;
        }

        const remainingSec = Math.max(0, Math.floor((timeoutMs - (Date.now() - geminiStartMs)) / 1000));
        const maxJitterWait = hasFallbackModel
          ? 3
          : hasDownstreamProvider
            ? 8
            : Math.min(25, Math.max(8, remainingSec - 15));

        if (
          !isTimeout &&
          !isModelMissing &&
          (isRateLimit || isTransientDemand) &&
          attempt < maxAttemptsForModel - 1 &&
          (!retryAfterSec || retryAfterSec <= maxJitterWait)
        ) {
          const delayMs = retryAfterSec
            ? Math.min(maxJitterWait * 1000, retryAfterSec * 1000 + 500)
            : hasFallbackModel || hasDownstreamProvider
              ? 1200 * Math.pow(2, attempt)
              : Math.min(16_000, 2500 * Math.pow(2, attempt));
          console.warn(
            `[invokeGemini:${model}] ${isRateLimit ? "Rate limit (429)" : "Transient provider load"}, pausing ${delayMs}ms before retry ${attempt + 1}/${maxAttemptsForModel - 1}...`
          );
          await sleep(delayMs, params.signal);
          continue;
        }

        if (canSwitchModel) {
          const reasonCode = isRateLimit ? "rate_limit_429" : isTimeout ? "timeout" : isModelMissing ? "model_not_found_404" : "transient_unavailable";
          fallbackReason = `Primary model ${model} failed (${reasonCode}); fell back to ${modelCandidates[modelIdx + 1]}.`;
          console.warn(
            `[invokeGemini] Falling back from ${model} to ${modelCandidates[modelIdx + 1]} (${reasonCode}).`
          );
          lastError = err;
          break;
        }

        if (isTimeout) {
          throw errStr.startsWith("AI_REQUEST_TIMEOUT:")
            ? (err instanceof Error ? err : new Error(errStr))
            : new Error(
                `AI_REQUEST_TIMEOUT: The AI service did not respond within ${Math.max(1, Math.round(attemptTimeoutMs / 1000))} seconds. Retry this summary.`
              );
        }
        if (isRateLimit) {
          const waitHint = retryAfterSec
            ? ` Please wait ~${retryAfterSec} seconds and try again.`
            : " Please wait ~20 seconds and try again.";
          throw new Error(
            `GEMINI_RATE_LIMIT: HTTP 429. Provider capacity was reached.${waitHint}`
          );
        }

        const statusByName: Record<string, number> = {
          UNAVAILABLE: 503,
          INVALID_ARGUMENT: 400,
          NOT_FOUND: 404,
          PERMISSION_DENIED: 403,
          UNAUTHENTICATED: 401,
        };
        const status =
          typeof err?.status === "number"
            ? err.status
            : typeof err?.code === "number"
              ? err.code
              : statusByName[err?.status];
        throw new Error(
          `GEMINI_REQUEST_FAILED: ${status ? `HTTP ${status}` : "Provider rejected the request"}`
        );
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("GEMINI_RATE_LIMIT: HTTP 429. The AI service could not complete this request.");
}

async function invokeOpenRouter(params: InvokeParams): Promise<InvokeResult> {
  const format = normalizeResponseFormat(params);
  const response = await fetchWithBackoff("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${ENV.openrouterApiKey}`,
    },
    body: JSON.stringify({
      model: ENV.openrouterModel,
      messages: params.messages.map(normalizeMessage),
      max_tokens: params.max_tokens ?? params.maxTokens ?? 4096,
      ...(format ? { response_format: format } : {}),
      ...(params.tools?.length ? { tools: params.tools } : {}),
      ...(params.toolChoice || params.tool_choice
        ? { tool_choice: normalizeToolChoice(params.toolChoice ?? params.tool_choice, params.tools) }
        : {}),
    }),
    signal: params.signal,
    timeoutMs: params.timeoutMs,
  });
  if (!response.ok) {
    throw new Error(`OPENROUTER_REQUEST_FAILED: HTTP ${response.status}`);
  }
  const openRouterStartMs = Date.now();
  const parsed = (await response.json()) as InvokeResult;
  return {
    ...parsed,
    provider: "openrouter",
    primaryModelAttempted: ENV.openrouterModel,
    fallbackUsed: false,
    durationMs: Date.now() - openRouterStartMs,
  };
}

function assertComplete(result: InvokeResult, provider: string) {
  const choice = result.choices?.[0];
  const finish = choice?.finish_reason?.toLowerCase();
  if (finish && !["stop", "end_turn", "stop_sequence", "completed", "tool_calls"].includes(finish)) {
    throw new Error(`${provider.toUpperCase()}_INCOMPLETE: finish_reason=${finish}`);
  }
  if (!responseContentToText(choice?.message?.content).trim() && !choice?.message?.tool_calls?.length) {
    throw new Error(`${provider.toUpperCase()}_EMPTY: Provider returned no reading.`);
  }
}

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  const chain: Array<{
    name: FreeProviderId;
    key: string;
    invoke: (p: InvokeParams) => Promise<InvokeResult>;
  }> = [
    { name: "gemini", key: ENV.geminiApiKey, invoke: invokeGemini },
    // Stacked Groq keys: each gets its own attempt and timeout, in order.
    ...[ENV.groqApiKey, process.env.GROQ_API_KEY_2, process.env.GROQ_API_KEY_3]
      .map(value => value?.trim() ?? "")
      .filter(Boolean)
      .map(key => ({ name: "groq" as const, key, invoke: (p: InvokeParams) => invokeGroq(p, key) })),
    { name: "openrouter", key: ENV.openrouterApiKey, invoke: invokeOpenRouter },
  ];
  // A provider hint selects the starting point; only configured downstream
  // providers participate. Legacy model hints never override provider models.
  const start = params.provider ? chain.findIndex(p => p.name === params.provider) : 0;
  const candidates = chain.slice(Math.max(0, start)).filter(provider => provider.key);
  const failures: string[] = [];
  const providerFailures: ProviderFailure[] = [];
  const overallStartMs = Date.now();
  for (const provider of candidates) {    if (params.signal?.aborted) {
      throw params.signal.reason ?? new Error("LLM request aborted.");
    }
    // Every provider attempt gets at least 150 seconds, even when a route supplies a shorter legacy timeout.
    const timeoutMs = Math.max(params.timeoutMs ?? 0, LLM_REQUEST_TIMEOUT_MS);
    const deadline = AbortSignal.timeout(timeoutMs);
    const signal = params.signal ? AbortSignal.any([params.signal, deadline]) : deadline;
    try {
      const result = await provider.invoke({
        ...params,
        model: provider.name === "gemini" ? params.model : undefined,
        signal,
      });
      assertComplete(result, provider.name);
      const providerFallbackUsed = failures.length > 0;
      return {
        ...result,
        provider: result.provider ?? provider.name,
        fallbackUsed: Boolean(result.fallbackUsed || providerFallbackUsed),
        ...(providerFallbackUsed
          ? {
              providerFailures,
              fallbackReason: [
                `Upstream provider failures: ${failures.join("; ")}`,
                result.fallbackReason,
              ]
                .filter(Boolean)
                .join(" | "),
            }
          : {}),
        durationMs: result.durationMs ?? Date.now() - overallStartMs,
      };
    } catch (error) {
      if (params.signal?.aborted) throw params.signal.reason ?? error;
      if (error instanceof Error && error.message.includes("UNSUPPORTED_CONTENT")) throw error;
      // Never return SDK bodies, request headers, or chart prompts to the UI.
      const message = error instanceof Error ? error.message : "";
      const code = message.match(/\b[A-Z][A-Z_]+:/)?.[0] ?? "REQUEST_FAILED:";
      const status =
        message.match(/\bHTTP \d{3}\b/)?.[0] ??
        (deadline.aborted || /AI_REQUEST_TIMEOUT|timeout|timed out/i.test(message)
          ? `timeout (${Math.round((params.timeoutMs ?? LLM_REQUEST_TIMEOUT_MS) / 1000)}s)`
          : "request failed");
      const finishReason = code === `${provider.name.toUpperCase()}_INCOMPLETE:`
        ? message.match(/finish_reason=([a-z0-9_]+)$/i)?.[1] ?? null
        : null;
      providerFailures.push({ provider: provider.name, code, status, finishReason });
      failures.push(`${provider.name} ${code} ${status}`);
      console.warn("[invokeLLM] Free provider failed:", provider.name, `${code} ${status}`);
    }
  }
  if (candidates.length) {
    throw new Error(`AI_PROVIDERS_FAILED: ${failures.join("; ")}`);
  }
  throw new Error(
    "AI_FREE_PROVIDER_UNCONFIGURED: Configure GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY."
  );
}

export type ModelInfo = {
  id: string;
  object: string;
  created: number;
  owned_by: string;
};

export type ModelsResponse = {
  object: string;
  data: ModelInfo[];
};

export async function listLLMModels(): Promise<ModelsResponse> {
  assertApiKey();

  const url = ENV.groqApiKey ? "https://api.groq.com/openai/v1/models" : ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0
    ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/models`
    : "https://forge.manus.im/v1/models";

  const response = await fetchWithBackoff(url, {
    headers: { authorization: `Bearer ${ENV.groqApiKey || ENV.forgeApiKey}` },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `List LLM models failed: ${response.status} ${response.statusText} – ${errorText}`
    );
  }

  return (await response.json()) as ModelsResponse;
}
