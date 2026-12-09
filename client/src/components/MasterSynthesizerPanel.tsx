import { readingProse } from "@shared/readingProse";
import { useLocation } from "wouter";
import React, { useState } from "react";
import { Sparkles, BookOpen, ChevronDown, ChevronUp, ShieldCheck, AlertCircle, Layers, Star, RefreshCw, Search, Flame, Table } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { readingCacheIdentity } from "@shared/readingIdentity";
import { formatReadingError } from "@/lib/utils";
import type { ChartResult } from "../../../server/astronomy";
import { PlanetPersonaMatrixSpreadsheet } from "./PlanetPersonaMatrixSpreadsheet";
import { InteractiveNatalCompanion } from "./InteractiveNatalCompanion";
import { SoulJourneyPanel } from "./SoulJourneyPanel";
import { CompensationTrailView } from "./CompensationTrailView";

function renderInlineMarkdown(text: string): React.ReactNode[] {
  // Strip any unbalanced trailing ** so bold never bleeds
  const boldCount = (text.match(/\*\*/g) ?? []).length;
  const safe =
    boldCount % 2 === 1
      ? (() => {
          const i = text.lastIndexOf("**");
          return text.slice(0, i) + text.slice(i + 2);
        })()
      : text;

  const segments = safe.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
}

function FormattedReadingBlocks({ text }: { text: string }) {
  const cleaned = readingProse(text);
  const blocks = cleaned.split(/\n{2,}/).filter(b => b.trim().length > 0);

  return (
    <div className="space-y-3 text-xs md:text-sm text-slate-200 leading-relaxed">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (trimmed === "---") {
          return <hr key={index} className="border-slate-800/80 my-3" />;
        }
        if (/^#{1,6}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,6}\s+/, "");
          return (
            <h5
              key={index}
              className="text-xs md:text-sm font-bold text-cyan-200 pt-1"
            >
              {renderInlineMarkdown(headingText)}
            </h5>
          );
        }
        if (trimmed.startsWith(">")) {
          const quoteText = trimmed.replace(/^>\s*/gm, "");
          return (
            <div
              key={index}
              className="rounded-r-lg border-l-2 border-cyan-500/50 bg-slate-900/70 px-3 py-1.5 text-xs text-cyan-100/90"
            >
              {renderInlineMarkdown(quoteText)}
            </div>
          );
        }

        const lines = trimmed.split("\n").map(l => l.trim()).filter(Boolean);
        const isBulletBlock = lines.length > 0 && lines.every(l => /^[-•]\s+/.test(l));
        if (isBulletBlock) {
          return (
            <ul key={index} className="list-disc pl-5 space-y-1.5 text-slate-200">
              {lines.map((line, li) => (
                <li key={li}>{renderInlineMarkdown(line.replace(/^[-•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="leading-relaxed">
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export interface MasterSynthesizerPanelProps {
  chart: ChartResult;
  presentation?: "summary" | "full" | "evidence";
  initialQuestion?: string;
  mode?: "natal" | "transit" | "combined";
  birthName?: string;
  endOfLifeDate?: string;
}

const MASTER_SYNTHESIS_CACHE = new Map<string, unknown>();
const MASTER_SYNTHESIS_INFLIGHT = new Map<string, Promise<unknown>>();

export function MasterSynthesizerPanel({
  chart,
  initialQuestion,
  presentation = "full",
  mode,
  birthName,
  endOfLifeDate,
}: MasterSynthesizerPanelProps) {
  const [, navigate] = useLocation();
  const [question, setQuestion] = useState(
    initialQuestion || "What is my core life trajectory, purpose, and highest calling?"
  );
  const [submittedQuestion, setSubmittedQuestion] = useState(
    initialQuestion || "What is my core life trajectory, purpose, and highest calling?"
  );
  const [activeTab, setActiveTab] = useState<"story" | "chat" | "matrix" | "evidence">("story");
  const [readingLens, setReadingLens] = useState<"karmic_evolution" | "behavioral">("behavioral");
  const [expandedThemeId, setExpandedThemeId] = useState<string | null>(null);
  const [showEvidenceDrawer, setShowEvidenceDrawer] = useState(presentation === "evidence");
  const [activeEvidenceFilter, setActiveEvidenceFilter] = useState<string | null>(null);

  const synthesizeMutation = trpc.interpretation.masterSynthesize.useMutation();
  type MasterSynthesisResult = NonNullable<typeof synthesizeMutation.data>;
  const [result, setResult] = useState<MasterSynthesisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState<unknown>(null);
  const requestVersion = React.useRef(0);
  const selectedMode = mode ?? chart.readingScope;

  const evidencePercent = result ? Math.round(result.qualityAudit.groundedRatio * 100) : 0;

  const buildCacheKey = (resolvedQ: string) =>
    `master-genesis-72-v2::${readingCacheIdentity(chart, selectedMode, resolvedQ)}::name=${birthName ?? ""}::eol=${endOfLifeDate ?? ""}`;

  const handleSynthesize = (qToUse?: string, force = false) => {
    const resolvedQ = qToUse ?? question;
    setSubmittedQuestion(resolvedQ);
    const key = buildCacheKey(resolvedQ);
    const cached = !force ? (MASTER_SYNTHESIS_CACHE.get(key) as MasterSynthesisResult | undefined) : undefined;
    if (cached) {
      setResult(cached);
      setRequestError(null);
      setIsLoading(false);
      return;
    }

    const version = ++requestVersion.current;
    if (force) setResult(null);
    setRequestError(null);
    setIsLoading(true);

    let inflight = !force
      ? (MASTER_SYNTHESIS_INFLIGHT.get(key) as Promise<MasterSynthesisResult> | undefined)
      : undefined;
    if (!inflight) {
      inflight = synthesizeMutation
        .mutateAsync({
          ...chart.input,
          chart,
          worldview: chart.worldview,
          mode: selectedMode,
          question: resolvedQ,
          ...(birthName ? { birthName } : {}),
          ...(endOfLifeDate ? { endOfLifeDate } : {}),
        })
        .then(data => {
          MASTER_SYNTHESIS_CACHE.set(key, data);
          return data;
        })
        .finally(() => {
          if (MASTER_SYNTHESIS_INFLIGHT.get(key) === inflight) {
            MASTER_SYNTHESIS_INFLIGHT.delete(key);
          }
        });
      MASTER_SYNTHESIS_INFLIGHT.set(key, inflight);
    }

    inflight.then(
      data => {
        if (version === requestVersion.current) {
          setResult(data);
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

  const chartIdentityKey = `${readingCacheIdentity(chart, selectedMode, initialQuestion ?? "")}::name=${birthName ?? ""}::eol=${endOfLifeDate ?? ""}`;

  React.useEffect(() => {
    const nextQ = initialQuestion || question;
    if (initialQuestion) setQuestion(initialQuestion);
    setSubmittedQuestion(nextQ);
    handleSynthesize(nextQ, false);
    return () => { requestVersion.current += 1; };
  }, [chartIdentityKey]);

  return (
    <div className="space-y-6">
      {/* Question / Inquiry Input */}
      <div className="p-4 rounded-2xl border border-cyan-500/30 bg-slate-950/80 shadow-lg backdrop-blur-md">
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSynthesize(undefined, true);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <textarea
              rows={3}
              aria-label="Ask a question for your reading"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask a question about your life, timing, or direction…"
              className="w-full pl-9 pr-4 py-2.5 text-xs bg-slate-900 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 font-bold text-xs hover:brightness-110 transition-all flex items-center justify-center gap-2 shadow-md shadow-cyan-500/20 disabled:opacity-50 whitespace-nowrap"
          >
            {isLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Generate reading
          </button>
        </form>
      </div>

      {readingLens === "behavioral" && Boolean(requestError) && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/30 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <p>{formatReadingError(requestError)}</p>
          <button
            type="button"
            onClick={() => handleSynthesize(submittedQuestion, true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {readingLens === "behavioral" && isLoading && !result && (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-cyan-500/20 bg-slate-950/80 backdrop-blur-md">
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mb-4" />
          <h3 className="text-lg font-semibold text-cyan-100">Generating reading…</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md">
            Bringing together your calculated chart evidence into one clear personal reading.
          </p>
        </div>
      )}

      {/* View Mode Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab("story")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
            activeTab === "story"
              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
              : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Story Mode Reading
        </button>
        <button
          onClick={() => setActiveTab("chat")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
            activeTab === "chat"
              ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-cyan-300 border border-cyan-500/50 shadow-sm font-bold"
              : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Astrologer Chat (Interactive AI)
        </button>
        <button
          onClick={() => setActiveTab("matrix")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
            activeTab === "matrix"
              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
              : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent"
          }`}
        >
          <Table className="w-3.5 h-3.5" />
          Planet Persona Matrix (Excel Spreadsheet)
        </button>
        <button
          onClick={() => setActiveTab("evidence")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
            activeTab === "evidence"
              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
              : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          18 Traditions Evidence & Tensions
        </button>
      </div>

      {/* Reading Lens Switcher: Karmic Evolution (Soul Journey 70/30) vs Standard Behavioral */}
      {(activeTab === "story" || activeTab === "evidence") && (
        <div
          role="group"
          aria-label="Reading interpretation lens"
          className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/75 p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-0.5 px-1">
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-slate-400">
              Reading Lens
            </div>
            <p className="text-xs text-slate-300">
              {readingLens === "karmic_evolution"
                ? "Soul Journey active: 70% Vedic karmic path (Dasha cycles, Rahu/Ketu nodes, Dharma & Karma houses) + 30% Western archetypes."
                : "Standard Behavioral synthesis active across all calculated chart methods."}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-white/10 bg-slate-900/90 p-1 shrink-0">
            <button
              type="button"
              aria-pressed={readingLens === "karmic_evolution"}
              onClick={() => setReadingLens("karmic_evolution")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                readingLens === "karmic_evolution"
                  ? "bg-gradient-to-r from-amber-500/25 to-orange-500/20 text-amber-200 border border-amber-400/45 shadow-sm"
                  : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              Karmic Evolution (70/30)
            </button>
            <button
              type="button"
              aria-pressed={readingLens === "behavioral"}
              onClick={() => setReadingLens("behavioral")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                readingLens === "behavioral"
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/45 shadow-sm"
                  : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Standard Behavioral
            </button>
          </div>
        </div>
      )}

      {activeTab === "chat" && (
        <InteractiveNatalCompanion chart={chart} mode={selectedMode} />
      )}

      {activeTab === "matrix" && (
        <PlanetPersonaMatrixSpreadsheet chart={chart} />
      )}

      {(activeTab === "story" || activeTab === "evidence") && readingLens === "karmic_evolution" && (
        <SoulJourneyPanel
          chart={chart}
          mode={selectedMode}
          birthName={birthName}
          endOfLifeDate={endOfLifeDate}
          question={
            submittedQuestion &&
            !/^\s*WHO ARE YOU\b/i.test(submittedQuestion) &&
            submittedQuestion !== initialQuestion
              ? submittedQuestion
              : undefined
          }
          presentation={activeTab === "evidence" ? "evidence" : presentation}
        />
      )}

      {result && readingLens === "behavioral" && activeTab !== "matrix" && activeTab !== "chat" && (
        <div className="space-y-6">
          {activeTab === "story" && (
            <>
              {/* Executive Dominant Conclusion */}
              <div className="rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/70 p-6 shadow-2xl backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
                  <Star className="w-36 h-36 text-cyan-400" />
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {result.narrativeAudit?.genesisLayerTrace && !result.narrativeAudit.passed ? "Story Mode · Coverage incomplete" : "Story Mode Synthesis"}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    {result.narrativeAudit?.genesisLayerTrace ? `${result.narrativeAudit.genesisLayerTrace.traced}/${result.narrativeAudit.genesisLayerTrace.expected} Layers Traced in Story` : `Calculation evidence: ${evidencePercent}% traced`}
                  </span>
                </div>

                <p className="text-sm md:text-base leading-relaxed text-slate-100 font-medium">
                  {renderInlineMarkdown(readingProse(result.dominantConclusion))}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                  <span className="font-mono text-[11px] text-slate-400">
                    Snapshot: {result.snapshotId} • Mode: {result.mode.toUpperCase()}
                  </span>
                  <button
                    onClick={() => setActiveTab("matrix")}
                    className="text-cyan-400 hover:text-cyan-300 font-mono text-xs underline flex items-center gap-1"
                  >
                    View in Planet Persona Excel Spreadsheet →
                  </button>
                </div>
              </div>

              {/* Story Chapters */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    Full Story Chapters
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {result.narrative.sections.length} Chapters Synthesized
                  </span>
                </div>

                <div className="space-y-4">
                  {result.narrative.sections.map(section => (
                    <div
                      key={section.id}
                      className="p-5 rounded-2xl border border-slate-800 bg-slate-950/70 shadow-lg space-y-3 transition-all hover:border-cyan-500/30"
                    >
                      <h4 className="text-sm font-bold text-cyan-100 flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                        {section.title}
                      </h4>
                      <FormattedReadingBlocks text={section.text} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === "evidence" && (
            <>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  18-Tradition Method Contributions Ledger
                </h3>
                <div className="space-y-3">
                  {result.narrative.methodContributions.map(contribution => (
                    <div key={contribution.methodId} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                      <h4 className="text-xs font-semibold text-cyan-100">
                        {result.methodOutcomes.find(m => m.methodId === contribution.methodId)?.methodName ?? contribution.methodId}
                      </h4>
                      <p className="text-xs text-slate-300 mt-0.5">{contribution.contribution}</p>
                      <p className="mt-1 text-[10px] text-slate-500 font-mono">
                        Findings: {contribution.findingIds.join(", ") || "Active calculation"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Human Domain Themes Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    Lived Human Domains & Multi-Tradition Corroboration
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {result.themes.length} Synthesized Spheres
                  </span>
                </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.themes.map(theme => {
                const isExpanded = expandedThemeId === theme.id;
                return (
                  <div
                    key={theme.id}
                    className="p-5 rounded-2xl border border-slate-800 bg-slate-950/70 shadow-lg space-y-3 transition-all hover:border-cyan-500/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
                          {theme.domain.replace("_", " ")}
                        </span>
                        <h4 className="text-sm font-bold text-white mt-1.5">{theme.humanTheme}</h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold capitalize ${
                          theme.convergenceAssessment.corroborationLevel === "unanimous"
                            ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                            : theme.convergenceAssessment.corroborationLevel === "strong-corroboration"
                            ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
                            : "bg-slate-900 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {theme.convergenceAssessment.corroborationLevel.replace("-", " ")}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {theme.primaryConclusion}
                    </p>

                    {/* Convergence badges */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {theme.convergenceAssessment.independentTraditions.map(tr => (
                        <span
                          key={tr}
                          className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-700 text-slate-300"
                        >
                          {tr}
                        </span>
                      ))}
                    </div>

                    {/* Expandable deeper mechanics */}
                    <button
                      onClick={() => setExpandedThemeId(isExpanded ? null : theme.id)}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono pt-1"
                    >
                      {isExpanded ? (
                        <>
                          Less detail <ChevronUp className="w-3 h-3" />
                        </>
                      ) : (
                        <>
                          Why, How & Concrete Manifestations <ChevronDown className="w-3 h-3" />
                        </>
                      )}
                    </button>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-800/80 space-y-3 text-xs">
                        <div>
                          <strong className="text-slate-400 uppercase tracking-wider text-[10px] block">
                            Mechanism & Causal Drivers
                          </strong>
                          <p className="text-slate-300 mt-0.5 font-mono text-[11px]">{theme.whyHow}</p>
                        </div>

                        <div>
                          <strong className="text-slate-400 uppercase tracking-wider text-[10px] block">
                            Consequence
                          </strong>
                          <p className="mt-1 whitespace-pre-line text-slate-300">{theme.consequences}</p>
                        </div>

                        <div>
                          <strong className="text-slate-400 uppercase tracking-wider text-[10px] block">
                            Deeper Meaning & Character Consequence
                          </strong>
                          <p className="text-slate-300 mt-0.5">{theme.deeperMeaning}</p>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400 font-mono">
                          <span>Evidence IDs:</span>
                          <span className="text-cyan-400">{theme.evidenceIds.join(", ")}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Paradox & Tension Reconciliation */}
          {result.contradictionsAndTensions.length > 0 && (
            <div className="rounded-2xl border border-amber-900/40 bg-slate-950/70 p-5 shadow-xl backdrop-blur-md space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Paradox & Tension Reconciliation
              </h3>
              <p className="text-xs text-slate-400">
                The Master Synthesizer does not flatten contradictory chart influences into false consensus; it shows how opposing forces build character through dynamic balance.
              </p>
              <div className="space-y-3">
                {result.contradictionsAndTensions.map((t, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5 text-xs">
                    <span className="font-semibold text-white block">{t.polarities}</span>
                    <p className="text-slate-300 leading-relaxed">{t.reconciliation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

              {/* Expandable "How was this calculated?" Evidence Drawer */}
              <div className="rounded-2xl border border-cyan-500/30 bg-slate-950 p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-sm font-bold text-white">How Was This Reading Calculated?</h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-lg font-bold text-white font-mono">
                      {result.methodLedgerSummary.totalEvaluated}
                    </span>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Total Evaluated</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-lg font-bold text-emerald-400 font-mono">
                      {result.methodLedgerSummary.computedWithResult}
                    </span>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Computed Active</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-lg font-bold text-amber-400 font-mono">
                      {result.methodLedgerSummary.referenceOnly}
                    </span>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Reference-Only</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-lg font-bold text-cyan-400 font-mono">{evidencePercent}%</span>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Calculation Evidence Traced</p>
                  </div>
                </div>

                {result.narrativeAudit?.genesisLayerTrace && (
                  <details className="rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                    <summary className="cursor-pointer">Genesis story trace: {result.narrativeAudit.genesisLayerTrace.traced}/{result.narrativeAudit.genesisLayerTrace.expected} applicable layers</summary>
                    <p className="mt-2">AI-attributed passages matched to supplied evidence IDs; not an independent check of interpretive accuracy.</p>
                    {result.narrativeAudit.genesisLayerTrace.missing.length > 0 && <p className="mt-2 text-amber-300">Missing narrative traces: {result.narrativeAudit.genesisLayerTrace.missing.join(", ")}</p>}
                    {result.narrativeAudit.genesisLayerTrace.rows.map(r => <div key={r.layerId} className="mt-2"><strong>{r.layerId}</strong><p>{r.contribution}</p><p className="italic">{r.quote}</p></div>)}
                  </details>
                )}
                {result.narrativeAudit?.generation && (
                  <details className="rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                    <summary className="cursor-pointer">
                      Generation details · selected attempt {result.narrativeAudit.generation.selectedAttempt}
                    </summary>
                    <ul className="mt-2 space-y-1">
                      {result.narrativeAudit.generation.completedAttempts?.map(({ attempt, provenance }) => (
                        <li key={attempt}>
                          Attempt {attempt}: {provenance.provider ?? "unknown"} · {provenance.model} ·{" "}
                          {provenance.finishReason ?? "unknown stop reason"}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {result.configurationIntelligence?.verifiedFixedStars &&
                  result.configurationIntelligence.verifiedFixedStars.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-amber-300" />
                          Active Fixed-Star Planetary Configurations ({result.configurationIntelligence.verifiedFixedStars.length}
                          {result.configurationIntelligence.fixedStarSynthesisPlan?.witnessSummary
                            ? ` contacts → ${result.configurationIntelligence.fixedStarSynthesisPlan.witnessSummary.domainLevelIndependentAxes} independent domain axes`
                            : ""}
                          )
                        </h4>
                        {result.configurationIntelligence.passiveFixedStars && (
                          <span className="text-[10px] font-mono text-slate-400">
                            {result.configurationIntelligence.passiveFixedStars.length} passive placements excluded from synthesis
                          </span>
                        )}
                      </div>
                      {result.narrativeAudit?.fixedStarCoverageAudit && (
                        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 text-[11px] space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-cyan-200">
                              Finished Narrative Coverage: {result.narrativeAudit.fixedStarCoverageAudit.interpretedContactCount}/{result.narrativeAudit.fixedStarCoverageAudit.totalActiveContacts} contacts ({result.narrativeAudit.fixedStarCoverageAudit.coveragePercent}%) across {result.narrativeAudit.fixedStarCoverageAudit.interpretedGroupCount}/{result.narrativeAudit.fixedStarCoverageAudit.domainGroupCount} life domains
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {result.narrativeAudit.fixedStarCoverageAudit.independentWitnessAxes} independent witness axes
                            </span>
                          </div>
                          {result.configurationIntelligence.fixedStarSynthesisPlan?.witnessSummary?.inflationGuardrailNote && (
                            <p className="text-[10px] text-slate-400 leading-relaxed">
                              {result.configurationIntelligence.fixedStarSynthesisPlan.witnessSummary.inflationGuardrailNote}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="grid gap-2 sm:grid-cols-2">
                        {result.configurationIntelligence.verifiedFixedStars.map(fs => (
                          <div
                            key={fs.evidenceId}
                            className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                              fs.emphasisTier === "primary"
                                ? "border-amber-400/40 bg-amber-950/20"
                                : fs.emphasisTier === "supporting"
                                  ? "border-cyan-400/30 bg-cyan-950/15"
                                  : "border-slate-800 bg-slate-900/60"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-white">
                                {fs.body} {fs.contactType} {fs.starName}
                              </span>
                              <span className="font-mono text-[10px] text-amber-300">
                                {fs.orbDeg.toFixed(2)}° orb
                                {fs.isRoyalStar ? " · ROYAL STAR" : ""}
                                {" · "}
                                {fs.emphasisTier === "primary"
                                  ? "PRIMARY"
                                  : fs.emphasisTier === "supporting"
                                    ? "SUPPORTING"
                                    : "ACTIVE"}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              {fs.body} in {fs.bodySign} H{fs.bodyHouse} ({fs.bodyDignity}
                              {fs.bodyRulesHouses.length ? `; rules H${fs.bodyRulesHouses.join(", H")}` : ""}) · {fs.ptolemaicNature}
                              {fs.couplingType && fs.couplingType !== "independent" ? ` · Coupled axis: ${fs.geometricClusterLabel}` : " · Independent witness"}
                            </p>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              <strong className="text-amber-200/90">Gift:</strong> {fs.gift}
                              {fs.nemesis ? (
                                <>
                                  {" · "}
                                  <strong className="text-rose-200/90">Test:</strong> {fs.nemesis}
                                </>
                              ) : null}
                            </p>
                            {fs.corroboratingConfigurations.length > 0 && (
                              <p className="text-[10px] text-emerald-300/90 leading-snug">
                                <strong>Corroborated:</strong> {fs.corroboratingConfigurations.join(" · ")}
                              </p>
                            )}
                            {fs.contradictingOrLimitingFactors.length > 0 && (
                              <p className="text-[10px] text-rose-300/85 leading-snug">
                                <strong>Limits:</strong> {fs.contradictingOrLimitingFactors.join(" · ")}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <CompensationTrailView
                  report={result.compensationIntelligence}
                  birthDate={chart.input?.date}
                  birthName={birthName}
                  compact
                />

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Claim-to-Evidence Trace Map
                  </h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {Object.entries(result.evidenceTraceMap).map(([claim, ids]) => (
                      <div
                        key={claim}
                        className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80 flex flex-wrap justify-between items-center text-xs gap-2"
                      >
                        <span className="font-semibold text-slate-200 capitalize font-mono text-[11px]">
                          {claim.replace("theme-", "")}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {ids.map(id => (
                            <span
                              key={id}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800"
                            >
                              {id}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
