import { ASTROLOGER_DIRECTIVE } from "./astrologerDirective";

// Compatibility exports for existing callers. The creator directive is the sole shared interpretation voice.
export const CORE_PROMPT_VERSION = "2026-12-09-genesis-single-authority-v1";
export const PSYCHOLOGICAL_PORTRAIT_PROMPT = ASTROLOGER_DIRECTIVE;
export const READING_BEHAVIOR_DIRECTIVE = ASTROLOGER_DIRECTIVE;
export const MASTER_INTERPRETER_PROMPT = ASTROLOGER_DIRECTIVE;
export const FULL_SYNTHESIS_STYLE = ASTROLOGER_DIRECTIVE;
export const MINI_SYNTHESIS_STYLE = ASTROLOGER_DIRECTIVE;
export const UNIVERSAL_PLAIN_LANGUAGE_STANDARD = "Explain specific astrological mechanisms in clear natural language.";
export const SYNTHESIS_LAYERS_AND_EXAMPLES = "";
export const DEEP_SYNTHESIS_METHOD = "";
export function buildAstrologyInterpreterSystem(...domainInstructions: string[]): string {
  return [ASTROLOGER_DIRECTIVE, ...domainInstructions.map(s => s.split(ASTROLOGER_DIRECTIVE).join("").trim()).filter(Boolean)].join("\n\n");
}
