import React, { useMemo } from "react";
import type { ChartResult } from "../../../server/astronomy";
import { calculateEnergyRead, calculateIndependentEnergyRead } from "@/lib/energyScoring";

interface AlignEnergyBarometerProps {
  chart: ChartResult;
  personalScore: NonNullable<ReturnType<typeof calculateEnergyRead>>;
}

export function AlignEnergyBarometer({ chart, personalScore }: AlignEnergyBarometerProps) {
  const skyScore = useMemo(() => calculateIndependentEnergyRead(chart, "transit"), [chart]);
  const transitMoon = useMemo(() => chart.transits?.find(t => t.name === "Moon"), [chart]);

  const skyFlowPct = skyScore?.flowPct;
  const personalFlowPct = personalScore.flowPct;

  return (
    <section
      aria-label="Sky Atmosphere vs. Personal Resonance"
      className="rounded-3xl border border-white/10 bg-[#080B14]/90 p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col gap-1 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-amber-200/90">Two-Layer Balance</p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-white">
            Ambient Sky vs. Personal Resonance
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Sky weather compares planets to each other; personal resonance weighs their contacts to your birth chart.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-950/15 p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-cyan-200">Ambient Sky Weather</span>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {skyFlowPct === undefined ? "Unavailable" : `${skyFlowPct}% flow`}
            </span>
          </div>

          {skyFlowPct !== undefined && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                <span>Friction {skyScore?.frictionPct ?? 0}%</span>
                <span>Flow {skyFlowPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
                <div style={{ width: `${skyScore?.frictionPct ?? 0}%` }} className="bg-rose-500/75" />
                <div style={{ width: `${skyFlowPct}%` }} className="bg-cyan-400" />
              </div>
            </div>
          )}

          {transitMoon && (
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-slate-300">
              <span className="text-slate-400">Current Moon</span>
              <span className="font-mono font-medium text-cyan-100">{transitMoon.display}</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-amber-400/20 bg-amber-950/15 p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-amber-200">Personal Resonance</span>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {personalFlowPct}% flow
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>Friction {personalScore.frictionPct}%</span>
              <span>Flow {personalFlowPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
              <div style={{ width: `${personalScore.frictionPct}%` }} className="bg-rose-500" />
              <div style={{ width: `${personalFlowPct}%` }} className="bg-[#2DD4BF]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs text-slate-300">
            <span className="font-medium text-amber-100">{personalScore.signal}</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {personalScore.contactsCount} major {personalScore.contactsCount === 1 ? "contact" : "contacts"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
