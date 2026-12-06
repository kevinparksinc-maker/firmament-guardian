import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Download, Menu, Stars, X } from "lucide-react";
import { PROFILE_TABS } from "@/config/profileNavigation";
import { searchDirectory } from "@/config/appDirectory";
import { AccountControl } from "./AccountControl";
import { useAuth } from "@/_core/hooks/useAuth";
import "./GuardianNavigation.css";

export function GuardianNavigation() {
  const { user } = useAuth();
  const canUseOwnerTools = import.meta.env.DEV || user?.role === "admin";
  const [path] = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    setOpen(false);
    setQuery("");
    window.scrollTo({ top: 0 });
  }, [path]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const results = searchDirectory(query);
  const groups = Array.from(new Set(results.map(item => item.group)));
  return (
    <header className="guardian-global-nav sticky top-0 z-50">
      <nav
        className="guardian-global-nav-inner"
        aria-label="The Absolute main navigation"
      >
        <Link href="/" className="guardian-global-brand min-w-0">
          <Stars size={22} aria-hidden="true" />
          <span className="min-w-0">
            <strong className="truncate">THE ABSOLUTE</strong>
            <small>Your personal observatory</small>
          </span>
        </Link>
        <div className="guardian-global-desktop-links">
          {PROFILE_TABS.map(tab => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={
                path === tab.href ||
                (tab.href !== "/" && path.startsWith(`${tab.href}/`))
                  ? "page"
                  : undefined
              }
              className={
                path === tab.href ||
                (tab.href !== "/" && path.startsWith(`${tab.href}/`))
                  ? "active"
                  : ""
              }
            >
              {tab.label}
            </Link>
          ))}
          <Link
            href="/explore"
            aria-current={path === "/explore" ? "page" : undefined}
            className={path === "/explore" ? "active" : ""}
          >
            Explore
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <AccountControl />
          <button
            type="button"
            className="inline-flex min-h-10 sm:min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 px-2.5 sm:px-3 text-xs sm:text-sm text-slate-200 hover:border-white/30"
            aria-controls="app-page-index"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </nav>
      {open && (
        <nav
          id="app-page-index"
          aria-label="Explore menu"
          className="max-h-[75dvh] space-y-5 overflow-y-auto border-t border-white/10 bg-[#080f1f] p-5 sm:p-7"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <label className="block flex-1 min-w-[220px] text-sm text-slate-300">
              Find a page
              <input
                autoFocus
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search profiles, timing, tools…"
                className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-white"
              />
            </label>
          </div>
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 border-b border-white/10 pb-4">
            <Link
              href="/explore"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-10 items-center rounded-xl border border-amber-200/35 bg-amber-200/10 px-3.5 text-xs font-semibold text-amber-100"
            >
              Explore all tools →
            </Link>
            {canUseOwnerTools && (
              <a
                href="/api/download-zip?force=1"
                download="the-absolute-astrology.zip"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-100 hover:border-amber-300 hover:bg-amber-500/20"
              >
                <Download size={14} aria-hidden="true" />
                <span>Download latest ZIP</span>
              </a>
            )}
          </div>
          <div className="mx-auto grid max-w-5xl gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map(group => (
              <section key={group} className="space-y-3">
                <h2 className="text-xs uppercase tracking-widest text-amber-200">
                  {group}
                </h2>
                {results
                  .filter(item => item.group === group)
                  .map(item => (
                    <Link
                      href={item.href}
                      key={item.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl p-2 hover:bg-white/5"
                    >
                      <span className="block text-sm font-semibold text-slate-100">
                        {item.title}
                      </span>
                      <span className="text-xs leading-5 text-slate-400">
                        {item.description}
                      </span>
                    </Link>
                  ))}
              </section>
            ))}
          </div>
          {!results.length && (
            <p role="status" className="text-sm text-slate-400">
              No pages match. Try “chart”, “energy” or “profile”.
            </p>
          )}
        </nav>
      )}
    </header>
  );
}
