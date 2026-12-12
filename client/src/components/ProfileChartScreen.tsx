import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "wouter";
import { BookOpen, Diamond, Layers, Orbit, UserRound, Zap } from "lucide-react";
import { GuardianDiamondCharts } from "@/components/GuardianDiamondCharts";
import { ChartWheel } from "@/components/ChartWheel";
import { CompletePlacementsTable } from "@/components/CompletePlacementsTable";
import { ChartStrengthOverview } from "@/components/ChartStrengthOverview";
import type { ChartResult } from "../../../server/astronomy";
import type { ReadingScope, Worldview } from "../../../server/astrologyCore";

const NatalStarsAndLotsLayer = lazy(() =>
  import("@/components/NatalStarsAndLotsLayer").then(m => ({ default: m.NatalStarsAndLotsLayer }))
);
const SystematicDeconstruction = lazy(() =>
  import("./SystematicDeconstruction").then(m => ({ default: m.SystematicDeconstruction }))
);
const FocusedPlacementReading = lazy(() =>
  import("@/components/FocusedPlacementReading").then(m => ({ default: m.FocusedPlacementReading }))
);
const ChartMethodOutcomes = lazy(() =>
  import("./ChartMethodOutcomes").then(m => ({ default: m.ChartMethodOutcomes }))
);
const MasterSynthesizerPanel = lazy(() =>
  import("./MasterSynthesizerPanel").then(m => ({ default: m.MasterSynthesizerPanel }))
);
const TechniqueAuditDashboard = lazy(() =>
  import("./TechniqueAuditDashboard").then(m => ({ default: m.TechniqueAuditDashboard }))
);
const FixedStarIntensityVisualizer = lazy(() =>
  import("@/components/FixedStarIntensityVisualizer").then(m => ({ default: m.FixedStarIntensityVisualizer }))
);
const VedicDivisionalCharts = lazy(() =>
  import("@/components/VedicDivisionalCharts").then(m => ({ default: m.VedicDivisionalCharts }))
);
const ElementalDecanLayer = lazy(() =>
  import("@/components/ElementalDecanLayer").then(m => ({ default: m.ElementalDecanLayer }))
);

export type ProfileChartScreenProps = {
  chart: ChartResult | null;
  calculating: boolean;
  worldview: Worldview;
  readingMode: ReadingScope;
  onWorldviewChange: (value: Worldview) => void;
  onReadingModeChange: (value: ReadingScope) => void;
  error?: string;
};

export function ProfileChartScreen({
  chart,
  calculating,
  worldview,
  readingMode,
  onWorldviewChange,
  error,
}: ProfileChartScreenProps) {
  const [chartViewMode, setChartViewMode] = useState<"wheel" | "diamond">("wheel");
  const [workspaceTab, setWorkspaceTab] = useState<"overview" | "divisions" | "decans" | "deep">("overview");
  const [interpretBody, setInterpretBody] = useState<string | null>(null);
  const [pendingAnchorId, setPendingAnchorId] = useState<string | null>(null);

  useEffect(() => {
    if (workspaceTab !== "deep" || !pendingAnchorId) return;
    const targetId = pendingAnchorId;
    setPendingAnchorId(null);
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [workspaceTab, pendingAnchorId]);

  const handleInspectMethod = (anchorId: string) => {
    setWorkspaceTab("deep");
    setPendingAnchorId(anchorId);
  };

  if (!chart) {
    return (
      <section role="status" className="mx-auto max-w-4xl rounded-2xl border border-fuchsia-300/25 bg-[#140E24]/92 p-8 text-center text-slate-100">
        <h1 className="font-serif text-2xl font-semibold text-white">Your Calculated Birth Chart</h1>
        <p className="mt-2 text-sm text-slate-300">
          {calculating ? "Calculating exact Swiss Ephemeris astronomical positions…" : "Chart data currently unavailable."}
        </p>
        {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16 pt-2 text-slate-100">
      {/* Observatory Header & Quick Links */}
      <section aria-label="Chart Controls" className="space-y-4">
        <div className="absolute-module absolute-art-chart flex flex-col justify-between gap-4 border-b border-fuchsia-300/15 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
              Natal Celestial Observatory
            </p>
            <h1 className="font-serif text-3xl font-semibold text-white sm:text-4xl">
              Birth Chart &amp; Planetary Map
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              360° celestial geometry anchored to your birth moment with complete placements and strength metrics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/profile"
              className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 hover:border-rose-300/45 hover:text-white"
            >
              <UserRound size={14} aria-hidden="true" />
              <span>Edit Birth Data</span>
            </Link>
            <Link
              href="/energy"
              className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 hover:border-fuchsia-300/50 hover:text-fuchsia-200"
            >
              <Zap size={14} aria-hidden="true" />
              <span>Energy</span>
            </Link>
            <Link
              href="/reading"
              className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-300/35 bg-gradient-to-r from-fuchsia-500/15 to-rose-500/15 px-3 text-xs font-semibold text-rose-100 hover:brightness-110"
            >
              <BookOpen size={14} aria-hidden="true" />
              <span>Reading</span>
            </Link>
          </div>
        </div>

        {/* Unified View Switcher Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1">
              <button
                type="button"
                onClick={() => setChartViewMode("wheel")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartViewMode === "wheel"
                    ? "bg-gradient-to-r from-fuchsia-500/25 to-rose-500/20 text-rose-100"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Orbit size={14} aria-hidden="true" />
                <span>Chart Wheel</span>
              </button>
              <button
                type="button"
                onClick={() => setChartViewMode("diamond")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartViewMode === "diamond"
                    ? "bg-[#D9B66F]/20 text-[#FDE68A]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Diamond size={14} aria-hidden="true" />
                <span>Diamond Chart</span>
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1">
              <span className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">Frame</span>
              <button
                type="button"
                onClick={() => onWorldviewChange("agent")}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  worldview !== "god"
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Agent View
              </button>
              <button
                type="button"
                onClick={() => onWorldviewChange("god")}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  worldview === "god"
                    ? "bg-[#D9B66F]/15 text-[#FDE68A]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                God View
              </button>
            </div>
          </div>

          {/* Workspace Depth Switcher */}
          <div
            role="tablist"
            aria-label="Chart workspace layers"
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1 sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "overview"}
              onClick={() => setWorkspaceTab("overview")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                workspaceTab === "overview"
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Orbit size={14} aria-hidden="true" />
              <span>Chart &amp; Strengths</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "divisions"}
              onClick={() => setWorkspaceTab("divisions")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                workspaceTab === "divisions"
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Diamond size={14} aria-hidden="true" />
              <span>Divisional Charts</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "decans"}
              onClick={() => setWorkspaceTab("decans")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                workspaceTab === "decans"
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Layers size={14} aria-hidden="true" />
              <span>36 Decans</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "deep"}
              onClick={() => setWorkspaceTab("deep")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                workspaceTab === "deep"
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Layers size={14} aria-hidden="true" />
              <span>Stars, Lots &amp; Deep Analysis</span>
            </button>
          </div>
        </div>
      </section>

      {workspaceTab === "overview" ? (
        <div className="space-y-6">
          <section aria-label="Main Chart Visualizer">
            {chartViewMode === "wheel" ? (
              <ChartWheel chart={chart} />
            ) : (
              <GuardianDiamondCharts chart={chart} />
            )}
          </section>

          <CompletePlacementsTable chart={chart} />

          <ChartStrengthOverview chart={chart} onInspectMethod={handleInspectMethod} />
        </div>
      ) : workspaceTab === "divisions" ? (
        <Suspense
          fallback={
            <p role="status" className="rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 text-sm text-slate-300">
              Deriving Vedic divisional charts…
            </p>
          }
        >
          <VedicDivisionalCharts chart={chart} />
        </Suspense>
      ) : workspaceTab === "decans" ? (
        <Suspense
          fallback={
            <p role="status" className="rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 text-sm text-slate-300">
              Loading 36 elemental-family decans…
            </p>
          }
        >
          <ElementalDecanLayer chart={chart} />
        </Suspense>
      ) : (
        <Suspense
          fallback={
            <p role="status" className="rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 text-sm text-slate-300">
              Opening stars, lots, method outcomes, and deep chart analysis…
            </p>
          }
        >
          <div className="space-y-6">
            <NatalStarsAndLotsLayer chart={chart} />

            <SystematicDeconstruction chart={chart} mode="natal" onInterpretBody={setInterpretBody} />

            {interpretBody && (
              <section className="space-y-4 rounded-2xl border border-rose-300/35 bg-[#140E24]/95 p-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-white">{interpretBody} — Master Interpretation</h2>
                    <p className="text-xs text-slate-400">Synthesis across both reference frames</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInterpretBody(null)}
                    className="rounded-lg border border-white/15 px-3 py-1 text-xs text-slate-300 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <FocusedPlacementReading chart={chart} name={interpretBody} />
              </section>
            )}

            <ChartMethodOutcomes chart={chart} mode={readingMode} />

            <section aria-label="Your Reading" className="space-y-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-white">Your Connected Reading</h2>
                <p className="text-sm text-slate-300">The individual method outcomes above woven into one synthesis.</p>
              </div>
              <MasterSynthesizerPanel chart={chart} mode={readingMode} />
            </section>

            <TechniqueAuditDashboard chart={chart} />

            <section aria-label="Fixed Star Visualizer">
              <FixedStarIntensityVisualizer chart={chart} />
            </section>
          </div>
        </Suspense>
      )}
    </div>
  );
}
