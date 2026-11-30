import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatReadingError(
  error: unknown,
  fallback = "This reading could not be completed right now. Your calculated chart is still intact—please try again."
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const message = raw.trim();
  if (!message) return fallback;

  if (
    /usage exhausted|quota|credit|AI_RATE_LIMIT|RESOURCE_EXHAUSTED|\b429\b/i.test(
      message
    )
  ) {
    return "The interpretation service is briefly busy. Please wait ~20 seconds and retry; your chart calculations are preserved.";
  }

  if (/AI_REQUEST_TIMEOUT|timed out|timeout|ABORT_ERR/i.test(message)) {
    return "The interpretation took longer than expected to finish. Please retry; your calculated chart is ready.";
  }

  if (
    /UNREADABLE|INVALID_JSON|_INVALID\b|_INCOMPLETE\b|_EMPTY\b|EMPTY_RESPONSE/i.test(
      message
    )
  ) {
    return "The interpretation response was incomplete or interrupted. Please retry to generate a fresh reading.";
  }

  const stripped = message
    .replace(/^[A-Z0-9_]{4,}:\s*/, "")
    .replace(/\{[\s\S]*\}$/, "")
    .trim();

  return stripped || fallback;
}

