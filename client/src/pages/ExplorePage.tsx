import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Search } from "lucide-react";
import { searchDirectory } from "@/config/appDirectory";

const GROUP_ORDER = ["Your Chart", "Timing", "Knowledge", "Tools"] as const;

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const results = searchDirectory(query);
  const visibleGroups = GROUP_ORDER.filter(group =>
    results.some(item => item.group === group)
  );

  return (
    <main className="absolute-directory mx-auto max-w-5xl space-y-8 pb-20 pt-2 text-slate-100">
      <header className="absolute-module absolute-art-library space-y-1.5 border-b border-fuchsia-300/15 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
          The Absolute · Directory
        </p>
        <h1 className="font-serif text-3xl font-semibold text-white sm:text-4xl">Observatory &amp; Knowledge</h1>
        <p className="max-w-xl text-sm leading-6 text-slate-300">
          Find your chart, readings, knowledge methods, timing utilities and specialized instruments in one searchable directory.
        </p>
      </header>

      <label className="block space-y-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Filter tools</span>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search profiles, timing, synastry, horary…"
            className="w-full rounded-xl border border-fuchsia-300/25 bg-[#0D0819] py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
          />
        </div>
      </label>

      <div className="space-y-8">
        {visibleGroups.map(group => (
          <section key={group} className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#FDE68A]">{group}</h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              {results
                .filter(item => item.group === group)
                .map(item => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="absolute-tile group"
                  >
                    <span aria-hidden="true" className={`absolute-tile-art absolute-art-${item.href === "/horary" || item.href === "/zodiac-readings" ? "horary" : item.href === "/life-story" ? "story" : item.group === "Timing" ? "energy" : item.group === "Knowledge" ? "library" : "chart"}`} />
                    <div className="absolute-tile-body space-y-1.5">
                      <h3 className="flex items-center justify-between gap-2 font-semibold text-white group-hover:text-[#FDE68A]">
                        <span>{item.title}</span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-rose-300" aria-hidden="true" />
                      </h3>
                      <p className="text-sm leading-6 text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>

      {!results.length && (
        <p role="status" className="rounded-xl border border-fuchsia-300/20 bg-[#140E24]/85 p-4 text-sm text-slate-400">
          No matching pages. Try another keyword such as chart, energy, synastry, or horary.
        </p>
      )}
    </main>
  );
}
