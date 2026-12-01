import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { MasterSynthesizerPanel } from "./MasterSynthesizerPanel";
import { SoulJourneyPanel } from "./SoulJourneyPanel";
import type { ChartResult } from "../../../server/astronomy";
import type { ReadingScope } from "../../../server/astrologyCore";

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
      subtitle: "Start with the main message from your calculated chart, then switch tabs to go deeper.",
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
    <section className="mx-auto max-w-4xl space-y-6 pb-8 text-slate-100">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-amber-200">
          The Absolute · Reading
        </p>
        <h1 className="font-serif text-3xl text-white">{currentHeading.title}</h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-300">
          {currentHeading.subtitle}
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Reading sections"
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-none"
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
              className={`min-h-10 shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                selected
                  ? "border-amber-200/55 bg-amber-200/15 text-amber-100"
                  : "border-white/15 bg-slate-950/50 text-slate-300 hover:border-white/30 hover:text-white"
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
          <SoulJourneyPanel
            chart={chart}
            mode="natal"
            birthName={birthName}
            endOfLifeDate={endOfLifeDate}
            presentation="full"
          />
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
