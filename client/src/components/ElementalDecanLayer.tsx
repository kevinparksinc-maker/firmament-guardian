import { ELEMENTAL_DECANS, elementalDecanAtLongitude, CHALDEAN_FACES } from "@shared/hybrid";
import type { ChartResult, ChartRow } from "../../../server/astronomy";

/** Deterministic personal decans and full doctrine, independent of AI. */
export function ElementalDecanLayer({ chart }: { chart: ChartResult }) {
  const rows = [
    ...chart.movingBodies,
    chart.northNode,
    chart.southNode,
    chart.ascendant,
    chart.descendant,
    chart.midheaven,
    chart.imumCoeli,
  ].filter((p): p is ChartRow => Boolean(p));

  return (
    <section
      className="space-y-4 rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-5 sm:p-6"
      aria-label="Elemental family decans"
    >
      <div className="space-y-1 border-b border-fuchsia-300/15 pb-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">
          36 Elemental Subdivisions
        </p>
        <h2 className="font-serif text-xl font-bold text-white sm:text-2xl">
          Your Elemental Family Decans
        </h2>
        <p className="text-sm text-slate-300">
          Each sign is divided into three 10° sectors following its own elemental family. Traditional Chaldean faces are shown separately, not substituted for this layer.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map(row => {
          const d = elementalDecanAtLongitude(row.longitude);
          return (
            <article
              key={row.name}
              className="rounded-xl border border-fuchsia-300/15 bg-[#0D0819]/80 p-3.5 space-y-1"
            >
              <h3 className="font-semibold text-white">
                {row.name} <span className="font-mono text-xs text-rose-300">· {row.display}</span>
              </h3>
              <p className="text-sm text-slate-200">
                {d.label} · House {row.house}
              </p>
              <p className="text-xs text-slate-400">
                Chaldean face: {CHALDEAN_FACES[d.index - 1].split(" ")[0]}
              </p>
            </article>
          );
        })}
      </div>

      <details className="space-y-3 rounded-xl border border-white/10 bg-[#0D0819]/60 p-3.5">
        <summary className="cursor-pointer text-sm font-semibold text-amber-200 hover:text-white">
          Complete 36-decan reference
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {ELEMENTAL_DECANS.map(d => (
            <div key={d.index} className="rounded-lg border border-fuchsia-300/15 bg-[#140E24]/80 p-2.5 text-sm">
              <strong className="text-white">{d.sign} · {d.decanNumber}</strong>
              <p className="text-xs text-slate-300">
                {(d.decanNumber - 1) * 10}°–{d.decanNumber * 10}° · {d.subSign} / {d.ruler}
              </p>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
