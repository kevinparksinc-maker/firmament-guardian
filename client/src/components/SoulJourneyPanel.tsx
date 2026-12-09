import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Cpu,
  Database,
  Flame,
  Info,
  Layers,
  Milestone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  XCircle,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AudioReader } from "@/components/AudioReader";
import { readingCacheIdentity } from "@shared/readingIdentity";
import { readingProse } from "@shared/readingProse";
import { formatReadingError } from "@/lib/utils";
import type { ChartResult } from "../../../server/astronomy";
import type {
  SoulJourneyHouseProfile,
  SoulJourneyLevel,
  SoulJourneyMode,
  SoulJourneyPillar,
  SoulJourneyReading,
} from "../../../server/soulJourneyEngine";

import { CompensationTrailView } from "./CompensationTrailView";

const SOUL_JOURNEY_CACHE = new Map<string, SoulJourneyReading>();
const SOUL_JOURNEY_INFLIGHT = new Map<string, Promise<SoulJourneyReading>>();

export interface SoulJourneyPanelProps {
  chart: ChartResult;
  mode?: SoulJourneyMode;
  question?: string;
  presentation?: "summary" | "full" | "evidence";
  birthName?: string;
  endOfLifeDate?: string;
}

function splitParagraphs(text: string): string[] {
  return readingProse(text)
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);
}

const PILLAR_ACCENT: Record<
  SoulJourneyPillar,
  { border: string; badge: string; dot: string; scopeTag: string }
> = {
  "foundational-karma": {
    border: "border-orange-400/25 hover:border-orange-400/45",
    badge: "bg-orange-500/15 text-orange-200 border-orange-400/35",
    dot: "bg-orange-400",
    scopeTag: "Lifelong Foundation",
  },
  "dharma-and-destiny": {
    border: "border-amber-400/25 hover:border-amber-400/45",
    badge: "bg-amber-500/15 text-amber-200 border-amber-400/35",
    dot: "bg-amber-400",
    scopeTag: "Life Purpose & Calling",
  },
  "artha-karma-mastery": {
    border: "border-yellow-400/25 hover:border-yellow-400/45",
    badge: "bg-yellow-500/15 text-yellow-200 border-yellow-400/35",
    dot: "bg-yellow-300",
    scopeTag: "Work, Money & Mastery",
  },
  "kama-moksha-legacy": {
    border: "border-violet-400/25 hover:border-violet-400/45",
    badge: "bg-violet-500/15 text-violet-200 border-violet-400/35",
    dot: "bg-violet-300",
    scopeTag: "Love, People & Peace",
  },
  "lifetime-dasha-arc": {
    border: "border-emerald-400/25 hover:border-emerald-400/45",
    badge: "bg-emerald-500/15 text-emerald-200 border-emerald-400/35",
    dot: "bg-emerald-300",
    scopeTag: "Life Chapters Over Time",
  },
  "current-activation": {
    border: "border-cyan-400/30 hover:border-cyan-400/55",
    badge: "bg-cyan-500/15 text-cyan-200 border-cyan-400/35",
    dot: "bg-cyan-300",
    scopeTag: "Right Now · Current Season",
  },
};

const LEVEL_GROUPS: Array<{
  level: SoulJourneyLevel;
  kicker: string;
  heading: string;
  subtitle: string;
  accentClass: string;
}> = [
  {
    level: "carrying",
    kicker: "Part 1 · Where You Start",
    heading: "What You Came Into This Life Carrying",
    subtitle: "Your natural gifts, lifelong strengths, and the deep tensions you have been carrying from the beginning.",
    accentClass: "text-orange-300 border-orange-400/25",
  },
  {
    level: "developing",
    kicker: "Part 2 · Where You Are Going",
    heading: "What Your Life Is Growing Toward",
    subtitle: "Your calling, your work and money, your closest relationships, what you are learning to let go of, and what you leave behind.",
    accentClass: "text-amber-300 border-amber-400/25",
  },
  {
    level: "activation",
    kicker: "Part 3 · Timing & Right Now",
    heading: "How Your Life Unfolds Over Time — And Where You Stand Now",
    subtitle: "Your major life chapters across the years, followed separately by what is active in your life right now.",
    accentClass: "text-cyan-300 border-cyan-400/25",
  },
];

function HouseTriadGrid({
  title,
  accent,
  houses,
}: {
  title: string;
  accent: string;
  houses: SoulJourneyHouseProfile[];
}) {
  return (
    <div className="space-y-2">
      <div className={`text-[10px] font-mono font-bold uppercase tracking-wider ${accent}`}>
        {title}
      </div>
      <div className="grid gap-2 sm:grid-cols-3 text-xs">
        {houses.map(h => (
          <div
            key={h.house}
            className="rounded-lg border border-white/10 bg-slate-950/80 p-3 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                House {h.house}
              </span>
              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                {h.bhavaBalaRank != null && (
                  <span className="text-emerald-300">BB #{h.bhavaBalaRank}</span>
                )}
                {h.savScore != null && (
                  <span className="text-cyan-300">SAV {h.savScore}</span>
                )}
              </div>
            </div>
            <div className="font-medium text-white">
              {h.sign} · Lord {h.ruler} → H{h.rulerHouse ?? "?"}
            </div>
            <div className="text-[11px] text-slate-400">
              Occupants: {h.occupants.length ? h.occupants.join(", ") : "Unoccupied"}
            </div>
            {h.bhavaBalaVirupas != null && (
              <div className="font-mono text-[10px] text-slate-500">
                Bhava Bala {h.bhavaBalaVirupas}v · {h.bhavaBalaSupport}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SoulJourneyPanel({
  chart,
  mode = "natal",
  question = "Reveal the complete lifetime karmic architecture of my chart, what I came carrying, what my life develops toward, and when these chapters activate.",
  presentation = "full",
  birthName,
  endOfLifeDate,
}: SoulJourneyPanelProps) {
  const [evaluationDateInput, setEvaluationDateInput] = useState("");
  const [endOfLifeDateInput, setEndOfLifeDateInput] = useState(endOfLifeDate ?? "");
  const [appliedEvaluationDate, setAppliedEvaluationDate] = useState<string | undefined>(undefined);
  const [appliedEndOfLifeDate, setAppliedEndOfLifeDate] = useState<string | undefined>(
    endOfLifeDate && /^\d{4}-\d{2}-\d{2}$/.test(endOfLifeDate) ? endOfLifeDate : undefined
  );
  const [showTimelineContext, setShowTimelineContext] = useState(false);

  useEffect(() => {
    const clean =
      endOfLifeDate && /^\d{4}-\d{2}-\d{2}$/.test(endOfLifeDate.trim())
        ? endOfLifeDate.trim()
        : undefined;
    setEndOfLifeDateInput(clean ?? "");
    setAppliedEndOfLifeDate(clean);
  }, [endOfLifeDate]);

  const cacheKey = useMemo(
    () =>
      `soul-journey-genesis-72-v2::${readingCacheIdentity(chart, mode, question)}::name=${birthName ?? ""}::eval=${appliedEvaluationDate ?? "today"}::eol=${appliedEndOfLifeDate ?? "living"}`,
    [chart, mode, question, birthName, appliedEvaluationDate, appliedEndOfLifeDate]
  );

  const [reading, setReading] = useState<SoulJourneyReading | null>(
    () => SOUL_JOURNEY_CACHE.get(cacheKey) ?? null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState<unknown>(null);
  const [showEvidence, setShowEvidence] = useState(presentation === "evidence");
  const [ledgerTab, setLedgerTab] = useState<
    "matrix" | "configurations" | "purusharthas" | "timing" | "compensation" | "sections"
  >("matrix");
  const requestVersion = useRef(0);
  const mutation = trpc.interpretation.soulJourney.useMutation();

  const runSoulJourney = (
    force = false,
    overrideEvalDate?: string | undefined,
    overrideEolDate?: string | undefined
  ) => {
    const effEval = overrideEvalDate !== undefined ? overrideEvalDate : appliedEvaluationDate;
    const effEol = overrideEolDate !== undefined ? overrideEolDate : appliedEndOfLifeDate;
    const effectiveKey = `soul-journey-genesis-72-v2::${readingCacheIdentity(chart, mode, question)}::name=${birthName ?? ""}::eval=${effEval ?? "today"}::eol=${effEol ?? "living"}`;
    const cached = !force ? SOUL_JOURNEY_CACHE.get(effectiveKey) : undefined;
    if (cached) {
      setRequestError(null);
      setIsLoading(false);
      setReading(cached);
      return;
    }
    const version = ++requestVersion.current;
    if (force) setReading(null);
    setRequestError(null);
    setIsLoading(true);

    let inflight = !force ? SOUL_JOURNEY_INFLIGHT.get(effectiveKey) : undefined;
    if (!inflight) {
      inflight = mutation
        .mutateAsync({
          chart,
          mode,
          question,
          ...(birthName ? { birthName } : {}),
          ...(effEval ? { evaluationDate: effEval } : {}),
          ...(effEol ? { endOfLifeDate: effEol } : {}),
        })
        .then(data => {
          SOUL_JOURNEY_CACHE.set(effectiveKey, data);
          return data;
        })
        .finally(() => {
          if (SOUL_JOURNEY_INFLIGHT.get(effectiveKey) === inflight) {
            SOUL_JOURNEY_INFLIGHT.delete(effectiveKey);
          }
        });
      SOUL_JOURNEY_INFLIGHT.set(effectiveKey, inflight);
    }

    inflight.then(
      data => {
        if (version === requestVersion.current) {
          setReading(data);
          setRequestError(null);
          setIsLoading(false);
        }
      },
      err => {
        if (version === requestVersion.current) {
          setRequestError(err);
          setIsLoading(false);
        }
      }
    );
  };

  useEffect(() => {
    const cached = SOUL_JOURNEY_CACHE.get(cacheKey);
    if (cached) {
      setReading(cached);
      setRequestError(null);
      setIsLoading(false);
      return;
    }
    setReading(null);
    runSoulJourney(false);
    return () => {
      requestVersion.current += 1;
    };
  }, [cacheKey]);

  const applyTimelineContext = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEval = /^\d{4}-\d{2}-\d{2}$/.test(evaluationDateInput.trim())
      ? evaluationDateInput.trim()
      : undefined;
    const cleanEol = /^\d{4}-\d{2}-\d{2}$/.test(endOfLifeDateInput.trim())
      ? endOfLifeDateInput.trim()
      : undefined;
    setAppliedEvaluationDate(cleanEval);
    setAppliedEndOfLifeDate(cleanEol);
  };

  const clearTimelineContext = () => {
    setEvaluationDateInput("");
    setEndOfLifeDateInput("");
    setAppliedEvaluationDate(undefined);
    setAppliedEndOfLifeDate(undefined);
  };

  const fullNarrationText = useMemo(() => {
    if (!reading) return "";
    return [
      reading.controllingThesis,
      `What you came carrying: ${reading.threeLevelSummary.whatYouCameCarrying}`,
      `What your life develops toward: ${reading.threeLevelSummary.whatLifeDevelopsToward}`,
      `Chronological activation and where you stand now: ${reading.threeLevelSummary.chronologicalActivationAndNow}`,
      `Releasing: ${reading.soulEvolutionArc.releasing}`,
      `Evolving toward: ${reading.soulEvolutionArc.evolvingToward}`,
      ...reading.sections.map(s => `${s.title}. ${s.prose}`),
    ].join("\n\n");
  }, [reading]);

  return (
    <div className="space-y-6">
      {Boolean(requestError) && !reading && !isLoading && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-400/30 bg-rose-950/35 p-5 text-sm text-rose-100 space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 text-rose-300" />
            Soul Journey reading could not be completed
          </div>
          <p className="text-xs text-rose-200/85">{formatReadingError(requestError)}</p>
          <button
            type="button"
            onClick={() => runSoulJourney(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300/35 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/25 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Soul Journey
          </button>
        </div>
      )}

      {isLoading && !reading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-400/25 bg-gradient-to-br from-slate-950 via-amber-950/15 to-slate-950 p-12 text-center">
          <RefreshCw className="mb-4 h-8 w-8 animate-spin text-amber-300" />
          <h3 className="font-serif text-lg font-medium text-amber-100">
            Synthesizing Your Configuration Intelligence & Complete Soul Journey…
          </h3>
          <p className="mt-1.5 max-w-lg text-xs leading-6 text-slate-400">
            Ranking dominant houses, planetary configurations, Vedic yogas, Shadbala, Bhava Bala,
            Ashtakavarga, Divisional corroboration, verified Fixed Stars, and lifetime Dasha chapters
            before weighing conclusions 70% Vedic / 30% Western.
          </p>
        </div>
      )}

      {reading && (
        <>
          {/* Executive Soul Journey Hero Card */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-slate-950 via-amber-950/20 to-indigo-950/45 p-6 shadow-2xl">
            <div className="pointer-events-none absolute -right-6 -top-6 opacity-10">
              <Sun className="h-40 w-40 text-amber-300" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-200">
                  <Flame className="h-3 w-3 text-amber-300" />
                  {reading.telemetry.validation.passed ? "Karmic Evolution · Soul Journey" : "Karmic Evolution · Coverage incomplete"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-slate-900/80 px-2.5 py-1 text-[10px] font-mono text-slate-200">
                  {reading.weighting.vedicPercent}% Vedic · {reading.weighting.westernArchetypalPercent}% Western
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-950/50 px-2.5 py-1 text-[10px] font-mono text-emerald-200">
                  <Database className="h-3 w-3" />
                  {reading.evidenceLedger.calculatedCount + reading.evidenceLedger.calculatedNoResultCount}/
                  {reading.evidenceLedger.totalMatrixLayers} Calculated
                </span>
                {reading.genesisLayerTrace && <span className="text-xs text-slate-200">{reading.genesisLayerTrace.traced}/{reading.genesisLayerTrace.expected} narrative layers traced · semantic review: {reading.genesisLayerTrace.semanticReview?.status ?? "not-run"}</span>}
                {reading.vedicAnchors.dasha.isHistoricalProfile && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-950/50 px-2.5 py-1 text-[10px] font-mono text-violet-200">
                    <Calendar className="h-3 w-3" />
                    Historical Span{reading.vedicAnchors.dasha.endOfLifeDate ? ` · Ended ${reading.vedicAnchors.dasha.endOfLifeDate}` : ""}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTimelineContext(prev => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-amber-400/40 transition"
                >
                  <Calendar className="h-3 w-3 text-amber-300" />
                  Timeline Context
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => runSoulJourney(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-400/10 px-3 py-1.5 text-[11px] font-medium text-amber-100 hover:bg-amber-400/20 transition disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>

            {showTimelineContext && (
              <form
                onSubmit={applyTimelineContext}
                className="mb-4 rounded-xl border border-slate-700/80 bg-slate-950/85 p-3.5 text-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Optional Historical / Evaluation Window
                  </span>
                  <span className="text-[11px] text-slate-400">
                    End-of-life dates are strictly user-supplied historical context and are never inferred astrologically.
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 items-end">
                  <label className="space-y-1">
                    <span className="block font-mono text-[10px] text-slate-400">
                      Evaluation Date (optional)
                    </span>
                    <input
                      type="date"
                      value={evaluationDateInput}
                      onChange={e => setEvaluationDateInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-mono text-[10px] text-slate-400">
                      Historical End-of-Life Date (optional)
                    </span>
                    <input
                      type="date"
                      value={endOfLifeDateInput}
                      onChange={e => setEndOfLifeDateInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/30 transition"
                    >
                      Apply Dates
                    </button>
                    {(appliedEvaluationDate || appliedEndOfLifeDate) && (
                      <button
                        type="button"
                        onClick={clearTimelineContext}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white transition"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}

            <p className="font-serif text-lg md:text-xl leading-relaxed text-amber-50">
              {readingProse(reading.controllingThesis)}
            </p>

            {/* Three Levels of Intelligence Overview */}
            <div className="mt-5 grid gap-3 lg:grid-cols-3">
              <div className="rounded-xl border border-orange-300/20 bg-slate-950/75 p-4">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-orange-300">
                  1 · What You Came Carrying
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {readingProse(reading.threeLevelSummary.whatYouCameCarrying)}
                </p>
              </div>
              <div className="rounded-xl border border-amber-300/25 bg-slate-950/75 p-4">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                  2 · What Your Life Develops Toward
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                  {readingProse(reading.threeLevelSummary.whatLifeDevelopsToward)}
                </p>
              </div>
              <div className="rounded-xl border border-cyan-300/25 bg-slate-950/75 p-4">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
                  3 · Timing & Where You Stand Now
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                  {readingProse(reading.threeLevelSummary.chronologicalActivationAndNow)}
                </p>
              </div>
            </div>

            {/* Soul Evolution Axis: Releasing -> Evolving Toward */}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-rose-300/20 bg-slate-950/70 p-4">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-300/90">
                  What You Are Releasing
                </div>
                <p className="mt-1.5 text-xs md:text-sm leading-relaxed text-slate-200">
                  {readingProse(reading.soulEvolutionArc.releasing)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-300/25 bg-slate-950/70 p-4">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-300">
                  <ArrowRight className="h-3 w-3" />
                  What You Are Evolving Toward
                </div>
                <p className="mt-1.5 text-xs md:text-sm leading-relaxed text-slate-100">
                  {readingProse(reading.soulEvolutionArc.evolvingToward)}
                </p>
              </div>
            </div>

            {reading.soulEvolutionArc.currentKarmicStage && (
              <div className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-950/20 px-4 py-3 text-xs leading-relaxed text-cyan-100/95">
                <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300 mr-2">
                  Where You Are Right Now:
                </span>
                {readingProse(reading.soulEvolutionArc.currentKarmicStage)}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <AudioReader text={fullNarrationText} label="Listen to Soul Journey" />
              <button
                type="button"
                onClick={() => setShowEvidence(prev => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 hover:text-amber-200 transition"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {showEvidence
                  ? `Hide ${reading.evidenceLedger.totalMatrixLayers}-Layer Matrix & Configuration Ledger`
                  : `Inspect ${reading.evidenceLedger.totalMatrixLayers}-Layer Matrix & Configuration Ledger`}
                {showEvidence ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* 3 Levels / 6 Differentiated Narrative Chapters */}
          {presentation !== "evidence" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <BookOpen className="h-4 w-4" />
                  Your Lifetime Soul Journey
                </h3>
                <span className="font-mono text-[11px] text-slate-400">
                  3 Parts · {reading.sections.length} Chapters · Lifelong Pattern vs. Current Season
                </span>
              </div>

              {LEVEL_GROUPS.map(group => {
                const groupSections = reading.sections.filter(s => s.level === group.level);
                if (groupSections.length === 0) return null;
                return (
                  <section key={group.level} className="space-y-4">
                    <div className={`border-l-2 pl-4 ${group.accentClass}`}>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-90">
                        {group.kicker}
                      </div>
                      <h4 className="font-serif text-base md:text-lg font-medium text-white mt-0.5">
                        {group.heading}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">{group.subtitle}</p>
                    </div>

                    {group.level === "activation" &&
                      reading.vedicAnchors.configurationIntelligence?.dashaConfigurationMap?.length > 0 && (
                        <div className="rounded-xl border border-emerald-400/20 bg-slate-950/80 p-4 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              Chronological Life Chapters Timeline
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {reading.vedicAnchors.dasha.isHistoricalProfile
                                ? `Recorded Span through ${reading.vedicAnchors.dasha.endOfLifeDate ?? reading.vedicAnchors.dasha.asOfDate}`
                                : `Evaluated as of ${reading.vedicAnchors.dasha.asOfDate}`}
                            </span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                            {reading.vedicAnchors.configurationIntelligence.dashaConfigurationMap.map(ch => (
                              <div
                                key={ch.evidenceId}
                                className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                                  ch.activeAtEvaluationDate
                                    ? "border-amber-400/45 bg-amber-950/30"
                                    : "border-white/10 bg-slate-900/60"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono text-[11px] font-semibold text-white">
                                    {ch.startYear}–{ch.endYear}
                                  </span>
                                  <span className="font-mono text-[10px] text-cyan-300">
                                    Ages {ch.startAge}–{ch.endAge}
                                  </span>
                                </div>
                                <div className="text-[11px] text-amber-200/90 font-medium">
                                  {ch.lifeStageLabel}
                                </div>
                                {(ch.natalSummary || ch.activatedConfigurationTitles.length > 0) && (
                                  <div className="text-[10px] text-slate-400 line-clamp-2">
                                    {ch.natalSummary || ch.activatedConfigurationTitles[0]}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    <div className="space-y-4">
                      {groupSections.map(section => {
                        const globalIdx = reading.sections.indexOf(section);
                        const style =
                          PILLAR_ACCENT[section.pillar] ?? PILLAR_ACCENT["foundational-karma"];
                        const paragraphs = splitParagraphs(section.prose);
                        const isPresentWindow = section.pillar === "current-activation";
                        return (
                          <article
                            key={section.id}
                            className={`rounded-2xl border bg-slate-950/75 p-5 md:p-6 shadow-lg transition-all ${style.border}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider ${style.badge}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                                {globalIdx + 1}. {section.pillarLabel}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                                  isPresentWindow ? "text-cyan-300" : "text-slate-400"
                                }`}
                              >
                                {isPresentWindow ? (
                                  <Clock className="h-3 w-3" />
                                ) : (
                                  <Milestone className="h-3 w-3" />
                                )}
                                {style.scopeTag}
                              </span>
                            </div>

                            <h5 className="font-serif text-lg md:text-xl font-medium text-white mb-3">
                              {section.title}
                            </h5>

                            <div className="space-y-3 text-sm leading-7 text-slate-200">
                              {paragraphs.map((p, pi) => (
                                <p key={pi}>{p}</p>
                              ))}
                            </div>

                            {section.soulShift && (
                              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-amber-100/90">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300 mr-2">
                                  The Bottom Line:
                                </span>
                                {readingProse(section.soulShift)}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Collapsible Complete Matrix, Configuration Intelligence & Telemetry Ledger */}
          {showEvidence && (
            <div className="rounded-2xl border border-amber-400/25 bg-slate-950/90 p-5 md:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-amber-300" />
                    <h3 className="text-sm font-bold text-white">
                      Internal Evidence Ledger · {reading.evidenceLedger.totalMatrixLayers}-Layer Natal Matrix & Configuration Intelligence
                    </h3>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Single authoritative lossless packet ranked by Configuration Intelligence.
                    70% Vedic / 30% Western weighting is applied strictly at the interpretive conclusion level.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                  <span className="rounded-md border border-emerald-400/30 bg-emerald-950/40 px-2 py-1 text-emerald-200">
                    Calculated: {reading.evidenceLedger.calculatedCount}
                  </span>
                  {reading.evidenceLedger.calculatedNoResultCount > 0 && (
                    <span className="rounded-md border border-amber-400/30 bg-amber-950/40 px-2 py-1 text-amber-200">
                      Calculated (0 Qualifying): {reading.evidenceLedger.calculatedNoResultCount}
                    </span>
                  )}
                  {reading.evidenceLedger.referenceOnlyCount > 0 && (
                    <span className="rounded-md border border-cyan-400/30 bg-cyan-950/40 px-2 py-1 text-cyan-200">
                      Reference-Only: {reading.evidenceLedger.referenceOnlyCount}
                    </span>
                  )}
                  {reading.evidenceLedger.unavailableCount > 0 && (
                    <span className="rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-slate-300">
                      Unavailable: {reading.evidenceLedger.unavailableCount}
                    </span>
                  )}
                  {reading.evidenceLedger.failedCount > 0 && (
                    <span className="rounded-md border border-rose-400/35 bg-rose-950/50 px-2 py-1 text-rose-200">
                      Failed: {reading.evidenceLedger.failedCount}
                    </span>
                  )}
                </div>
              </div>

              {reading.genesisLayerTrace && (
                <details className="rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                  <summary className="cursor-pointer">Genesis story trace: {reading.genesisLayerTrace.traced}/{reading.genesisLayerTrace.expected} applicable layers</summary>
                  <p className="mt-2">AI-attributed passages matched to supplied evidence IDs; not an independent check of interpretive accuracy.</p>
                  {reading.genesisLayerTrace.missing.length > 0 && <p className="mt-2 text-amber-300">Missing narrative traces: {reading.genesisLayerTrace.missing.join(", ")}</p>}
                  {reading.genesisLayerTrace.rows.map(r => <div key={r.layerId} className="mt-2"><strong>{r.layerId}</strong><p>{r.contribution}</p><p className="italic">{r.quote}</p></div>)}
                </details>
              )}
              {/* Model Telemetry & Deterministic Acceptance Validation Bar */}
              {reading.telemetry && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-[11px] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <Cpu className="h-3.5 w-3.5 text-cyan-300" />
                      <span className="text-slate-200 font-semibold">
                        {reading.telemetry.provider.toUpperCase()} · {reading.telemetry.model}
                      </span>
                      {reading.telemetry.fallbackUsed && (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-950/50 px-1.5 py-0.5 text-[10px] text-amber-200">
                          <AlertTriangle className="h-3 w-3" />
                          Fallback from {reading.telemetry.primaryModelAttempted}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
                          reading.telemetry.validation.passed
                            ? "border-emerald-400/35 bg-emerald-950/45 text-emerald-200"
                            : "border-rose-400/45 bg-rose-950/55 text-rose-200"
                        }`}
                      >
                        {reading.telemetry.validation.passed ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldAlert className="h-3 w-3" />
                        )}
                        Deterministic Gate:{" "}
                        {reading.telemetry.validation.passed ? "PASSED" : "FLAGGED"} (
                        {reading.telemetry.attempts} attempt{reading.telemetry.attempts === 1 ? "" : "s"})
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-slate-400">
                    {reading.telemetry.generation && (
                      <span>Selected attempt: {reading.telemetry.generation.selectedAttempt}</span>
                    )}
                    {reading.telemetry.generation?.completedAttempts?.map(({ attempt, provenance }) => (
                      <span key={attempt}>
                        Attempt {attempt}: {provenance.provider ?? "unknown"} · {provenance.model} · {provenance.finishReason ?? "unknown stop reason"}
                      </span>
                    ))}
                    <span>Prompt: {reading.telemetry.promptChars.toLocaleString()} chars</span>
                    {reading.telemetry.inputTokens != null && (
                      <span>
                        Tokens: {reading.telemetry.inputTokens.toLocaleString()} in /{" "}
                        {(reading.telemetry.outputTokens ?? 0).toLocaleString()} out
                      </span>
                    )}
                    <span>Latency: {(reading.telemetry.durationMs / 1000).toFixed(1)}s</span>
                    <span>Authoritative Packet: Single Lossless</span>
                  </div>
                  {reading.telemetry.fallbackReason && (
                    <div className="text-[11px] text-amber-200/90">
                      Fallback disclosure: {reading.telemetry.fallbackReason}
                    </div>
                  )}
                  {!reading.telemetry.validation.passed && reading.telemetry.validation.failures.length > 0 && (
                    <div className="rounded-lg border border-rose-400/30 bg-rose-950/35 p-2 text-[11px] text-rose-200 space-y-0.5">
                      <div className="font-mono text-[10px] uppercase font-bold text-rose-300">
                        Acceptance Gate Findings (Not Silently Marked Passed):
                      </div>
                      {reading.telemetry.validation.failures.map((f, idx) => (
                        <div key={idx}>• {f}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Ledger Navigation Sub-Tabs */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "matrix", label: `${reading.evidenceLedger.totalMatrixLayers}-Layer Matrix & Pipeline` },
                    { id: "configurations", label: "Configuration Intelligence" },
                    { id: "purusharthas", label: "4 Purusharthas & Divisionals" },
                    { id: "timing", label: "Lifetime Dasha vs. Current Timing" },
                    { id: "compensation", label: "Compensation & Lo Shu" },
                    { id: "sections", label: "Conclusion Traceability" },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLedgerTab(tab.id)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-mono transition ${
                      ledgerTab === tab.id
                        ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: 23-Layer Matrix Status Table + 17 Placement Pipeline Methods */}
              {ledgerTab === "matrix" && (
                <div className="space-y-5">
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 font-mono text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2.5">Astrological Layer</th>
                          <th className="px-3 py-2.5">Karmic Purpose</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5">Ledger Audit Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {reading.evidenceLedger.matrixLayers.map(layer => (
                          <tr key={layer.layerKey} className="bg-slate-950/60 hover:bg-slate-900/40">
                            <td className="px-3 py-2 font-medium text-white whitespace-nowrap">
                              {layer.label}
                              <div className="font-mono text-[9px] text-slate-500">{layer.layerKey}</div>
                            </td>
                            <td className="px-3 py-2 text-slate-300">{layer.karmicPurpose}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {layer.status === "calculated" && (
                                <span className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-950/50 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                                  <CheckCircle2 className="h-3 w-3" />
                                  calculated ({layer.evidenceCount})
                                </span>
                              )}
                              {layer.status === "calculated-no-qualifying-result" && (
                                <span className="inline-flex items-center gap-1 rounded border border-amber-400/30 bg-amber-950/50 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                                  <Info className="h-3 w-3" />
                                  calculated (0 qualifying)
                                </span>
                              )}
                              {layer.status === "reference-only" && (
                                <span className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-950/50 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                                  <Info className="h-3 w-3" />
                                  reference-only
                                </span>
                              )}
                              {layer.status === "unavailable" && (
                                <span className="inline-flex items-center gap-1 rounded border border-slate-600 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                                  <XCircle className="h-3 w-3" />
                                  unavailable
                                </span>
                              )}
                              {layer.status === "failed" && (
                                <span className="inline-flex items-center gap-1 rounded border border-rose-400/35 bg-rose-950/50 px-2 py-0.5 font-mono text-[10px] text-rose-200">
                                  <AlertCircle className="h-3 w-3" />
                                  failed
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-[11px] text-slate-400">{layer.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Shared Placement Precision Pipeline Methods */}
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                      Inherited Planetary Precision Pipeline ({reading.evidenceLedger.placementPipelineMethods.length} Methods)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {reading.evidenceLedger.placementPipelineMethods.map(m => (
                        <span
                          key={m.method}
                          className={`rounded-md border px-2 py-1 font-mono text-[10px] ${
                            m.status === "included" || m.status === "available"
                              ? "border-emerald-400/25 bg-emerald-950/35 text-emerald-200"
                              : m.status === "reference-only"
                              ? "border-cyan-400/25 bg-cyan-950/35 text-cyan-200"
                              : "border-slate-700 bg-slate-900 text-slate-400"
                          }`}
                        >
                          {m.label} · {m.evidenceCount}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Ranked Configuration Intelligence + Interconnected Configurations */}
              {ledgerTab === "configurations" && (
                <div className="space-y-4">
                  {/* Deterministic Ranked Configurations */}
                  {reading.vedicAnchors.configurationIntelligence?.rankedConfigurations?.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                        Ranked Chart Configurations (Deduplicated Independent Witness Axes)
                      </div>
                      <div className="grid gap-2.5 lg:grid-cols-2">
                        {reading.vedicAnchors.configurationIntelligence.rankedConfigurations.map(rc => (
                          <div
                            key={rc.id}
                            className="rounded-xl border border-amber-400/25 bg-slate-900/75 p-3.5 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-amber-100">
                                #{rc.rank} · {rc.title}
                              </span>
                              <span className="rounded border border-amber-400/30 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                                {rc.independentWitnessAxes.length} axes · score {rc.score}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-200 leading-relaxed">{rc.summary}</p>
                            {rc.divisionalCorroboration.length > 0 && (
                              <div className="text-[10px] text-cyan-200/90">
                                Vargas: {rc.divisionalCorroboration.join(" · ")}
                              </div>
                            )}
                            {rc.limitationsAndMitigations.length > 0 && (
                              <div className="text-[10px] text-rose-200/90">
                                Mitigations: {rc.limitationsAndMitigations.join(" · ")}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Major Contradictions & Mitigations */}
                  {reading.vedicAnchors.configurationIntelligence?.contradictionsAndMitigations?.length > 0 && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-3.5 space-y-2 text-xs">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Chart Polarities & Mitigating Testimony
                      </div>
                      <div className="grid gap-2 md:grid-cols-2">
                        {reading.vedicAnchors.configurationIntelligence.contradictionsAndMitigations.map(cm => (
                          <div
                            key={cm.id}
                            className="rounded-lg border border-white/10 bg-slate-950/70 p-2.5 space-y-1"
                          >
                            <div className="font-semibold text-white">{cm.title}</div>
                            <div className="text-[11px] text-emerald-200/90">Strength: {cm.strongPole}</div>
                            <div className="text-[11px] text-rose-200/90">Limit: {cm.limitingPole}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 md:grid-cols-2">
                    {reading.vedicAnchors.nodalAxis && (
                      <div className="rounded-xl border border-orange-400/20 bg-slate-900/70 p-4 space-y-2 text-xs">
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-orange-300">
                          Rahu & Ketu Nodal Axis
                        </div>
                        <p className="text-slate-300">
                          <strong className="text-rose-200">Ketu (Release):</strong>{" "}
                          {reading.vedicAnchors.nodalAxis.ketu.position} · H
                          {reading.vedicAnchors.nodalAxis.ketu.house} ·{" "}
                          {reading.vedicAnchors.nodalAxis.ketu.nakshatra} P
                          {reading.vedicAnchors.nodalAxis.ketu.pada} (Host:{" "}
                          {reading.vedicAnchors.nodalAxis.ketu.dispositor} in H
                          {reading.vedicAnchors.nodalAxis.ketu.dispositorHouse ?? "?"} · Rasi Drishti → H
                          {reading.vedicAnchors.nodalAxis.ketu.rasiDrishtiHouses.join(", H")})
                        </p>
                        <p className="text-slate-300">
                          <strong className="text-emerald-200">Rahu (Evolve Toward):</strong>{" "}
                          {reading.vedicAnchors.nodalAxis.rahu.position} · H
                          {reading.vedicAnchors.nodalAxis.rahu.house} ·{" "}
                          {reading.vedicAnchors.nodalAxis.rahu.nakshatra} P
                          {reading.vedicAnchors.nodalAxis.rahu.pada} (Host:{" "}
                          {reading.vedicAnchors.nodalAxis.rahu.dispositor} in H
                          {reading.vedicAnchors.nodalAxis.rahu.dispositorHouse ?? "?"} · Rasi Drishti → H
                          {reading.vedicAnchors.nodalAxis.rahu.rasiDrishtiHouses.join(", H")})
                        </p>
                      </div>
                    )}

                    <div className="rounded-xl border border-yellow-400/20 bg-slate-900/70 p-4 space-y-2 text-xs">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-yellow-300">
                        Chara Karakas, Vedic Yogas & Fixed Stars
                      </div>
                      {reading.vedicAnchors.atmakaraka && (
                        <p className="text-slate-200">
                          <strong className="text-amber-200">Atmakaraka:</strong>{" "}
                          {reading.vedicAnchors.atmakaraka.planet} ({reading.vedicAnchors.atmakaraka.position}, H
                          {reading.vedicAnchors.atmakaraka.house}, {reading.vedicAnchors.atmakaraka.nakshatra}, D9{" "}
                          {reading.vedicAnchors.atmakaraka.d9 ?? "N/A"}, D10{" "}
                          {reading.vedicAnchors.atmakaraka.d10 ?? "N/A"})
                        </p>
                      )}
                      {(reading.vedicAnchors.amatyakaraka || reading.vedicAnchors.darakaraka) && (
                        <p className="text-slate-300">
                          {reading.vedicAnchors.amatyakaraka && <>Amatyakaraka: {reading.vedicAnchors.amatyakaraka}</>}
                          {reading.vedicAnchors.amatyakaraka && reading.vedicAnchors.darakaraka && " · "}
                          {reading.vedicAnchors.darakaraka && <>Darakaraka: {reading.vedicAnchors.darakaraka}</>}
                        </p>
                      )}
                      {reading.vedicAnchors.detectedYogas.length > 0 && (
                        <p className="text-slate-300">
                          <strong className="text-slate-100">Yogas:</strong>{" "}
                          {reading.vedicAnchors.detectedYogas.slice(0, 6).join(" · ")}
                        </p>
                      )}
                      {reading.vedicAnchors.verifiedFixedStars.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-slate-300">
                            <strong className="text-cyan-200">
                              Active Fixed-Star Configurations ({reading.vedicAnchors.verifiedFixedStars.length}
                              {reading.vedicAnchors.configurationIntelligence?.fixedStarSynthesisPlan?.witnessSummary
                                ? ` contacts → ${reading.vedicAnchors.configurationIntelligence.fixedStarSynthesisPlan.witnessSummary.domainLevelIndependentAxes} independent domain axes`
                                : ""}
                              ):
                            </strong>{" "}
                            {reading.vedicAnchors.verifiedFixedStars
                              .map(
                                fs =>
                                  `${fs.body} ${fs.contactType} ${fs.starName} (${fs.orbDeg.toFixed(2)}°${fs.isRoyalStar ? ", Royal" : ""}, ${fs.emphasisTier})`
                              )
                              .join(" · ")}
                          </p>
                          {reading.fixedStarCoverageAudit && (
                            <p className="text-[11px] text-emerald-300/90">
                              Finished narrative coverage: {reading.fixedStarCoverageAudit.interpretedContactCount}/{reading.fixedStarCoverageAudit.totalActiveContacts} contacts ({reading.fixedStarCoverageAudit.coveragePercent}%) woven across {reading.fixedStarCoverageAudit.interpretedGroupCount}/{reading.fixedStarCoverageAudit.domainGroupCount} life domains ({reading.fixedStarCoverageAudit.independentWitnessAxes} independent witness axes).
                            </p>
                          )}
                          {reading.vedicAnchors.passiveFixedStars && (
                            <p className="text-[11px] text-slate-400">
                              {reading.vedicAnchors.passiveFixedStars.length} passive fixed-star placements displayed in chart details only (excluded from synthesis).
                            </p>
                          )}
                        </div>
                      ) : (
                        reading.vedicAnchors.fixedStarContacts.length > 0 && (
                          <p className="text-slate-300">
                            <strong className="text-cyan-200">Active Fixed Stars:</strong>{" "}
                            {reading.vedicAnchors.fixedStarContacts.join(" · ")}
                          </p>
                        )
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-200">
                      Unified Interconnected Planetary Configurations ({reading.vedicAnchors.interconnectedConfigurations.length} Bodies)
                    </div>
                    <div className="grid gap-2.5 lg:grid-cols-2">
                      {reading.vedicAnchors.interconnectedConfigurations.map(cfg => (
                        <div
                          key={cfg.planet}
                          className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">
                              {cfg.planet}
                              {cfg.charaKaraka && (
                                <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] text-amber-200">
                                  {cfg.charaKaraka}
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-[10px] text-amber-300">
                              {cfg.position} · H{cfg.agentHouse}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Rules: {cfg.rulesHouses.length ? `H${cfg.rulesHouses.join(", H")}` : "None"} · Dispositor:{" "}
                            {cfg.dispositorChain} ({cfg.reception})
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {cfg.nakshatra} P{cfg.pada} ({cfg.nakshatraDeity}) · Manzil: {cfg.manzil}
                          </div>
                          <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                            {cfg.shadbalaVirupas != null && (
                              <span className="rounded border border-emerald-400/25 bg-emerald-950/40 px-1.5 py-0.5 text-emerald-200">
                                Shadbala {cfg.shadbalaVirupas}v (#{cfg.shadbalaRank}/7)
                              </span>
                            )}
                            {cfg.savScore != null && (
                              <span className="rounded border border-cyan-400/25 bg-cyan-950/40 px-1.5 py-0.5 text-cyan-200">
                                SAV {cfg.savScore}
                                {cfg.bavScore != null ? ` / BAV ${cfg.bavScore}` : ""}
                              </span>
                            )}
                            {cfg.divisionalSigns.D9 && (
                              <span className="rounded border border-amber-400/25 bg-amber-950/40 px-1.5 py-0.5 text-amber-200">
                                D9 {cfg.divisionalSigns.D9}
                              </span>
                            )}
                            {cfg.divisionalSigns.D10 && (
                              <span className="rounded border border-violet-400/25 bg-violet-950/40 px-1.5 py-0.5 text-violet-200">
                                D10 {cfg.divisionalSigns.D10}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            Graha Drishti → H{cfg.grahaDrishtiHouses.join(", H")} | Rasi Drishti → H
                            {cfg.rasiDrishtiHouses.join(", H")}
                          </div>
                          {cfg.mahadashaWindows.length > 0 && (
                            <div className="text-[10px] text-emerald-200/90">
                              Mahadasha: {cfg.mahadashaWindows.join(" | ")}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: All 4 Purushartha Triads + Divisional Charts + Hellenistic Lots */}
              {ledgerTab === "purusharthas" && (
                <div className="space-y-5">
                  <HouseTriadGrid
                    title="Dharma Houses (1, 5, 9) — Purpose, Purva Punya & Rightful Direction"
                    accent="text-amber-300"
                    houses={reading.vedicAnchors.dharmaHouses}
                  />
                  <HouseTriadGrid
                    title="Artha Houses (2, 6, 10) — Material Development, Service & Karma Bhava"
                    accent="text-yellow-300"
                    houses={reading.vedicAnchors.arthaHouses}
                  />
                  <HouseTriadGrid
                    title="Kama Houses (3, 7, 11) — Courage, Desires, Relationships & Fulfillment"
                    accent="text-violet-300"
                    houses={reading.vedicAnchors.kamaHouses}
                  />
                  <HouseTriadGrid
                    title="Moksha Houses (4, 8, 12) — Roots, Transformation & Spiritual Liberation"
                    accent="text-cyan-300"
                    houses={reading.vedicAnchors.mokshaHouses}
                  />

                  {reading.vedicAnchors.divisionalSummary.length > 0 && (
                    <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 space-y-2.5">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-200">
                        Divisional Charts (Vargas: D2, D3, D9, D10)
                      </div>
                      <div className="grid gap-2.5 md:grid-cols-2 text-xs">
                        {reading.vedicAnchors.divisionalSummary.map(div => (
                          <div
                            key={div.division}
                            className="rounded-lg border border-white/10 bg-slate-950/80 p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-amber-200">
                                {div.division} · {div.name}
                              </span>
                              <span className="font-mono text-[10px] text-cyan-300">
                                Lagna {div.ascendantSign}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">{div.purpose}</div>
                            <div className="text-[11px] text-slate-200">
                              {div.highlights.join(" · ")}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {reading.vedicAnchors.hellenisticLots.length > 0 && (
                    <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 space-y-2 text-xs">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                        Hellenistic & Hermetic Lots
                      </div>
                      <ul className="grid gap-1 sm:grid-cols-2 text-slate-300">
                        {reading.vedicAnchors.hellenisticLots.map((lot, i) => (
                          <li key={i} className="text-[11px]">• {lot}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Lifetime Dasha Timeline vs. Current Standpoint & Transits */}
              {ledgerTab === "timing" && (
                <div className="space-y-4">
                  {/* PART B: Current Timing Standpoint */}
                  <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/20 p-4 space-y-3">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                      Current Standpoint (Separated from Permanent Blueprint) · As of{" "}
                      {reading.vedicAnchors.dasha.asOfDate}
                    </div>
                    {reading.vedicAnchors.dasha.available ? (
                      <div className="grid gap-2 sm:grid-cols-3 text-xs text-slate-200">
                        {reading.vedicAnchors.dasha.currentMahadasha && (
                          <div className="rounded-lg border border-white/10 bg-slate-950/80 p-3">
                            <div className="text-[10px] font-mono uppercase text-slate-400">
                              Active Mahadasha
                            </div>
                            <div className="mt-1 font-semibold text-amber-200">
                              {reading.vedicAnchors.dasha.currentMahadasha.lord}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                              {reading.vedicAnchors.dasha.currentMahadasha.start} →{" "}
                              {reading.vedicAnchors.dasha.currentMahadasha.end}
                            </div>
                          </div>
                        )}
                        {reading.vedicAnchors.dasha.currentAntardasha && (
                          <div className="rounded-lg border border-white/10 bg-slate-950/80 p-3">
                            <div className="text-[10px] font-mono uppercase text-slate-400">
                              Active Antardasha
                            </div>
                            <div className="mt-1 font-semibold text-amber-100">
                              {reading.vedicAnchors.dasha.currentAntardasha.mahadashaLord} /{" "}
                              {reading.vedicAnchors.dasha.currentAntardasha.antardashaLord}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                              {reading.vedicAnchors.dasha.currentAntardasha.start} →{" "}
                              {reading.vedicAnchors.dasha.currentAntardasha.end}
                            </div>
                          </div>
                        )}
                        {reading.vedicAnchors.dasha.nextMahadasha && (
                          <div className="rounded-lg border border-white/10 bg-slate-950/80 p-3">
                            <div className="text-[10px] font-mono uppercase text-slate-400">
                              Next Mahadasha Shift
                            </div>
                            <div className="mt-1 font-semibold text-cyan-200">
                              {reading.vedicAnchors.dasha.nextMahadasha.lord}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                              Begins {reading.vedicAnchors.dasha.nextMahadasha.start}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-200/90">
                        {reading.vedicAnchors.dasha.timingGap ?? reading.vedicAnchors.dasha.reason}
                      </p>
                    )}

                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[10px] font-mono font-bold uppercase text-cyan-200 mb-1.5">
                        Current Transits Activating Natal Potential
                      </div>
                      {reading.vedicAnchors.currentTransits.length > 0 ? (
                        <ul className="space-y-1 text-xs text-slate-300">
                          {reading.vedicAnchors.currentTransits.map((t, i) => (
                            <li key={i}>• {t}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No tight transit-to-natal contacts active at the evaluated instant.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Full Lifetime Mahadasha Sequence */}
                  {reading.vedicAnchors.dasha.lifetimeMahadashas.length > 0 && (
                    <div className="rounded-xl border border-amber-400/20 bg-slate-900/70 p-4 space-y-2.5">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                        Lifetime Vimshottari Mahadasha Arc (Childhood → Later Life)
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                        {reading.vedicAnchors.dasha.lifetimeMahadashas.map(md => (
                          <div
                            key={md.evidenceId}
                            className={`rounded-lg border p-3 space-y-1 ${
                              md.active
                                ? "border-amber-400/50 bg-amber-950/35"
                                : "border-white/10 bg-slate-950/80"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-white">
                                {md.lord} Mahadasha
                              </span>
                              {md.active && (
                                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] text-amber-200">
                                  ACTIVE NOW
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[10px] text-cyan-300">
                              Ages {md.startAge}–{md.endAge} · {md.start.slice(0, 4)}–{md.end.slice(0, 4)}
                            </div>
                            <div className="text-[11px] text-slate-400">{md.lifeStageLabel}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: Doctrine of Absence, Concentration & Compensation */}
              {ledgerTab === "compensation" && (
                <CompensationTrailView
                  report={reading.vedicAnchors.compensationIntelligence}
                  birthDate={chart.input?.date}
                  birthName={birthName}
                />
              )}

              {/* TAB 6: Section-by-Section Conclusion Traceability */}
              {ledgerTab === "sections" && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300">
                      <Layers className="h-3.5 w-3.5 text-cyan-300" />
                      Per-Chapter Interconnected Configuration & Supporting Layers
                    </div>
                    {reading.sections.map(s => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-white">{s.pillarLabel}</span>
                          <span className="font-mono text-[10px] text-slate-400">{s.levelLabel}</span>
                        </div>
                        <p className="text-emerald-100/90">
                          <span className="font-mono text-[10px] uppercase text-emerald-300 mr-1.5">
                            Configuration:
                          </span>
                          {s.interconnectedConfiguration}
                        </p>
                        <p className="text-amber-100/90">
                          <span className="font-mono text-[10px] uppercase text-amber-300 mr-1.5">
                            Vedic Conclusion (70%):
                          </span>
                          {s.leadingVedicEvidence}
                        </p>
                        <p className="text-cyan-100/90">
                          <span className="font-mono text-[10px] uppercase text-cyan-300 mr-1.5">
                            Western Bridge (30%):
                          </span>
                          {s.westernArchetypalBridge}
                        </p>
                        {s.supportingLayers.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {s.supportingLayers.map(layerKey => (
                              <span
                                key={layerKey}
                                className="rounded border border-cyan-400/25 bg-cyan-950/40 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200"
                              >
                                {layerKey}
                              </span>
                            ))}
                          </div>
                        )}
                        {s.findingIds.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {s.findingIds.map(id => (
                              <span
                                key={id}
                                className="rounded border border-amber-400/25 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-200"
                              >
                                {id}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {reading.stackedWitnesses.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        Colliding Interconnected Witnesses
                      </div>
                      <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                        {reading.stackedWitnesses.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(reading.evidenceLedger.convergences.length > 0 ||
                    reading.evidenceLedger.contradictions.length > 0) && (
                    <div className="grid gap-3 md:grid-cols-2 text-xs">
                      {reading.evidenceLedger.convergences.length > 0 && (
                        <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/15 p-3 space-y-1">
                          <div className="font-mono text-[10px] font-bold uppercase text-emerald-300">
                            Cross-Method Convergences
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                            {reading.evidenceLedger.convergences.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {reading.evidenceLedger.contradictions.length > 0 && (
                        <div className="rounded-xl border border-amber-400/20 bg-amber-950/15 p-3 space-y-1">
                          <div className="font-mono text-[10px] font-bold uppercase text-amber-300">
                            Cross-Method Dynamic Tensions
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                            {reading.evidenceLedger.contradictions.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {reading.gaps.length > 0 && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3 text-xs text-amber-200/90 space-y-1">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Honest Timing & Evidence Boundaries
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {reading.gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
