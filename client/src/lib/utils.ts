import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PLAIN_READING_ERROR =
  "Your reading couldn't be generated right now. Try again in a minute.";

export function formatReadingError(
  error: unknown,
  fallback = PLAIN_READING_ERROR
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : typeof error === "object" &&
            error !== null &&
            "message" in error &&
            typeof (error as { message?: unknown }).message === "string"
          ? (error as { message: string }).message
          : "";
  const message = raw.trim();

  if (import.meta.env.DEV && message) {
    console.error("[ReadingError]", message);
  }

  return fallback;
}
