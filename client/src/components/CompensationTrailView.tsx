import React, { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Layers, Sparkles } from "lucide-react";
import {
  calculateDoctrineOfCompensation,
  LO_SHU_LAYOUT,
  WU_XING_GENERATION_CYCLE,
  WU_XING_CONTROL_CYCLE,
  type DoctrineOfCompensationResult,
  type LoShuDigit,
  type WuXingElement,
} from "@shared/doctrineOfCompensation";
import type { CompensationIntelligenceReport } from "../../../server/astrologyKnowledge/synthesis/compensationEngine";

type GridViewMode = "birth_date" | "birth_name" | "custom_combined";

const WU_XING_ACCENT: Record<WuXingElement, string> = {
  Water: "border-cyan-400/35 bg-cyan-950/35 text-cyan-200",
  Wood: "border-emerald-400/35 bg-emerald-950/35 text-emerald-200",
  Fire: "border-orange-400/35 bg-orange-950/35 text-orange-200",
  Earth: "border-amber-400/35 bg-amber-950/35 text-amber-200",
  Metal: "border-slate-400/35 bg-slate-800/60 text-slate-200",
};

export interface CompensationTrailViewProps {
  /** Precomputed server report (includes cross-method astrology compensation in native units). */
  report?: CompensationIntelligenceReport | null;
  /** Or compute pure Lo Shu / Birth-Name / Wu Xing directly from birth date & name. */
  birthDate?: string;
  birthName?: string;
  compact?: boolean;
}

export function CompensationTrailView({
  report,
  birthDate,
  birthName,
  compact = false,
}: CompensationTrailViewProps) {
  const [gridView, setGridView] = useState<GridViewMode>("custom_combined");

  const numerology: DoctrineOfCompensationResult = useMemo(() => {
    if (report?.numerology) return report.numerology;
    return calculateDoctrineOfCompensation({ birthDate, birthName });
  }, [report, birthDate, birthName]);

  const effectiveView: GridViewMode =
    gridView === "birth_name" && numerology.classicalPythagorean.status === "not_calculated"
      ? "birth_date"
      : gridView;

  const activePlanes =
    effectiveView === "birth_date"
      ? numerology.classicalLoShu.planes
      : effectiveView === "birth_name"
        ? numerology.classicalPythagorean.planes
        : numerology.customCombined.planes;

  const activeWuXing =
    effectiveView === "birth_date"
      ? numerology.classicalLoShu.wuXingTotals
      : effectiveView === "birth_name"
        ? numerology.classicalPythagorean.wuXingTotals
        : numerology.customCombined.wuXingTotals;

  const renderCell = (digit: LoShuDigit) => {
    const bd = numerology.classicalLoShu.counts[digit];
    const bn = numerology.classicalPythagorean.counts[digit];
    const comb = numerology.customCombined.counts[digit];

    const count =
      effectiveView === "birth_date"
        ? bd.count
        : effectiveView === "birth_name"
          ? bn.count
          : comb.combinedCount;
    const proportion =
      effectiveView === "birth_date"
        ? bd.proportion
        : effectiveView === "birth_name"
          ? bn.proportion
          : comb.combinedProportion;
    const classification =
      effectiveView === "birth_date"
        ? bd.classification
        : effectiveView === "birth_name"
          ? bn.classification
          : comb.classification;

    const statusStyle =
      classification === "repeated"
        ? "border-amber-400/50 bg-amber-950/35 text-amber-100"
        : classification === "single"
          ? "border-emerald-400/35 bg-emerald-950/25 text-emerald-100"
          : "border-slate-800 bg-slate-950/70 text-slate-500";

    return (
      <div
        key={digit}
        className={`rounded-xl border p-2.5 sm:p-3 transition ${statusStyle}`}
      >
        <div className="flex items-start justify-between gap-1">
          <span className="font-serif text-xl sm:text-2xl font-bold leading-none">
            {digit}
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${WU_XING_ACCENT[bd.element]}`}
          >
            {bd.element}
          </span>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-1 font-mono text-[11px]">
          <span className={count === 0 ? "text-slate-500" : "text-white font-semibold"}>
            {count === 0 ? "Absent (0)" : `×${count} (${classification})`}
          </span>
          {count > 0 && (
            <span className="text-[10px] text-slate-400">
              {(proportion * 100).toFixed(0)}%
            </span>
          )}
        </div>
        {effectiveView === "custom_combined" && (
          <div className="mt-1 font-mono text-[9px] text-slate-400">
            Date {comb.birthDateCount} · Name{" "}
            {comb.birthNameCount != null ? comb.birthNameCount : "N/C"}
          </div>
        )}
        <div className="mt-1 text-[10px] leading-snug text-slate-400 line-clamp-2">
          {bd.functionLabel}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Grid View Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            Doctrine of Absence, Concentration &amp; Compensation
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Classical birth-date Lo Shu &amp; Pythagorean birth-name grids kept strictly distinct from the custom combined overlay.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-slate-900/80 p-1 text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setGridView("birth_date")}
            className={`rounded-lg px-2.5 py-1 transition ${
              effectiveView === "birth_date"
                ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                : "text-slate-400 hover:text-white border border-transparent"
            }`}
          >
            Birth Date ({numerology.classicalLoShu.totalCountedDigits})
          </button>
          <button
            type="button"
            disabled={numerology.classicalPythagorean.status === "not_calculated"}
            onClick={() => setGridView("birth_name")}
            className={`rounded-lg px-2.5 py-1 transition disabled:opacity-40 ${
              effectiveView === "birth_name"
                ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                : "text-slate-400 hover:text-white border border-transparent"
            }`}
          >
            Birth Name (
            {numerology.classicalPythagorean.status === "calculated"
              ? numerology.classicalPythagorean.totalCountedLetters
              : "N/C"}
            )
          </button>
          <button
            type="button"
            onClick={() => setGridView("custom_combined")}
            className={`rounded-lg px-2.5 py-1 transition ${
              effectiveView === "custom_combined"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                : "text-slate-400 hover:text-white border border-transparent"
            }`}
          >
            Custom Combined ({numerology.customCombined.rawTotals.combinedTotal})
          </button>
        </div>
      </div>

      {/* Explicit not_calculated disclosures */}
      {(numerology.classicalLoShu.status === "not_calculated" ||
        numerology.classicalPythagorean.status === "not_calculated") && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-950/20 p-3 text-xs text-amber-200/90 space-y-1">
          {numerology.classicalLoShu.status === "not_calculated" && (
            <div className="flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-300" />
              <span>
                <strong>Birth-date Lo Shu (not_calculated):</strong>{" "}
                {numerology.classicalLoShu.reason}
              </span>
            </div>
          )}
          {numerology.classicalPythagorean.status === "not_calculated" && (
            <div className="flex items-start gap-2">
              <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-300" />
              <span>
                <strong>Birth-name grid (not_calculated):</strong>{" "}
                {numerology.classicalPythagorean.reason}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3x3 Lo Shu Grid + Wu Xing 5-Element Summary */}
      <div className={`grid gap-4 ${compact ? "lg:grid-cols-12" : "lg:grid-cols-12"}`}>
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
            <span>
              {effectiveView === "birth_date"
                ? `Classical Lo Shu · ${numerology.classicalLoShu.normalizedDate ?? "N/A"} · ${numerology.classicalLoShu.zerosExcludedCount} zero(s) excluded · 0 derived numbers inserted`
                : effectiveView === "birth_name"
                  ? `Classical Pythagorean · ${numerology.classicalPythagorean.totalCountedLetters} normalized letters (A–Z → 1–9)`
                  : `Custom Combined Overlay · Date total ${numerology.customCombined.rawTotals.birthDateTotal}, Name total ${numerology.customCombined.rawTotals.birthNameTotal ?? "not_calculated"}`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {LO_SHU_LAYOUT.flat().map(digit => renderCell(digit))}
          </div>
          {effectiveView === "custom_combined" && (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {numerology.customCombined.nonComparabilityNotice}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          {/* Wu Xing Totals */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5 space-y-2.5">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              Wu Xing Symbolic Graph (5 Phases)
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center">
              {(["Water", "Wood", "Fire", "Earth", "Metal"] as WuXingElement[]).map(el => {
                const info = activeWuXing[el];
                return (
                  <div
                    key={el}
                    className={`rounded-lg border p-2 ${WU_XING_ACCENT[el]}`}
                  >
                    <div className="font-mono text-[10px] font-bold">{el}</div>
                    <div className="font-serif text-lg font-bold text-white">
                      {info.totalCount}
                    </div>
                    <div className="font-mono text-[9px] opacity-80">
                      {(info.proportion * 100).toFixed(0)}%
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="space-y-1 text-[10px] font-mono text-slate-400 pt-1 border-t border-white/5">
              <div>Generation: {WU_XING_GENERATION_CYCLE.join(" → ")} → Water</div>
              <div>Control: {WU_XING_CONTROL_CYCLE.join(" → ")} → Wood</div>
            </div>
            {numerology.wuXingGraph.compensationBridges.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {numerology.wuXingGraph.compensationBridges.slice(0, 3).map(b => (
                  <div
                    key={b.evidenceId}
                    className="rounded-lg border border-emerald-400/20 bg-emerald-950/20 px-2.5 py-1.5 text-[11px] text-emerald-100/90 leading-snug"
                  >
                    <span className="font-mono text-[10px] text-emerald-300 mr-1.5">
                      [{b.supportingElement} → {b.targetElement}]
                    </span>
                    {b.rationale}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Complete / Partial / Empty Planes */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5 space-y-2">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              Rows, Columns &amp; Diagonals (8 Planes)
            </div>
            <div className="space-y-1 text-[11px]">
              {activePlanes.map(p => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-white/5 bg-slate-900/60 px-2 py-1"
                >
                  <span className="text-slate-300 truncate">{p.label}</span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                      p.status === "complete"
                        ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/35"
                        : p.status === "empty"
                          ? "bg-slate-800 text-slate-400 border border-slate-700"
                          : "bg-amber-500/15 text-amber-200 border border-amber-400/25"
                    }`}
                  >
                    {p.status} ({p.presentDigits.length}/3)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Cross-Source Comparison (when both date & name are present, or excess alerts) */}
      {(numerology.comparison.status === "calculated" ||
        numerology.comparison.possibleOverexpression.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2 text-xs">
          {numerology.comparison.status === "calculated" && (
            <div className="rounded-xl border border-cyan-400/20 bg-slate-950/75 p-3.5 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                Birth-Date vs. Birth-Name Comparison
              </div>
              <div className="text-[11px] text-slate-300">
                <strong className="text-slate-100">Absent in both:</strong>{" "}
                {numerology.comparison.absentInBoth.length
                  ? numerology.comparison.absentInBoth.join(", ")
                  : "None"}
              </div>
              {numerology.comparison.sourceSpecificCompensation.length > 0 && (
                <div className="space-y-1">
                  <div className="font-mono text-[10px] text-emerald-300">
                    Source-Specific Compensation:
                  </div>
                  {numerology.comparison.sourceSpecificCompensation.slice(0, 4).map(c => (
                    <div key={`${c.digit}-${c.presentIn}`} className="text-[11px] text-slate-300">
                      • {c.summary}
                    </div>
                  ))}
                </div>
              )}
              {numerology.comparison.sharedConcentration.length > 0 && (
                <div className="space-y-1">
                  <div className="font-mono text-[10px] text-amber-300">
                    Shared Concentrations:
                  </div>
                  {numerology.comparison.sharedConcentration.slice(0, 4).map(c => (
                    <div key={c.digit} className="text-[11px] text-slate-300">
                      • {c.summary}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {numerology.comparison.possibleOverexpression.length > 0 && (
            <div className="rounded-xl border border-orange-400/25 bg-orange-950/15 p-3.5 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-300">
                Concentration &amp; Possible Overexpression Watch
              </div>
              {numerology.comparison.possibleOverexpression.map(o => (
                <div key={o.digit} className="text-[11px] text-slate-200 space-y-0.5">
                  <div className="font-semibold text-orange-100">
                    Digit {o.digit} ({o.element}) — {o.functionLabel}
                  </div>
                  <div className="text-slate-400">{o.triggerReason}</div>
                  <div className="text-orange-200/90">Excess watch: {o.excessWatch}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Cross-Method Astrological Compensation (Native Units Preserved) */}
      {report && report.astrologyMethods.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Cross-Method Astrological Compensation (Native Units Retained — Zero False Equivalence)
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {report.astrologyMethods.map(m => (
              <div
                key={m.methodKey}
                className="rounded-xl border border-white/10 bg-slate-950/80 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{m.label}</span>
                  {m.status === "calculated" ? (
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-950/40 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      calculated
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded border border-slate-600 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      not_calculated
                    </span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  Units: {m.nativeUnits}
                </div>
                {m.status === "calculated" ? (
                  <>
                    {m.strongestResources.length > 0 && (
                      <div className="text-[11px] text-emerald-200/90">
                        <strong>Strongest:</strong> {m.strongestResources.join(" · ")}
                      </div>
                    )}
                    {m.leanOrAbsentFunctions.length > 0 && (
                      <div className="text-[11px] text-amber-200/90">
                        <strong>Lean / Absent:</strong> {m.leanOrAbsentFunctions.join(" · ")}
                      </div>
                    )}
                    {m.compensationBridges.length > 0 && (
                      <div className="text-[11px] text-slate-300">
                        <strong>Compensation Bridge:</strong> {m.compensationBridges[0]}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-[11px] text-slate-400">{m.reason}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Methodological Disclaimer */}
      <p className="text-[11px] leading-relaxed text-slate-500 border-t border-white/5 pt-2.5">
        {numerology.methodologicalDisclaimer}
      </p>
    </div>
  );
}
