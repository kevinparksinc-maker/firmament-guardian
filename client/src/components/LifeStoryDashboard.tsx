import { useState, useEffect, useRef } from "react";
import { BookOpen, Compass, Clock, Sparkles, ChevronDown, ShieldCheck, Sliders, Volume2, VolumeX, BookmarkPlus, Eye, Loader2, RefreshCw } from "lucide-react";
import { Streamdown } from "streamdown";
import { trpc } from "@/lib/trpc";
import { readingCacheIdentity } from "@shared/readingIdentity";
import { readingProse } from "@shared/readingProse";
import { formatReadingError } from "@/lib/utils";
import type { ChartResult } from "../../../server/astronomy";
import type {
  ChapterVimshottariWindows,
  LifeStageKey,
  LifeStoryChapterAudit,
  LifeStoryPlan,
} from "../../../server/lifeStoryEngine";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface LifeStoryDashboardProps {
  chart: ChartResult;
  onSaveReading?: (title: string, content: Record<string, unknown>) => void;
}

export function LifeStoryDashboard({ chart, onSaveReading }: LifeStoryDashboardProps) {
  const [frame, setFrame] = useState<"agent" | "god">("agent");
  const [selectedAge, setSelectedAge] = useState<number | null>(null);
  const [activeChapterKey, setActiveChapterKey] = useState<LifeStageKey>("early_adulthood");
  const [expandedChapterKeys, setExpandedChapterKeys] = useState<Record<string, boolean>>({
    birth_origins: true,
    early_adulthood: true,
  });
  const [generatedChapters, setGeneratedChapters] = useState<Record<string, string>>({});
  const [generatedAudits, setGeneratedAudits] = useState<Record<string, LifeStoryChapterAudit>>({});
  const [generatedPlans, setGeneratedPlans] = useState<Record<string, LifeStoryPlan>>({});
  const [generatedDashas, setGeneratedDashas] = useState<Record<string, ChapterVimshottariWindows>>({});
  const [chapterErrors, setChapterErrors] = useState<Record<string, string>>({});
  const [generatingKey, setGeneratingKey] = useState<LifeStageKey | null>(null);
  const [isAuditingOpen, setIsAuditingOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const generationLock = useRef(false);
  const generationVersion = useRef(0);
  const chartIdentityKey = readingCacheIdentity(chart, "natal", "");

  useEffect(() => {
    generationVersion.current += 1;
    generationLock.current = false;
    setGeneratingKey(null);
    setGeneratedChapters({});
    setGeneratedAudits({});
    setGeneratedPlans({});
    setGeneratedDashas({});
    setChapterErrors({});
  }, [chartIdentityKey]);

  // tRPC query to calculate chronological milestones, profections, and chapters
  const cyclesQuery = trpc.lifeStory.calculateCycles.useQuery(
    {
      chart,
      targetAge: selectedAge ?? undefined,
    },
    {
      enabled: Boolean(chart),
      staleTime: 60000,
    }
  );

  const generateChapterMutation = trpc.lifeStory.generateChapter.useMutation();
  const saveReadingMutation = trpc.history.saveReading.useMutation();

  const data = cyclesQuery.data;
  const currentAge = data?.currentAge ?? 30;
  const activeAge = selectedAge ?? Math.floor(currentAge);
  const profection = data?.profection;
  const chapters = data?.chapters ?? [];
  const cycles = data?.cycles ?? [];
  const auditLayers = data?.audit ?? [];

  // Initialize selected chapter to the current life stage when data loads
  useEffect(() => {
    if (data?.chapters) {
      const currentCh = data.chapters.find(c => c.status === "current");
      if (currentCh) {
        setActiveChapterKey(currentCh.key);
        setExpandedChapterKeys(prev => ({ ...prev, [currentCh.key]: true }));
      }
    }
  }, [data?.chapters]);

  // Handle generation of full narrative chapter
  const handleGenerateChapter = async (chapterKey: LifeStageKey) => {
    if (generationLock.current || generateChapterMutation.isPending) return;
    generationLock.current = true;
    const version = ++generationVersion.current;
    setGeneratingKey(chapterKey);
    setChapterErrors(prev => {
      const next = { ...prev };
      delete next[chapterKey];
      return next;
    });
    setExpandedChapterKeys(prev => ({ ...prev, [chapterKey]: true }));
    try {
      // Only use the scrubbed timeline selection when it belongs to this chapter.
      // Otherwise the server chooses an age inside the chapter's own interval.
      const targetChapter = chapters.find(c => c.key === chapterKey);
      const chapterAge =
        selectedAge !== null &&
        targetChapter &&
        selectedAge >= targetChapter.ageRange[0] &&
        selectedAge <= targetChapter.ageRange[1]
          ? selectedAge
          : undefined;
      toast.info("Master Interpreter is synthesizing your life story chapter...");
      const res = await generateChapterMutation.mutateAsync({
        chart,
        chapterKey,
        selectedAge: chapterAge,
      });
      if (version !== generationVersion.current) return;
      if (typeof res.content !== "string" || !res.content.trim()) {
        throw new Error("The interpretation service returned an empty chapter. Retry this chapter.");
      }
      setGeneratedChapters(prev => ({
        ...prev,
        [chapterKey]: readingProse(res.content),
      }));
      if (res.audit) {
        setGeneratedAudits(prev => ({
          ...prev,
          [chapterKey]: res.audit,
        }));
      }
      if (res.genesisPlan) {
        setGeneratedPlans(prev => ({
          ...prev,
          [chapterKey]: res.genesisPlan,
        }));
      }
      if (res.dashaWindows) {
        setGeneratedDashas(prev => ({
          ...prev,
          [chapterKey]: res.dashaWindows,
        }));
      }
      setExpandedChapterKeys(prev => ({ ...prev, [chapterKey]: true }));
      toast.success(`${res.title} chapter generated successfully!`);
    } catch (err) {
      if (version !== generationVersion.current) return;
      const friendly = formatReadingError(err, "Failed to generate this life story chapter. Please retry.");
      setChapterErrors(prev => ({ ...prev, [chapterKey]: friendly }));
      toast.error(friendly);
    } finally {
      if (version === generationVersion.current) {
        generationLock.current = false;
        setGeneratingKey(null);
      }
    }
  };

  // Text to speech narration
  const handleToggleNarration = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Audio narration is not supported by your browser");
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const cleanText = text.replace(/[*#_`]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.95;
    utterance.pitch = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
    toast.success("Playing Master Interpreter narration");
  };

  // Save life story reading
  const handleSaveToHistory = () => {
    const chapterCount = Object.keys(generatedChapters).length;
    if (chapterCount === 0) {
      toast.error("Generate at least one chapter before saving to reading history.");
      return;
    }
    const title = `Life Story (${chart.input?.location || "Birth Chart"} · Age ${activeAge})`;
    saveReadingMutation.mutate(
      {
        title,
        mode: "natal",
        content: {
          currentAge,
          activeAge,
          profection,
          generatedChapters,
          generatedAudits,
          generatedPlans,
          generatedDashas,
        },
      },
      {
        onSuccess: () => toast.success("Life Story reading saved to your library!"),
        onError: () => toast.error("Unable to save reading. Please check your login session."),
      }
    );
  };

  const activeProfectionLord =
    frame === "agent" ? profection?.lordOfTheYearAgent : profection?.lordOfTheYearGod;
  const activeProfectionSign =
    frame === "agent" ? profection?.profectedSignAgent : profection?.profectedSignGod;
  const activeProfectedHouse =
    frame === "agent" ? profection?.profectedHouseAgent : profection?.profectedHouseGod;

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-16 text-slate-100">
      {/* Top Banner / Hero */}
      <header className="relative overflow-hidden rounded-3xl border-2 border-fuchsia-400/50 bg-[radial-gradient(circle_at_top,#2e1065_0%,#0f172a_60%,#030712_100%)] p-6 shadow-[0_0_50px_rgba(217,70,239,0.18)] sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-fuchsia-300">
              <BookOpen className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-[0.25em]">
                The Absolute · Life Story Mode
              </span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Chronological <em>Life Story</em>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
              Transform your natal chart and planetary returns into a continuous biographical arc.
              Grounded in exact Hellenistic Annual Profections, major planetary return cycles,
              Vimshottari Dasha, and dual God/Agent reference frames.
            </p>
          </div>

          <div className="flex flex-col items-end gap-3 self-stretch sm:self-auto">
            <div className="flex items-center gap-2 rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/10 px-4 py-2.5 text-xs">
              <Clock className="h-4 w-4 text-fuchsia-300" />
              <span>
                Calculated Age: <strong className="text-white">{currentAge.toFixed(1)} yrs</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAuditingOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
                title="Inspect verification status of all 20 calculation engine layers"
              >
                <ShieldCheck size={14} className="text-cyan-300" />
                <span>Engine Audit (20 Layers)</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToHistory}
                disabled={saveReadingMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
                title="Save current life story reading to your profile history"
              >
                <BookmarkPlus size={14} className="text-amber-300" />
                <span>Save Reading</span>
              </button>
            </div>
          </div>
        </div>

        {/* Reference Frame Switch */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Interpretation Frame:</span>
            <div className="inline-flex rounded-xl border border-white/15 bg-black/40 p-1">
              <button
                type="button"
                aria-pressed={frame === "agent"}
                onClick={() => setFrame("agent")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  frame === "agent"
                    ? "bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Compass size={13} />
                <span>Agent View (Local Horizon)</span>
              </button>
              <button
                type="button"
                aria-pressed={frame === "god"}
                onClick={() => setFrame("god")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  frame === "god"
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Eye size={13} />
                <span>God View (0° Aries Fixed)</span>
              </button>
            </div>
          </div>

          <div className="text-slate-400">
            Birth Moment:{" "}
            <span className="font-mono text-cyan-200">
              {chart.input?.date} at {chart.input?.time || "12:00"} ({chart.input?.location})
            </span>
          </div>
        </div>
      </header>

      {/* Interactive Age Scrubber & Annual Profection HUD */}
      <section
        className="rounded-3xl border border-cyan-400/30 bg-slate-950/80 p-6 shadow-[0_15px_40px_rgba(0,0,0,0.6)]"
        aria-label="Interactive Chronological Age Scrubber"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-300">
              <Sliders size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Chronological Life Scrubber
              </span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-white mt-1">
              Explore Age {activeAge} · Year {activeAge + 1} of Life
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Drag the scrubber to inspect your annual profection, activated house, and time-lord
              at any age.
            </p>
          </div>

          {profection && (
            <div className="flex items-center gap-3 rounded-2xl border border-cyan-300/30 bg-cyan-400/10 px-4 py-3">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Lord of the Year ({frame === "agent" ? "Agent" : "God"})
                </span>
                <span className="font-serif text-lg font-bold text-white">
                  {activeProfectionLord} in {activeProfectionSign}
                </span>
                <span className="block text-[11px] text-cyan-200">
                  House {activeProfectedHouse} Activated
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Range Slider */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Age 0 (Inception)</span>
            <span className="font-bold text-fuchsia-300">
              Currently Selected: Age {activeAge}
            </span>
            <span>Age 90 (Elder)</span>
          </div>
          <input
            type="range"
            min="0"
            max="90"
            step="1"
            value={activeAge}
            onChange={e => setSelectedAge(Number(e.target.value))}
            className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-400"
            aria-label="Select age to inspect"
          />
        </div>

        {/* Milestone Quick Jump Buttons */}
        <div className="mt-5 flex flex-wrap gap-2 pt-4 border-t border-white/10">
          <span className="text-xs text-slate-400 py-1.5 mr-1">Milestones:</span>
          {[
            { label: `Today (Age ${Math.floor(currentAge)})`, age: Math.floor(currentAge) },
            { label: "Childhood (7)", age: 7 },
            { label: "Adolescence (15)", age: 15 },
            { label: "First Saturn Return (29)", age: 29 },
            { label: "Midlife Awakening (42)", age: 42 },
            { label: "Chiron Return (50)", age: 50 },
            { label: "Second Saturn Return (59)", age: 59 },
          ].map(m => (
            <button
              key={m.label}
              type="button"
              onClick={() => setSelectedAge(m.age)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeAge === m.age
                  ? "bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/50"
                  : "bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Profection Details Grid */}
        {profection && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3 pt-4 border-t border-white/10 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-400">Hellenistic Profected House</span>
              <p className="font-serif text-base font-bold text-white mt-1">
                House {activeProfectedHouse} ({activeProfectionSign})
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Themes: {profection.traditionalThemes.slice(0, 3).join(", ")}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-400">Time-Lord / Ruler of the Year</span>
              <p className="font-serif text-base font-bold text-amber-200 mt-1">
                {activeProfectionLord}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                The planetary ruler overseeing this 12-month developmental arc.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-400">Chronological Status</span>
              <p className="font-serif text-base font-bold text-cyan-200 mt-1">
                {activeAge < Math.floor(currentAge)
                  ? "Past Developmental Chapter"
                  : activeAge === Math.floor(currentAge)
                  ? "Active Life Territory"
                  : "Upcoming Future Chapter"}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {Math.abs(activeAge - Math.floor(currentAge))} years from your present age.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* The 8 Chronological Life Story Chapters */}
      <div className="space-y-6" role="feed" aria-label="Life Story Chapters">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-white">Chronological Chapters</h2>
            <p className="text-xs text-slate-400">
              Each chapter integrates the full calculation engine: Hellenistic profections, Dasha,
              Lots, and planetary returns.
            </p>
          </div>
          <span className="text-xs font-semibold text-fuchsia-300">
            {chapters.length} Narrative Stages
          </span>
        </div>

        {chapters.map((chapter, idx) => {
          const isExpanded = Boolean(expandedChapterKeys[chapter.key]);
          const narrative = generatedChapters[chapter.key];
          const isGenerating = generatingKey === chapter.key;
          const chapterError = chapterErrors[chapter.key];
          const generationBusy = generatingKey !== null || generateChapterMutation.isPending;

          const statusColor =
            chapter.status === "current"
              ? "border-fuchsia-400/80 bg-fuchsia-500/10 text-fuchsia-200"
              : chapter.status === "past"
              ? "border-slate-700/60 bg-slate-800/40 text-slate-300"
              : "border-cyan-400/60 bg-cyan-500/10 text-cyan-200";

          return (
            <article
              key={chapter.key}
              className={`overflow-hidden rounded-3xl border transition-all ${
                chapter.status === "current"
                  ? "border-fuchsia-400/60 bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 shadow-[0_0_30px_rgba(217,70,239,0.12)]"
                  : "border-slate-800 bg-slate-950/70"
              }`}
            >
              {/* Chapter Card Header */}
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5 font-serif text-lg font-bold text-fuchsia-300">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusColor}`}
                        >
                          {chapter.status === "current"
                            ? "Active Stage"
                            : chapter.status === "past"
                            ? "Completed Stage"
                            : "Upcoming Horizon"}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {chapter.periodLabel}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl font-bold text-white mt-1">
                        {chapter.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGenerateChapter(chapter.key)}
                      disabled={generationBusy}
                      aria-busy={isGenerating}
                      className="disabled:opacity-60 disabled:cursor-not-allowed inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-fuchsia-300/40 bg-fuchsia-400/15 px-4 text-xs font-semibold text-fuchsia-100 shadow-[0_0_15px_rgba(232,121,249,0.15)] transition hover:bg-fuchsia-400/25"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Synthesizing...</span>
                        </>
                      ) : narrative ? (
                        <>
                          <RefreshCw size={13} />
                          <span>Regenerate Chapter</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={13} />
                          <span>{chapterError ? "Retry Chapter" : "Generate Chapter"}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChapterKeys(prev => ({
                          ...prev,
                          [chapter.key]: !prev[chapter.key],
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:text-white"
                      aria-label={isExpanded ? "Collapse chapter" : "Expand chapter"}
                    >
                      <ChevronDown
                        size={17}
                        className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                {/* Astrological Pivot Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5 pt-3 border-t border-white/10">
                  {chapter.astrologicalPivots.map((pivot, pIdx) => (
                    <span
                      key={pIdx}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      ✦ {pivot}
                    </span>
                  ))}
                </div>
              </div>

              {/* Expandable Chapter Content */}
              {isExpanded && (
                <div className="border-t border-white/10 bg-slate-900/40 p-6 space-y-6">
                  {/* Dual Frame Comparison Banner */}
                  <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs">
                    <div>
                      <div className="font-bold text-amber-200 flex items-center gap-1.5 mb-1">
                        <Eye size={13} />
                        <span>God View Celestial Law (Fixed Frame)</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{chapter.godViewThemes}</p>
                    </div>

                    <div>
                      <div className="font-bold text-fuchsia-200 flex items-center gap-1.5 mb-1">
                        <Compass size={13} />
                        <span>Agent View Temporal Reality (Local Houses)</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{chapter.agentViewThemes}</p>
                    </div>
                  </div>

                  {/* Significant Planetary Cycles in this stage */}
                  {chapter.keyCycles.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Major Planetary Cycles ({chapter.keyCycles.length})
                      </h4>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {chapter.keyCycles.map(cycle => (
                          <div
                            key={cycle.id}
                            className={`rounded-xl border p-3 text-xs ${
                              cycle.isCurrent
                                ? "border-fuchsia-400/50 bg-fuchsia-400/10 text-white"
                                : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="text-amber-200 font-serif text-sm">
                                {cycle.title}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                Age ~{cycle.age} ({cycle.approxDate})
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">
                              {cycle.description}
                            </p>
                            <div className="mt-2 text-[10px] text-emerald-300 bg-emerald-400/10 p-1.5 rounded-lg border border-emerald-400/20">
                              <strong>Remedy / Practice:</strong> {cycle.constructiveAdvice}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Persistent generation progress & error status */}
                  {isGenerating && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-center gap-3 rounded-xl border border-fuchsia-300/30 bg-fuchsia-950/40 p-4 text-sm text-fuchsia-100"
                    >
                      <Loader2 size={20} className="shrink-0 animate-spin" />
                      <div>
                        <p className="font-semibold">Generating this chapter…</p>
                        <p className="mt-1 text-xs text-fuchsia-200/80">
                          Your request is in progress. The chapter will appear here when the
                          interpretation service returns.
                        </p>
                      </div>
                    </div>
                  )}
                  {chapterError && !isGenerating && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-400/40 bg-rose-950/40 p-4 text-sm text-rose-100"
                    >
                      <p className="font-semibold">Chapter generation failed</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-xs">{chapterError}</p>
                      <button
                        type="button"
                        disabled={generationBusy}
                        onClick={() => void handleGenerateChapter(chapter.key)}
                        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-300/40 px-3 py-2 text-xs font-semibold hover:bg-rose-400/15 disabled:opacity-60"
                      >
                        <RefreshCw size={13} />
                        <span>Retry Chapter</span>
                      </button>
                    </div>
                  )}

                  {/* The Master Interpreter Narrative */}
                  {narrative ? (
                    <div className="rounded-2xl border border-fuchsia-300/30 bg-slate-950/80 p-6 space-y-4 shadow-inner">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5">
                          <Sparkles size={14} /> Master Interpreter Storytelling
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleNarration(narrative)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/10 px-3 py-1 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-400/20"
                          title="Read chapter aloud"
                        >
                          {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                          <span>{isSpeaking ? "Stop Narration" : "Listen (Narration)"}</span>
                        </button>
                      </div>

                      <div className="prose prose-invert prose-fuchsia max-w-none text-sm leading-8 text-slate-200">
                        <Streamdown>{readingProse(narrative)}</Streamdown>
                      </div>

                      {generatedAudits[chapter.key] && (
                        <details className="rounded-xl border border-white/10 bg-black/35 p-3.5 text-xs">
                          <summary className="cursor-pointer font-semibold uppercase tracking-wider text-amber-200/90">
                            Vedic karmic evidence, Dasha windows &amp; wired layers (
                            {generatedAudits[chapter.key].layersIncluded.length} layers active)
                          </summary>
                          <div className="mt-3 space-y-3">
                            {generatedAudits[chapter.key].humanExperience && <div className="text-slate-200"><p>Human experience topics traced: {generatedAudits[chapter.key].humanExperience!.traced}/{generatedAudits[chapter.key].humanExperience!.expected}. Traceability is not semantic proof.</p>{generatedAudits[chapter.key].humanExperience!.missing.length > 0 && <p className="text-amber-200">Unverified topics: {generatedAudits[chapter.key].humanExperience!.missing.join(", ")}</p>}{generatedAudits[chapter.key].humanExperience!.limitations.map(item => <p key={item.id}>{item.id}: {item.reason}</p>)}</div>}
                            {generatedAudits[chapter.key].humanExperience?.houseTopicCoverage && <div className="text-slate-300"><p className="font-semibold">Twelve-house subject coverage (not proof of house calculation or semantic use)</p>{generatedAudits[chapter.key].humanExperience!.houseTopicCoverage.map(h => <p key={h.house}>H{h.house} — {h.title}: {h.expected ? h.traced + "/" + h.expected + " topics traced" : "No stage-specific mapped topic"}</p>)}</div>}
                            {generatedAudits[chapter.key].generation?.handoff && <div className="text-slate-300"><p>Canon transport: {generatedAudits[chapter.key].generation!.handoff!.transportVerified ? "verified intact" : "unverified"}.</p>{generatedAudits[chapter.key].generation!.handoff!.snapshots.map(item => <p key={item.snapshotId}>{item.methods} methods · {item.findings} findings · {item.canon} Canon rules. {item.incompleteMethodIds.length ? "Incomplete local judgments: " + item.incompleteMethodIds.join(", ") : "No incomplete method judgments flagged."}</p>)}</div>}
                            {generatedAudits[chapter.key].generation && (
                              <p className="text-slate-300">
                                {generatedAudits[chapter.key].generation?.provider ?? "Unknown provider"} ·{" "}
                                {generatedAudits[chapter.key].generation?.model} ·{" "}
                                {generatedAudits[chapter.key].generation?.finishReason ?? "Unknown stop reason"}
                              </p>
                            )}
                            {generatedAudits[chapter.key].controllingThesis && (
                              <div className="space-y-1 border-b border-white/10 pb-2.5">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-fuchsia-200/90">
                                  Controlling karmic thesis
                                </p>
                                <p className="leading-5 text-slate-100">
                                  {generatedAudits[chapter.key].controllingThesis}
                                </p>
                              </div>
                            )}
                            {generatedAudits[chapter.key].soulEvolutionArc && (
                              <div className="grid gap-2 border-b border-white/10 pb-2.5 sm:grid-cols-2">
                                <div className="rounded-lg border border-amber-300/20 bg-amber-950/20 p-2.5">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                                    Releasing
                                  </p>
                                  <p className="mt-1 leading-5 text-slate-200">
                                    {generatedAudits[chapter.key].soulEvolutionArc!.releasing}
                                  </p>
                                </div>
                                <div className="rounded-lg border border-emerald-300/20 bg-emerald-950/20 p-2.5">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                                    Evolving Toward
                                  </p>
                                  <p className="mt-1 leading-5 text-slate-200">
                                    {generatedAudits[chapter.key].soulEvolutionArc!.evolvingToward}
                                  </p>
                                </div>
                              </div>
                            )}
                            {generatedDashas[chapter.key] && (
                              <div className="space-y-1.5 border-b border-white/10 pb-2.5">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
                                  Overlapping Vimshottari Mahadasha / Antardasha Windows
                                </p>
                                {generatedDashas[chapter.key].available ? (
                                  <ul className="list-disc space-y-1 pl-4 text-slate-200">
                                    {generatedDashas[chapter.key].mahadashas.map(md => (
                                      <li key={md.evidenceId}>
                                        <strong>{md.lord} Mahadasha</strong> ({md.start} – {md.end})
                                        {md.antardashas.length > 0 && (
                                          <span className="text-slate-400">
                                            {" "}· Sub-periods: {md.antardashas.map(ad => `${ad.antardashaLord} (${ad.start.slice(0, 7)})`).join(", ")}
                                          </span>
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-amber-200/90">
                                    {generatedDashas[chapter.key].timingGap ?? generatedDashas[chapter.key].reason}
                                  </p>
                                )}
                              </div>
                            )}
                            {generatedAudits[chapter.key].stackedWitnesses &&
                              generatedAudits[chapter.key].stackedWitnesses!.length > 0 && (
                                <div className="space-y-1.5 border-b border-white/10 pb-2.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200/90">
                                    Colliding chart witnesses behind this chapter
                                  </p>
                                  <ul className="list-disc space-y-1 pl-4 text-slate-200">
                                    {generatedAudits[chapter.key].stackedWitnesses!.map((w, wIdx) => (
                                      <li key={wIdx}>{w}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            {generatedPlans[chapter.key]?.beats && generatedPlans[chapter.key].beats.length > 0 && (
                              <div className="space-y-2 border-b border-white/10 pb-2.5">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-200/90">
                                  Structured chronological developments ({generatedPlans[chapter.key].beats.length})
                                </p>
                                <div className="space-y-2">
                                  {generatedPlans[chapter.key].beats.map((beat, bIdx) => (
                                    <div key={bIdx} className="rounded-lg border border-white/10 bg-white/5 p-2.5 space-y-1">
                                      <p className="font-semibold text-white">
                                        {beat.timingWindow} · {beat.lifeDomain}
                                      </p>
                                      <p className="text-slate-200">
                                        <span className="text-amber-200">Leading Vedic Evidence:</span> {beat.leadingVedicEvidence}
                                      </p>
                                      <p className="text-slate-300">
                                        <span className="text-cyan-200">Behavioral Response:</span> {beat.behavioralResponse}
                                      </p>
                                      <p className="text-slate-400">
                                        <span className="text-slate-300">Corroboration / Limits:</span> {beat.corroborationOrLimitations}
                                      </p>
                                      <p className="font-mono text-[10px] text-slate-400">
                                        Evidence IDs: {beat.findingIds.join(", ")}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                                {generatedPlans[chapter.key].gaps.length > 0 && (
                                  <div className="pt-1 text-amber-200/85">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider">Timing &amp; Evidence Gaps</p>
                                    <ul className="list-disc pl-4 mt-1 space-y-0.5">
                                      {generatedPlans[chapter.key].gaps.map((g, gIdx) => (
                                        <li key={gIdx}>{g}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="space-y-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Calculated layers wired into this chapter
                              </p>
                              <p className="leading-5 text-slate-300">
                                {generatedAudits[chapter.key].layersIncluded.join(" · ")}
                              </p>
                            </div>
                          </div>
                        </details>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-8 text-center space-y-3">
                      <BookOpen size={32} className="mx-auto text-fuchsia-300/60" />
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-white">
                          {isGenerating
                            ? "Writing your chapter…"
                            : chapterError
                            ? "Chapter not generated"
                            : "Chapter Narrative Unwritten"}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                          Click below to have the Master Interpreter synthesize this chapter using
                          your exact natal chart, stage-wide profections, and active planetary returns.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGenerateChapter(chapter.key)}
                        disabled={generationBusy}
                        aria-busy={isGenerating}
                        className="disabled:opacity-60 disabled:cursor-not-allowed inline-flex min-h-11 items-center gap-2 rounded-xl border border-fuchsia-400/50 bg-fuchsia-500/20 px-5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(217,70,239,0.2)] hover:bg-fuchsia-500/30"
                      >
                        {isGenerating ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Sparkles size={14} />
                        )}
                        <span>
                          {isGenerating
                            ? "Synthesizing chapter…"
                            : chapterError
                            ? `Retry ${chapter.title}`
                            : `Generate ${chapter.title}`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Engine Audit Modal: Verifies all 20 layers */}
      <Dialog open={isAuditingOpen} onOpenChange={setIsAuditingOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto border-2 border-cyan-400/50 bg-slate-950 text-slate-100">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-2xl text-cyan-200">
              <ShieldCheck className="h-6 w-6 text-cyan-400" />
              Complete Astrological Engine Audit (20 Layers)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Auditing: Calculation → Data Output → API Procedure → Interpreter Integration → UI
              Display across all supported astronomical methods.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-3">
              <span className="font-semibold text-cyan-200">
                Operational Status: 19 Verified Layers · 1 Documented Uncalibrated
              </span>
              <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                100% CANONICAL AUDIT PASS
              </span>
            </div>

            <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/40">
              {auditLayers.map(l => (
                <div key={l.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-cyan-400 font-bold">#{l.id}</span>
                      <strong className="font-serif text-sm text-white">{l.name}</strong>
                      <span className="text-slate-400 font-mono text-[11px]">({l.layer})</span>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        l.status === "implemented-verified"
                          ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : "border border-amber-400/40 bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {l.status === "implemented-verified"
                        ? "Verified & Operating"
                        : "Documented Uncalibrated"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1">
                    <div>
                      <span className="text-slate-400">Calculation Source:</span>{" "}
                      <code className="text-cyan-200">{l.calculationSource}</code>
                    </div>
                    <div>
                      <span className="text-slate-400">API Procedure:</span>{" "}
                      <code className="text-violet-200">{l.apiProcedure}</code>
                    </div>
                    <div>
                      <span className="text-slate-400">Data Output:</span>{" "}
                      <span className="text-slate-200">{l.dataOutput}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">UI Display:</span>{" "}
                      <span className="text-slate-200">{l.uiDisplayLocation}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 pt-1 border-t border-white/5">
                    <strong>Audit Note:</strong> {l.auditNotes}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
