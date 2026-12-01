import { useState } from "react";
import { Link } from "wouter";
import { searchDirectory } from "@/config/appDirectory";

const GROUP_ORDER = ["Your Chart", "Timing", "Tools"] as const;

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const results = searchDirectory(query);
  const visibleGroups = GROUP_ORDER.filter(group =>
    results.some(item => item.group === group)
  );

  return (
    <main className="mx-auto max-w-4xl space-y-8 pb-24 text-slate-100">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-amber-200">
          The Absolute · Explore
        </p>
        <h1 className="font-serif text-3xl text-white">Explore more tools</h1>
        <p className="max-w-xl text-sm leading-6 text-slate-300">
          Saved charts, timing utilities, and extra tools organized in one place.
        </p>
      </header>

      <label className="block space-y-2 text-sm text-slate-300">
        <span>Filter tools</span>
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search profiles, timing, synastry…"
          className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-4 py-3 text-white placeholder:text-slate-500"
        />
      </label>

      <div className="space-y-8">
        {visibleGroups.map(group => (
          <section key={group} className="space-y-3">
            <h2 className="font-serif text-xl text-amber-100">{group}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {results
                .filter(item => item.group === group)
                .map(item => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="space-y-1.5 rounded-2xl border border-white/10 bg-slate-950/60 p-4 transition hover:border-amber-200/35"
                  >
                    <h3 className="font-semibold text-white">{item.title} →</h3>
                    <p className="text-sm leading-6 text-slate-400">
                      {item.description}
                    </p>
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>

      {!results.length && (
        <p role="status" className="text-sm text-slate-400">
          No matching pages. Try another word.
        </p>
      )}
    </main>
  );
}
