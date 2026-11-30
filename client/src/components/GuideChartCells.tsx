import type { ReactNode } from "react";
import type { ChartRow } from "../../../server/astronomy";

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-slate-200">
      {children}
    </span>
  );
}

export function OverlayCell({ row }: { row: ChartRow }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <Chip>{row.overlay.decan}</Chip>
      <Chip>
        {row.overlay.nakshatra} · P{row.overlay.pada}
      </Chip>
      <Chip>{row.overlay.manzil}</Chip>
    </div>
  );
}
