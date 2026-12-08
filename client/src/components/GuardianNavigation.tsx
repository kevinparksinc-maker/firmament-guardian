import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Download, Loader2, Menu, Stars, X } from "lucide-react";
import { COOKIE_NAME } from "@shared/const";
import { toast } from "sonner";
import { PROFILE_TABS } from "@/config/profileNavigation";
import { searchDirectory } from "@/config/appDirectory";
import { AccountControl } from "./AccountControl";
import { useAuth } from "@/_core/hooks/useAuth";
import "./GuardianNavigation.css";

export function GuardianNavigation() {
  const { user } = useAuth();
  const canUseOwnerTools = user?.role === "admin";
  const [downloading, setDownloading] = useState(false);
  const downloadSource = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const headers: Record<string, string> = {};
      try {
        const prefix = COOKIE_NAME + "=";
        const pair = sessionStorage.getItem("manus-cookie")?.split(";").find(s => s.trim().startsWith(prefix));
        const token = pair?.trim().slice(prefix.length);
        if (token) headers.Authorization = "Bearer " + token;
      } catch { /* use cookie auth */ }
      const response = await fetch("/api/download-zip", { credentials: "include", cache: "no-store", headers });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "Download failed (" + response.status + ")");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "the-absolute-astrology-" + new Date().toISOString().slice(0, 10) + ".zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      toast.success("Source ZIP ready");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Source download failed");
    } finally { setDownloading(false); }
  };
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
          {canUseOwnerTools && (
            <button type="button" disabled={downloading} onClick={() => void downloadSource()}
              aria-label="Download latest source ZIP" title="Download latest source ZIP"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2 text-xs font-semibold text-amber-200 disabled:opacity-50">
              {downloading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              <span>{downloading ? "Saving…" : "Download"}</span>
            </button>
          )}
          <AccountControl />
          <button
            type="button"
            className="inline-flex min-h-9 sm:min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-slate-200 hover:border-rose-300/45 hover:text-white"
            aria-controls="app-page-index"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </nav>
      {open && (
        <nav
          id="app-page-index"
          aria-label="Explore menu"
          className="max-h-[75dvh] space-y-5 overflow-y-auto border-t border-fuchsia-300/20 bg-[#140E24]/98 p-5 shadow-2xl backdrop-blur-xl sm:p-7"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <label className="block flex-1 min-w-[220px] text-xs font-medium uppercase tracking-wider text-slate-300">
              Find a page
              <input
                autoFocus
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search profiles, timing, tools…"
                className="mt-2 w-full rounded-xl border border-fuchsia-300/25 bg-[#0D0819] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
              />
            </label>
          </div>
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 border-b border-white/10 pb-4">
            <Link
              href="/explore"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-9 items-center rounded-lg border border-rose-300/35 bg-gradient-to-r from-fuchsia-500/15 to-rose-500/15 px-3.5 text-xs font-semibold text-rose-100 hover:brightness-110"
            >
              Explore all tools →
            </Link>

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
