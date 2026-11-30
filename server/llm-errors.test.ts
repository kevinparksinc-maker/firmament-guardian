import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./_core/env", () => ({
  ENV: { groqApiKey: "test-key", groqModel: "openai/gpt-oss-120b", geminiApiKey: "", openrouterApiKey: "" },
}));
import { invokeLLM } from "./_core/llm";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("AI request error handling", () => {
  it("reports a 400 provider error without retrying or leaking private chart details", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "invalid_request_error", message: "Private chart echo" },
          }),
          { status: 400, statusText: "Bad Request" }
        )
      );
    vi.stubGlobal("fetch", fetch);
    const err = await invokeLLM({
      messages: [{ role: "user", content: "Summary" }],
    }).catch(e => e as Error);
    expect(err.message).toContain("GROQ_REQUEST_FAILED: HTTP 400");
    expect(err.message).not.toContain("Private chart echo");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("reports the requested timeout and avoids resending the same timed-out generation", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(
      (_url, init) =>
        new Promise((_resolve, reject) =>
          init.signal.addEventListener("abort", () =>
            reject(new Error("aborted"))
          )
        )
    );
    vi.stubGlobal("fetch", fetch);
    const pending = invokeLLM({
      messages: [{ role: "user", content: "Summary" }],
      timeoutMs: 180000,
    });
    const assertion = expect(pending).rejects.toThrow(
      /AI_REQUEST_TIMEOUT:.*timeout \(180s\)/
    );
    await vi.advanceTimersByTimeAsync(180000);
    await assertion;
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
