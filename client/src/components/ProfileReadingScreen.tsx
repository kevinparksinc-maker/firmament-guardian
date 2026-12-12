import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { MasterSynthesizerPanel } from "./MasterSynthesizerPanel";
import type { ChartResult } from "../../../server/astronomy";
import type { ReadingScope } from "../../../server/astrologyCore";

const SoulJourneyPanel = lazy(() =>
  import("./SoulJourneyPanel").then(module => ({ default: module.SoulJourneyPanel }))
);
const LifeStoryDashboard = lazy(() =>
  import("./LifeStoryDashboard").then(module => ({ default: module.LifeStoryDashboard }))
);

const READING_VISITED_KEY = "fg:reading-visited";

type ReadingSectionTab =
  | "summary"
  | "explanation"
  | "evidence"
  | "story-mode"
  | "life-story"
  | "guide";

export type ProfileReadingScreenProps = {
  chart: ChartResult;
  birthName?: string;
  endOfLifeDate?: string;
  readingView: "guided" | "evidence";
  onReadingViewChange: (view: "guided" | "evidence") => void;
  readingMode: ReadingScope;
  readingQuestion: string;
  interpreterPrompt: string | null;
  onClearInterpreterPrompt: () => void;
  onLoadSampleChart: () => void;
  onOpenProfileBuilder: () => void;
  onReadingModeChange: (mode: ReadingScope) => void;
  renderGuide?: () => ReactNode;
};

const TABS: Array<{ id: ReadingSectionTab; label: string; route?: string }> = [
  { id: "summary", label: "Summary", route: "/reading" },
  { id: "explanation", label: "Explanation", route: "/reading/depth" },
  { id: "evidence", label: "Evidence", route: "/reading/evidence" },
  { id: "story-mode", label: "Story Mode" },
  { id: "life-story", label: "Life Story" },
  { id: "guide", label: "Guide & Patterns" },
];

export function ProfileReadingScreen({
  chart,
  birthName,
  endOfLifeDate,
  interpreterPrompt,
  renderGuide,
}: ProfileReadingScreenProps) {
  const [path, navigate] = useLocation();
  const routeTab: ReadingSectionTab = path.endsWith("/evidence")
    ? "evidence"
    : path.endsWith("/depth")
      ? "explanation"
      : "summary";

  const [activeTab, setActiveTab] = useState<ReadingSectionTab>(routeTab);

  useEffect(() => {
    setActiveTab(routeTab);
  }, [routeTab]);

  useEffect(() => {
    try {
      window.localStorage.setItem(READING_VISITED_KEY, "1");
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, []);

  const handleSelectTab = (tab: ReadingSectionTab) => {
    setActiveTab(tab);
    const match = TABS.find(item => item.id === tab);
    if (match?.route && path !== match.route) {
      navigate(match.route);
    }
  };

  const headingByTab: Record<ReadingSectionTab, { title: string; subtitle: string }> = {
    summary: {
      title: "Your Reading",
      subtitle: "Start with the core synthesis from your calculated chart, then switch views to explore deeper layers.",
    },
    explanation: {
      title: "Full Explanation",
      subtitle: "See how your strongest chart patterns reinforce or challenge each other in everyday life.",
    },
    evidence: {
      title: "Calculation Evidence",
      subtitle: "Inspect the methods, evidence IDs, sources, and coverage behind your reading.",
    },
    "story-mode": {
      title: "Story Mode",
      subtitle: "Your complete lifetime soul journey across karmic patterns and major life chapters.",
    },
    "life-story": {
      title: "Life Story",
      subtitle: "Walk through your chronological chapters and timing cycles across the years.",
    },
    guide: {
      title: "Guide & Patterns",
      subtitle: "Explore mansions, decans, fixed stars, and traditional pattern layers.",
    },
  };

  const currentHeading = headingByTab[activeTab];

  return (
    <section className="mx-auto max-w-5xl space-y-6 pb-12 pt-2 text-slate-100">
      <header className="absolute-module absolute-art-reading space-y-1.5 border-b border-fuchsia-300/15 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
          The Absolute · Reading
        </p>
        <h1 className="font-serif text-3xl font-semibold text-white sm:text-4xl">{currentHeading.title}</h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-300">
          {currentHeading.subtitle}
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Reading sections"
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1 scrollbar-none"
      >
        {TABS.map(tab => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleSelectTab(tab.id)}
              className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section id="master-interpreter-section">
        {(activeTab === "summary" || activeTab === "explanation" || activeTab === "evidence") && (
          <MasterSynthesizerPanel
            chart={chart}
            birthName={birthName}
            endOfLifeDate={endOfLifeDate}
            initialQuestion={interpreterPrompt || undefined}
            presentation={
              activeTab === "evidence"
                ? "evidence"
                : activeTab === "explanation"
                  ? "full"
                  : "summary"
            }
          />
        )}

        {activeTab === "story-mode" && (
          <Suspense
            fallback={
              <p role="status" className="rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-5 text-sm text-slate-300">
                Loading Story Mode…
              </p>
            }
          >
            <SoulJourneyPanel
              chart={chart}
              mode="natal"
              birthName={birthName}
              endOfLifeDate={endOfLifeDate}
              presentation="full"
            />
          </Suspense>
        )}

        {activeTab === "life-story" && (
          <Suspense
            fallback={
              <p role="status" className="rounded-xl border border-white/10 bg-slate-950/60 p-5 text-sm text-slate-300">
                Loading Life Story…
              </p>
            }
          >
            <LifeStoryDashboard chart={chart} />
          </Suspense>
        )}

        {activeTab === "guide" && (
          renderGuide ? (
            renderGuide()
          ) : (
            <p className="text-sm text-slate-300">
              Guide &amp; Patterns are available once your chart finishes calculating.
            </p>
          )
        )}
      </section>
    </section>
  );
}
