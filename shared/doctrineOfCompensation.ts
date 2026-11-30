/**
 * Doctrine of Absence, Concentration and Compensation — Deterministic Calculation Engine
 *
 * Implements docs/DOCTRINE_OF_COMPENSATION.md:
 * - Classical Birth-Date Lo Shu Grid (digits 1–9 from full Gregorian YYYY-MM-DD; zeros excluded; zero derived numbers inserted)
 * - Classical Pythagorean Birth-Name Grid (letters A–Z mapped 1–9 independently; documented NFD normalization; explicit unsupported-script handling; never guesses missing names)
 * - Custom Combined Grid (explicitly marked custom_combined; preserves separate source counts, raw totals, proportions, and combined counts)
 * - Absence / Single / Repeated classification, Lo Shu 3×3 row/column/diagonal plane states
 * - Wu Xing 5-Phase element mapping (1 Water; 2/5/8 Earth; 3/4 Wood; 6/7 Metal; 9 Fire) + Generation (Sheng) & Control (Ke) symbolic relationship graph
 * - Cross-source comparison: absent-in-both, source-specific compensation, shared concentration, and possible overexpression
 *
 * Scientific & methodological boundary:
 * Symbolic numerology and Wu Xing relationships are symbolic interpretive models, not scientifically
 * validated personality measurements or measured physical strengths. Missing or unsupported inputs
 * are always marked `not_calculated` with explicit reasons.
 */

export type LoShuDigit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type DigitPresenceClass = "absent" | "single" | "repeated";

export type PlaneStatus = "complete" | "partial" | "empty";

export type WuXingElement = "Water" | "Wood" | "Fire" | "Earth" | "Metal";

export type GridCalculationStatus = "calculated" | "not_calculated";

export type DigitSourceAttribution =
  | "birth_date_only"
  | "birth_name_only"
  | "both"
  | "neither";

export interface DigitCountEntry {
  digit: LoShuDigit;
  count: number;
  proportion: number;
  classification: DigitPresenceClass;
  element: WuXingElement;
  functionLabel: string;
}

export interface PlaneEvaluation {
  id: string;
  axis: "row" | "column" | "diagonal";
  label: string;
  digits: [LoShuDigit, LoShuDigit, LoShuDigit];
  status: PlaneStatus;
  presentDigits: LoShuDigit[];
  absentDigits: LoShuDigit[];
  totalOccurrences: number;
  hasRepeatedDigits: boolean;
}

export interface WuXingElementTotal {
  element: WuXingElement;
  digits: LoShuDigit[];
  presentDigits: LoShuDigit[];
  absentDigits: LoShuDigit[];
  totalCount: number;
  proportion: number;
  status: "absent" | "present" | "concentrated";
}

export interface BirthDateLoShuGrid {
  methodKind: "classical_lo_shu";
  status: GridCalculationStatus;
  reason?: string;
  rawInput?: string;
  normalizedDate?: string;
  countedDigits: LoShuDigit[];
  zerosExcludedCount: number;
  derivedNumbersInserted: false;
  totalCountedDigits: number;
  counts: Record<LoShuDigit, DigitCountEntry>;
  absentDigits: LoShuDigit[];
  singleDigits: LoShuDigit[];
  repeatedDigits: LoShuDigit[];
  planes: PlaneEvaluation[];
  wuXingTotals: Record<WuXingElement, WuXingElementTotal>;
}

export interface PythagoreanLetterMapping {
  letter: string;
  value: LoShuDigit;
}

export interface BirthNamePythagoreanGrid {
  methodKind: "classical_pythagorean";
  status: GridCalculationStatus;
  reason?: string;
  rawInput?: string;
  normalizationPolicy: string;
  normalizedLetters: string;
  letterMappings: PythagoreanLetterMapping[];
  ignoredPunctuationOrWhitespace: string[];
  unsupportedCharacters: string[];
  unsupportedScriptsDetected: boolean;
  totalCountedLetters: number;
  counts: Record<LoShuDigit, DigitCountEntry>;
  absentDigits: LoShuDigit[];
  singleDigits: LoShuDigit[];
  repeatedDigits: LoShuDigit[];
  planes: PlaneEvaluation[];
  wuXingTotals: Record<WuXingElement, WuXingElementTotal>;
}

export interface CombinedDigitEntry {
  digit: LoShuDigit;
  element: WuXingElement;
  functionLabel: string;
  birthDateCount: number;
  birthDateProportion: number;
  birthNameCount: number | null;
  birthNameProportion: number | null;
  combinedCount: number;
  combinedProportion: number;
  classification: DigitPresenceClass;
  sourceAttribution: DigitSourceAttribution;
}

export interface CustomCombinedGrid {
  methodKind: "custom_combined";
  status: GridCalculationStatus;
  reason?: string;
  includesBirthDate: boolean;
  includesBirthName: boolean;
  rawTotals: {
    birthDateTotal: number;
    birthNameTotal: number | null;
    combinedTotal: number;
  };
  nonComparabilityNotice: string;
  counts: Record<LoShuDigit, CombinedDigitEntry>;
  absentDigits: LoShuDigit[];
  singleDigits: LoShuDigit[];
  repeatedDigits: LoShuDigit[];
  planes: PlaneEvaluation[];
  wuXingTotals: Record<WuXingElement, WuXingElementTotal>;
}

export interface WuXingRelationshipNode {
  element: WuXingElement;
  digits: LoShuDigit[];
  generates: WuXingElement;
  generatedBy: WuXingElement;
  controls: WuXingElement;
  controlledBy: WuXingElement;
}

export interface WuXingCompensationBridge {
  evidenceId: string;
  targetElement: WuXingElement;
  targetStatus: "absent" | "low";
  supportingElement: WuXingElement;
  relationship: "generates" | "controls_balance";
  supportingCount: number;
  targetCount: number;
  rationale: string;
}

export interface CrossSourceComparison {
  status: "calculated" | "partial_single_source" | "not_calculated";
  note: string;
  absentInBoth: LoShuDigit[];
  sourceSpecificCompensation: Array<{
    digit: LoShuDigit;
    element: WuXingElement;
    functionLabel: string;
    absentIn: "birth_date" | "birth_name";
    presentIn: "birth_date" | "birth_name";
    presentCount: number;
    summary: string;
  }>;
  sharedConcentration: Array<{
    digit: LoShuDigit;
    element: WuXingElement;
    functionLabel: string;
    birthDateCount: number;
    birthNameCount: number;
    combinedCount: number;
    summary: string;
  }>;
  possibleOverexpression: Array<{
    digit: LoShuDigit;
    element: WuXingElement;
    functionLabel: string;
    birthDateCount: number;
    birthNameCount: number | null;
    combinedCount: number;
    triggerReason: string;
    excessWatch: string;
  }>;
}

export interface DoctrineOfCompensationResult {
  schemaVersion: "doctrine-of-compensation-v1";
  classicalLoShu: BirthDateLoShuGrid;
  classicalPythagorean: BirthNamePythagoreanGrid;
  customCombined: CustomCombinedGrid;
  wuXingGraph: {
    note: string;
    generationCycle: readonly WuXingElement[];
    controlCycle: readonly WuXingElement[];
    nodes: Record<WuXingElement, WuXingRelationshipNode>;
    compensationBridges: WuXingCompensationBridge[];
  };
  comparison: CrossSourceComparison;
  methodologicalDisclaimer: string;
  evidenceIds: string[];
}

export const LO_SHU_DIGITS: readonly LoShuDigit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Standard 3×3 Lo Shu square layout (top row to bottom row). */
export const LO_SHU_LAYOUT: readonly [
  readonly [LoShuDigit, LoShuDigit, LoShuDigit],
  readonly [LoShuDigit, LoShuDigit, LoShuDigit],
  readonly [LoShuDigit, LoShuDigit, LoShuDigit],
] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
] as const;

export const LO_SHU_PLANES: ReadonlyArray<{
  id: string;
  axis: "row" | "column" | "diagonal";
  label: string;
  digits: [LoShuDigit, LoShuDigit, LoShuDigit];
}> = [
  { id: "row-mental", axis: "row", label: "Top Row (4–9–2 · Mental / Conceptual Plane)", digits: [4, 9, 2] },
  { id: "row-emotional", axis: "row", label: "Middle Row (3–5–7 · Emotional / Relational Plane)", digits: [3, 5, 7] },
  { id: "row-practical", axis: "row", label: "Bottom Row (8–1–6 · Practical / Grounding Plane)", digits: [8, 1, 6] },
  { id: "col-thought", axis: "column", label: "Left Column (4–3–8 · Thought & Structure)", digits: [4, 3, 8] },
  { id: "col-will", axis: "column", label: "Center Column (9–5–1 · Will & Determination)", digits: [9, 5, 1] },
  { id: "col-action", axis: "column", label: "Right Column (2–7–6 · Action & Responsiveness)", digits: [2, 7, 6] },
  { id: "diag-golden", axis: "diagonal", label: "Main Diagonal (4–5–6 · Planning-to-Execution)", digits: [4, 5, 6] },
  { id: "diag-silver", axis: "diagonal", label: "Anti-Diagonal (2–5–8 · Practical-Stewardship)", digits: [2, 5, 8] },
];

export const DIGIT_TO_WU_XING: Record<LoShuDigit, WuXingElement> = {
  1: "Water",
  2: "Earth",
  3: "Wood",
  4: "Wood",
  5: "Earth",
  6: "Metal",
  7: "Metal",
  8: "Earth",
  9: "Fire",
};

export const WU_XING_DIGITS: Record<WuXingElement, LoShuDigit[]> = {
  Water: [1],
  Wood: [3, 4],
  Fire: [9],
  Earth: [2, 5, 8],
  Metal: [6, 7],
};

export const WU_XING_GENERATION_CYCLE: readonly WuXingElement[] = [
  "Water",
  "Wood",
  "Fire",
  "Earth",
  "Metal",
] as const;

export const WU_XING_CONTROL_CYCLE: readonly WuXingElement[] = [
  "Wood",
  "Earth",
  "Water",
  "Fire",
  "Metal",
] as const;

export const WU_XING_NODES: Record<WuXingElement, WuXingRelationshipNode> = {
  Water: {
    element: "Water",
    digits: [1],
    generates: "Wood",
    generatedBy: "Metal",
    controls: "Fire",
    controlledBy: "Earth",
  },
  Wood: {
    element: "Wood",
    digits: [3, 4],
    generates: "Fire",
    generatedBy: "Water",
    controls: "Earth",
    controlledBy: "Metal",
  },
  Fire: {
    element: "Fire",
    digits: [9],
    generates: "Earth",
    generatedBy: "Wood",
    controls: "Metal",
    controlledBy: "Water",
  },
  Earth: {
    element: "Earth",
    digits: [2, 5, 8],
    generates: "Metal",
    generatedBy: "Fire",
    controls: "Water",
    controlledBy: "Wood",
  },
  Metal: {
    element: "Metal",
    digits: [6, 7],
    generates: "Water",
    generatedBy: "Earth",
    controls: "Wood",
    controlledBy: "Fire",
  },
};

export const LO_SHU_FUNCTION_LABELS: Record<
  LoShuDigit,
  { label: string; excessWatch: string }
> = {
  1: {
    label: "Initiation, communication & independent voice",
    excessWatch: "Over-insistence on self-authored direction or difficulty letting others lead",
  },
  2: {
    label: "Receptivity, sensitivity & cooperative attunement",
    excessWatch: "Over-accommodating others' moods or hesitating when a firm boundary is needed",
  },
  3: {
    label: "Creative ideation, synthesis & expressive momentum",
    excessWatch: "Scattering energy across too many ideas or over-optimism before verification",
  },
  4: {
    label: "Methodical structure, order & step-by-step craft",
    excessWatch: "Rigidity, perfectionism, or mistaking procedure for progress",
  },
  5: {
    label: "Centering adaptability, balance & bridge-building",
    excessWatch: "Restlessness or over-mediating until personal priorities blur",
  },
  6: {
    label: "Stewardship, discernment & loyal responsibility",
    excessWatch: "Over-functioning for others or carrying obligations that were never yours",
  },
  7: {
    label: "Analytical inquiry, distillation & inward discernment",
    excessWatch: "Over-analyzing, skepticism, or retreating from practical engagement",
  },
  8: {
    label: "Endurance, material organization & long-term execution",
    excessWatch: "Workaholism, stubbornness, or equating personal worth with output",
  },
  9: {
    label: "Visibility, idealism & broad-horizon conviction",
    excessWatch: "Burnout from high ideals, impatience, or over-identifying with grand outcomes",
  },
};

const NORMALIZATION_POLICY =
  "Unicode NFD decomposition with combining diacritical marks stripped, ASCII uppercased (A–Z mapped cyclically 1–9 via Pythagorean table). Spaces, hyphens, and apostrophes are ignored; non-Latin letters are flagged as unsupported scripts rather than guessed.";

const NON_COMPARABILITY_NOTICE =
  "Different input lengths make raw counts non-comparable as rates (e.g., an 8-digit Gregorian birth date vs. a longer full birth name). This custom combined grid retains both source counts and proportions separately; it does not claim literal energy transfer or infer personality as a fact.";

const METHODOLOGICAL_DISCLAIMER =
  "Symbolic numerology and Wu Xing relationships are symbolic interpretive models—not scientifically validated personality measurements or measured physical strengths. Absence is not inability, repetition is not automatically superiority, and balance does not require identical distribution.";

function classifyCount(count: number): DigitPresenceClass {
  if (count <= 0) return "absent";
  if (count === 1) return "single";
  return "repeated";
}

function round4(n: number): number {
  return Number(n.toFixed(4));
}

function makeEmptyDigitCounts(): Record<LoShuDigit, DigitCountEntry> {
  const out = {} as Record<LoShuDigit, DigitCountEntry>;
  for (const d of LO_SHU_DIGITS) {
    out[d] = {
      digit: d,
      count: 0,
      proportion: 0,
      classification: "absent",
      element: DIGIT_TO_WU_XING[d],
      functionLabel: LO_SHU_FUNCTION_LABELS[d].label,
    };
  }
  return out;
}

function buildDigitCountsFromMap(
  rawCounts: Record<LoShuDigit, number>,
  total: number
): Record<LoShuDigit, DigitCountEntry> {
  const out = {} as Record<LoShuDigit, DigitCountEntry>;
  for (const d of LO_SHU_DIGITS) {
    const count = rawCounts[d] ?? 0;
    out[d] = {
      digit: d,
      count,
      proportion: total > 0 ? round4(count / total) : 0,
      classification: classifyCount(count),
      element: DIGIT_TO_WU_XING[d],
      functionLabel: LO_SHU_FUNCTION_LABELS[d].label,
    };
  }
  return out;
}

function evaluatePlanesFromCounts(
  rawCounts: Record<LoShuDigit, number>
): PlaneEvaluation[] {
  return LO_SHU_PLANES.map(plane => {
    const presentDigits = plane.digits.filter(d => (rawCounts[d] ?? 0) > 0);
    const absentDigits = plane.digits.filter(d => (rawCounts[d] ?? 0) === 0);
    const totalOccurrences = plane.digits.reduce(
      (sum, d) => sum + (rawCounts[d] ?? 0),
      0
    );
    const hasRepeatedDigits = plane.digits.some(d => (rawCounts[d] ?? 0) >= 2);
    const status: PlaneStatus =
      presentDigits.length === 3
        ? "complete"
        : presentDigits.length === 0
          ? "empty"
          : "partial";
    return {
      id: plane.id,
      axis: plane.axis,
      label: plane.label,
      digits: plane.digits,
      status,
      presentDigits,
      absentDigits,
      totalOccurrences,
      hasRepeatedDigits,
    };
  });
}

function evaluateWuXingFromCounts(
  rawCounts: Record<LoShuDigit, number>,
  total: number
): Record<WuXingElement, WuXingElementTotal> {
  const elements: WuXingElement[] = ["Water", "Wood", "Fire", "Earth", "Metal"];
  const out = {} as Record<WuXingElement, WuXingElementTotal>;
  for (const el of elements) {
    const digits = WU_XING_DIGITS[el];
    const presentDigits = digits.filter(d => (rawCounts[d] ?? 0) > 0);
    const absentDigits = digits.filter(d => (rawCounts[d] ?? 0) === 0);
    const totalCount = digits.reduce((sum, d) => sum + (rawCounts[d] ?? 0), 0);
    const proportion = total > 0 ? round4(totalCount / total) : 0;
    const status: WuXingElementTotal["status"] =
      totalCount === 0
        ? "absent"
        : proportion >= 0.34 || totalCount >= Math.max(3, Math.ceil(total * 0.35))
          ? "concentrated"
          : "present";
    out[el] = {
      element: el,
      digits,
      presentDigits,
      absentDigits,
      totalCount,
      proportion,
      status,
    };
  }
  return out;
}

function isValidGregorianDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Birth-Date Lo Shu Grid (Classical):
 * Counts digits 1–9 from the full Gregorian birth date (YYYY-MM-DD),
 * excludes zeros, and NEVER inserts derived numbers (Life Path, Kua, etc.).
 */
export function calculateBirthDateLoShuGrid(
  birthDate?: string | null
): BirthDateLoShuGrid {
  const rawInput = birthDate ?? undefined;
  const emptyCounts = makeEmptyDigitCounts();
  const emptyRaw = Object.fromEntries(LO_SHU_DIGITS.map(d => [d, 0])) as Record<
    LoShuDigit,
    number
  >;

  if (!birthDate || !birthDate.trim()) {
    return {
      methodKind: "classical_lo_shu",
      status: "not_calculated",
      reason: "No Gregorian birth date (YYYY-MM-DD) was supplied.",
      rawInput,
      countedDigits: [],
      zerosExcludedCount: 0,
      derivedNumbersInserted: false,
      totalCountedDigits: 0,
      counts: emptyCounts,
      absentDigits: [...LO_SHU_DIGITS],
      singleDigits: [],
      repeatedDigits: [],
      planes: evaluatePlanesFromCounts(emptyRaw),
      wuXingTotals: evaluateWuXingFromCounts(emptyRaw, 0),
    };
  }

  const trimmed = birthDate.trim();
  if (!isValidGregorianDate(trimmed)) {
    return {
      methodKind: "classical_lo_shu",
      status: "not_calculated",
      reason: `Birth date "${trimmed}" is not a valid Gregorian YYYY-MM-DD calendar date.`,
      rawInput,
      countedDigits: [],
      zerosExcludedCount: 0,
      derivedNumbersInserted: false,
      totalCountedDigits: 0,
      counts: emptyCounts,
      absentDigits: [...LO_SHU_DIGITS],
      singleDigits: [],
      repeatedDigits: [],
      planes: evaluatePlanesFromCounts(emptyRaw),
      wuXingTotals: evaluateWuXingFromCounts(emptyRaw, 0),
    };
  }

  const rawCounts: Record<LoShuDigit, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
  };
  const countedDigits: LoShuDigit[] = [];
  let zerosExcludedCount = 0;

  for (const ch of trimmed.replace(/-/g, "")) {
    if (ch === "0") {
      zerosExcludedCount += 1;
      continue;
    }
    const n = Number(ch);
    if (n >= 1 && n <= 9) {
      const digit = n as LoShuDigit;
      rawCounts[digit] += 1;
      countedDigits.push(digit);
    }
  }

  const total = countedDigits.length;
  const counts = buildDigitCountsFromMap(rawCounts, total);
  return {
    methodKind: "classical_lo_shu",
    status: "calculated",
    rawInput,
    normalizedDate: trimmed,
    countedDigits,
    zerosExcludedCount,
    derivedNumbersInserted: false,
    totalCountedDigits: total,
    counts,
    absentDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] === 0),
    singleDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] === 1),
    repeatedDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] >= 2),
    planes: evaluatePlanesFromCounts(rawCounts),
    wuXingTotals: evaluateWuXingFromCounts(rawCounts, total),
  };
}

/**
 * Birth-Name Pythagorean Grid (Classical):
 * Independently maps Latin letters A–Z to Pythagorean 1–9 values.
 * Documents NFD diacritic normalization, detects non-Latin unsupported scripts,
 * and returns `not_calculated` when no name is supplied or unsupported scripts prevent lossless mapping.
 */
export function calculateBirthNamePythagoreanGrid(
  birthName?: string | null
): BirthNamePythagoreanGrid {
  const rawInput = birthName ?? undefined;
  const emptyCounts = makeEmptyDigitCounts();
  const emptyRaw = Object.fromEntries(LO_SHU_DIGITS.map(d => [d, 0])) as Record<
    LoShuDigit,
    number
  >;

  if (!birthName || !birthName.trim()) {
    return {
      methodKind: "classical_pythagorean",
      status: "not_calculated",
      reason: "No full birth name was supplied; birth-name grid is explicitly not_calculated (no guessed name).",
      rawInput,
      normalizationPolicy: NORMALIZATION_POLICY,
      normalizedLetters: "",
      letterMappings: [],
      ignoredPunctuationOrWhitespace: [],
      unsupportedCharacters: [],
      unsupportedScriptsDetected: false,
      totalCountedLetters: 0,
      counts: emptyCounts,
      absentDigits: [...LO_SHU_DIGITS],
      singleDigits: [],
      repeatedDigits: [],
      planes: evaluatePlanesFromCounts(emptyRaw),
      wuXingTotals: evaluateWuXingFromCounts(emptyRaw, 0),
    };
  }

  const trimmed = birthName.trim();
  const decomposed = trimmed.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const unsupportedCharacters: string[] = [];
  const ignoredPunctuationOrWhitespace: string[] = [];
  const letterMappings: PythagoreanLetterMapping[] = [];
  const rawCounts: Record<LoShuDigit, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
  };

  for (const ch of Array.from(decomposed)) {
    const upper = ch.toUpperCase();
    if (/^[A-Z]$/.test(upper)) {
      const value = (((upper.charCodeAt(0) - 65) % 9) + 1) as LoShuDigit;
      rawCounts[value] += 1;
      letterMappings.push({ letter: upper, value });
    } else if (/^[\s'\-.,’`]$/.test(ch)) {
      ignoredPunctuationOrWhitespace.push(ch);
    } else {
      // Any non-Latin letter, digit, or unexpected symbol in a name is flagged explicitly
      unsupportedCharacters.push(ch);
    }
  }

  const unsupportedScriptsDetected = unsupportedCharacters.some(ch => {
    const code = ch.codePointAt(0) ?? 0;
    return code > 0x007f && !(code >= 0x2000 && code <= 0x206f);
  });

  if (unsupportedScriptsDetected || letterMappings.length === 0) {
    return {
      methodKind: "classical_pythagorean",
      status: "not_calculated",
      reason: unsupportedScriptsDetected
        ? `Supplied birth name contains unsupported non-Latin script characters (${Array.from(new Set(unsupportedCharacters)).slice(0, 8).join(", ")}); Pythagorean A–Z mapping cannot be applied without guessing transliteration.`
        : "Supplied birth name contains no mappable Latin letters (A–Z).",
      rawInput,
      normalizationPolicy: NORMALIZATION_POLICY,
      normalizedLetters: letterMappings.map(m => m.letter).join(""),
      letterMappings: [],
      ignoredPunctuationOrWhitespace,
      unsupportedCharacters,
      unsupportedScriptsDetected,
      totalCountedLetters: 0,
      counts: emptyCounts,
      absentDigits: [...LO_SHU_DIGITS],
      singleDigits: [],
      repeatedDigits: [],
      planes: evaluatePlanesFromCounts(emptyRaw),
      wuXingTotals: evaluateWuXingFromCounts(emptyRaw, 0),
    };
  }

  const total = letterMappings.length;
  const counts = buildDigitCountsFromMap(rawCounts, total);
  return {
    methodKind: "classical_pythagorean",
    status: "calculated",
    rawInput,
    normalizationPolicy: NORMALIZATION_POLICY,
    normalizedLetters: letterMappings.map(m => m.letter).join(""),
    letterMappings,
    ignoredPunctuationOrWhitespace,
    unsupportedCharacters,
    unsupportedScriptsDetected: false,
    totalCountedLetters: total,
    counts,
    absentDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] === 0),
    singleDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] === 1),
    repeatedDigits: LO_SHU_DIGITS.filter(d => rawCounts[d] >= 2),
    planes: evaluatePlanesFromCounts(rawCounts),
    wuXingTotals: evaluateWuXingFromCounts(rawCounts, total),
  };
}

function buildWuXingCompensationBridges(
  wuXingTotals: Record<WuXingElement, WuXingElementTotal>,
  sourceTag: string
): WuXingCompensationBridge[] {
  const elements: WuXingElement[] = ["Water", "Wood", "Fire", "Earth", "Metal"];
  const bridges: WuXingCompensationBridge[] = [];

  for (const target of elements) {
    const tInfo = wuXingTotals[target];
    if (tInfo.totalCount > 1 && tInfo.proportion >= 0.1) continue;
    const targetStatus: "absent" | "low" = tInfo.totalCount === 0 ? "absent" : "low";
    const node = WU_XING_NODES[target];
    const generator = wuXingTotals[node.generatedBy];
    const controller = wuXingTotals[node.controlledBy];

    if (generator.totalCount >= 2) {
      bridges.push({
        evidenceId: `compensation:wu-xing:${sourceTag}:${generator.element.toLowerCase()}-generates-${target.toLowerCase()}`,
        targetElement: target,
        targetStatus,
        supportingElement: generator.element,
        relationship: "generates",
        supportingCount: generator.totalCount,
        targetCount: tInfo.totalCount,
        rationale: `${generator.element} (${generator.totalCount} count${generator.totalCount === 1 ? "" : "s"}) feeds ${target} (${tInfo.totalCount}) on the Wu Xing generation cycle (${generator.element} → ${target}); cultivate ${target} functions by channeling existing ${generator.element} strengths rather than starting from scratch.`,
      });
    } else if (controller.totalCount >= 2) {
      bridges.push({
        evidenceId: `compensation:wu-xing:${sourceTag}:${controller.element.toLowerCase()}-stabilizes-${target.toLowerCase()}`,
        targetElement: target,
        targetStatus,
        supportingElement: controller.element,
        relationship: "controls_balance",
        supportingCount: controller.totalCount,
        targetCount: tInfo.totalCount,
        rationale: `${target} (${tInfo.totalCount}) is ${targetStatus} while its controlling counterpart ${controller.element} (${controller.totalCount}) is active (${controller.element} → ${target}); deliberate practice or collaboration keeps ${controller.element} from overshadowing ${target} functions.`,
      });
    }
  }

  return bridges;
}

/**
 * Full Doctrine of Absence, Concentration & Compensation calculation:
 * Computes classical birth-date Lo Shu, classical Pythagorean birth-name grid,
 * custom combined grid, Wu Xing symbolic relationship graph, and cross-source comparison.
 */
export function calculateDoctrineOfCompensation(input: {
  birthDate?: string | null;
  birthName?: string | null;
}): DoctrineOfCompensationResult {
  const classicalLoShu = calculateBirthDateLoShuGrid(input.birthDate);
  const classicalPythagorean = calculateBirthNamePythagoreanGrid(input.birthName);

  const hasDate = classicalLoShu.status === "calculated";
  const hasName = classicalPythagorean.status === "calculated";

  const combinedRawCounts: Record<LoShuDigit, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
  };

  for (const d of LO_SHU_DIGITS) {
    combinedRawCounts[d] =
      (hasDate ? classicalLoShu.counts[d].count : 0) +
      (hasName ? classicalPythagorean.counts[d].count : 0);
  }

  const birthDateTotal = hasDate ? classicalLoShu.totalCountedDigits : 0;
  const birthNameTotal = hasName ? classicalPythagorean.totalCountedLetters : null;
  const combinedTotal = birthDateTotal + (birthNameTotal ?? 0);

  const combinedCounts = {} as Record<LoShuDigit, CombinedDigitEntry>;
  for (const d of LO_SHU_DIGITS) {
    const bdCount = hasDate ? classicalLoShu.counts[d].count : 0;
    const bnCount = hasName ? classicalPythagorean.counts[d].count : null;
    const totalCount = combinedRawCounts[d];
    let sourceAttribution: DigitSourceAttribution = "neither";
    if (bdCount > 0 && bnCount != null && bnCount > 0) {
      sourceAttribution = "both";
    } else if (bdCount > 0) {
      sourceAttribution = "birth_date_only";
    } else if (bnCount != null && bnCount > 0) {
      sourceAttribution = "birth_name_only";
    }
    combinedCounts[d] = {
      digit: d,
      element: DIGIT_TO_WU_XING[d],
      functionLabel: LO_SHU_FUNCTION_LABELS[d].label,
      birthDateCount: bdCount,
      birthDateProportion: hasDate ? classicalLoShu.counts[d].proportion : 0,
      birthNameCount: bnCount,
      birthNameProportion: hasName ? classicalPythagorean.counts[d].proportion : null,
      combinedCount: totalCount,
      combinedProportion: combinedTotal > 0 ? round4(totalCount / combinedTotal) : 0,
      classification: classifyCount(totalCount),
      sourceAttribution,
    };
  }

  const customCombined: CustomCombinedGrid = {
    methodKind: "custom_combined",
    status: hasDate || hasName ? "calculated" : "not_calculated",
    ...(!hasDate && !hasName
      ? { reason: "Neither a valid Gregorian birth date nor a mappable full birth name was supplied." }
      : !hasName
        ? {
            reason:
              "Calculated from Gregorian birth date only; birth-name grid is not_calculated.",
          }
        : !hasDate
          ? {
              reason:
                "Calculated from full birth name only; birth-date Lo Shu grid is not_calculated.",
            }
          : {}),
    includesBirthDate: hasDate,
    includesBirthName: hasName,
    rawTotals: {
      birthDateTotal,
      birthNameTotal,
      combinedTotal,
    },
    nonComparabilityNotice: NON_COMPARABILITY_NOTICE,
    counts: combinedCounts,
    absentDigits: LO_SHU_DIGITS.filter(d => combinedRawCounts[d] === 0),
    singleDigits: LO_SHU_DIGITS.filter(d => combinedRawCounts[d] === 1),
    repeatedDigits: LO_SHU_DIGITS.filter(d => combinedRawCounts[d] >= 2),
    planes: evaluatePlanesFromCounts(combinedRawCounts),
    wuXingTotals: evaluateWuXingFromCounts(combinedRawCounts, combinedTotal),
  };

  // Cross-source comparison
  const absentInBoth: LoShuDigit[] = [];
  const sourceSpecificCompensation: CrossSourceComparison["sourceSpecificCompensation"] = [];
  const sharedConcentration: CrossSourceComparison["sharedConcentration"] = [];
  const possibleOverexpression: CrossSourceComparison["possibleOverexpression"] = [];

  if (hasDate && hasName) {
    for (const d of LO_SHU_DIGITS) {
      const bd = classicalLoShu.counts[d].count;
      const bn = classicalPythagorean.counts[d].count;
      const total = bd + bn;
      const element = DIGIT_TO_WU_XING[d];
      const fn = LO_SHU_FUNCTION_LABELS[d];

      if (bd === 0 && bn === 0) {
        absentInBoth.push(d);
      } else if (bd === 0 && bn > 0) {
        sourceSpecificCompensation.push({
          digit: d,
          element,
          functionLabel: fn.label,
          absentIn: "birth_date",
          presentIn: "birth_name",
          presentCount: bn,
          summary: `Digit ${d} (${element} · ${fn.label}) is absent in the birth-date Lo Shu grid (0) but represented in the birth-name grid (${bn}).`,
        });
      } else if (bd > 0 && bn === 0) {
        sourceSpecificCompensation.push({
          digit: d,
          element,
          functionLabel: fn.label,
          absentIn: "birth_name",
          presentIn: "birth_date",
          presentCount: bd,
          summary: `Digit ${d} (${element} · ${fn.label}) is absent in the birth-name grid (0) but represented in the birth-date Lo Shu grid (${bd}).`,
        });
      } else if (bd >= 1 && bn >= 1 && (bd >= 2 || bn >= 2 || total >= 3)) {
        sharedConcentration.push({
          digit: d,
          element,
          functionLabel: fn.label,
          birthDateCount: bd,
          birthNameCount: bn,
          combinedCount: total,
          summary: `Digit ${d} (${element} · ${fn.label}) concentrates across both sources (birth date ${bd}, birth name ${bn}, combined ${total}).`,
        });
      }

      if (bd >= 3 || bn >= 4 || (bd >= 2 && bn >= 3) || combinedCounts[d].combinedProportion >= 0.25) {
        possibleOverexpression.push({
          digit: d,
          element,
          functionLabel: fn.label,
          birthDateCount: bd,
          birthNameCount: bn,
          combinedCount: total,
          triggerReason: `High concentration: birth date ${bd}/${birthDateTotal} (${(classicalLoShu.counts[d].proportion * 100).toFixed(0)}%), birth name ${bn}/${birthNameTotal} (${(classicalPythagorean.counts[d].proportion * 100).toFixed(0)}%).`,
          excessWatch: fn.excessWatch,
        });
      }
    }
  } else if (hasDate) {
    for (const d of LO_SHU_DIGITS) {
      const bd = classicalLoShu.counts[d].count;
      const fn = LO_SHU_FUNCTION_LABELS[d];
      if (bd >= 3 || classicalLoShu.counts[d].proportion >= 0.34) {
        possibleOverexpression.push({
          digit: d,
          element: DIGIT_TO_WU_XING[d],
          functionLabel: fn.label,
          birthDateCount: bd,
          birthNameCount: null,
          combinedCount: bd,
          triggerReason: `Repeated in birth-date Lo Shu grid (${bd}/${birthDateTotal}, ${(classicalLoShu.counts[d].proportion * 100).toFixed(0)}%).`,
          excessWatch: fn.excessWatch,
        });
      }
    }
  } else if (hasName) {
    for (const d of LO_SHU_DIGITS) {
      const bn = classicalPythagorean.counts[d].count;
      const fn = LO_SHU_FUNCTION_LABELS[d];
      if (bn >= 4 || classicalPythagorean.counts[d].proportion >= 0.25) {
        possibleOverexpression.push({
          digit: d,
          element: DIGIT_TO_WU_XING[d],
          functionLabel: fn.label,
          birthDateCount: 0,
          birthNameCount: bn,
          combinedCount: bn,
          triggerReason: `Repeated in birth-name grid (${bn}/${birthNameTotal}, ${(classicalPythagorean.counts[d].proportion * 100).toFixed(0)}%).`,
          excessWatch: fn.excessWatch,
        });
      }
    }
  }

  const comparison: CrossSourceComparison = {
    status:
      hasDate && hasName
        ? "calculated"
        : hasDate || hasName
          ? "partial_single_source"
          : "not_calculated",
    note:
      hasDate && hasName
        ? "Cross-source comparison contrasts classical birth-date Lo Shu counts against independent Pythagorean birth-name counts without flattening raw totals."
        : hasDate
          ? "Birth-name grid is not_calculated; absent-in-both and source-specific name compensation are withheld until a valid full birth name is supplied."
          : hasName
            ? "Birth-date Lo Shu grid is not_calculated; cross-source comparison awaits a valid Gregorian birth date."
            : "Neither source is calculated.",
    absentInBoth,
    sourceSpecificCompensation,
    sharedConcentration,
    possibleOverexpression,
  };

  const activeWuXingTotals =
    hasDate && hasName
      ? customCombined.wuXingTotals
      : hasDate
        ? classicalLoShu.wuXingTotals
        : classicalPythagorean.wuXingTotals;

  const compensationBridges =
    hasDate || hasName
      ? buildWuXingCompensationBridges(
          activeWuXingTotals,
          hasDate && hasName ? "combined" : hasDate ? "birth-date" : "birth-name"
        )
      : [];

  const evidenceIds: string[] = [];
  if (hasDate) {
    evidenceIds.push("compensation:lo-shu:birth-date");
    for (const p of classicalLoShu.planes) {
      if (p.status === "complete" || p.status === "empty") {
        evidenceIds.push(`compensation:lo-shu:plane:${p.id}:${p.status}`);
      }
    }
  } else {
    evidenceIds.push("compensation:lo-shu:birth-date:not_calculated");
  }
  if (hasName) {
    evidenceIds.push("compensation:pythagorean:birth-name");
  } else {
    evidenceIds.push("compensation:pythagorean:birth-name:not_calculated");
  }
  if (hasDate && hasName) {
    evidenceIds.push("compensation:custom-combined:grid");
  }
  for (const bridge of compensationBridges) {
    evidenceIds.push(bridge.evidenceId);
  }

  return {
    schemaVersion: "doctrine-of-compensation-v1",
    classicalLoShu,
    classicalPythagorean,
    customCombined,
    wuXingGraph: {
      note: "Wu Xing generation (Water → Wood → Fire → Earth → Metal → Water) and control (Wood → Earth → Water → Fire → Metal → Wood) are used as a symbolic relationship graph, not measured physical strengths.",
      generationCycle: WU_XING_GENERATION_CYCLE,
      controlCycle: WU_XING_CONTROL_CYCLE,
      nodes: WU_XING_NODES,
      compensationBridges,
    },
    comparison,
    methodologicalDisclaimer: METHODOLOGICAL_DISCLAIMER,
    evidenceIds: Array.from(new Set(evidenceIds)),
  };
}
