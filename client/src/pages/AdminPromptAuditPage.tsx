import { useMemo, useState, type FormEvent } from "react";
import { Link } from "wouter";
import {
  CheckCircle2,
  Copy,
  Check,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  FileCode2,
  Layers,
  RefreshCw,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

type AuditTab = "checks" | "core" | "surfaces";

function speakModeLabel(
  mode: "omitted-chart-only" | "active-when-user-words-supplied" | "internal-planner"
) {
  if (mode === "omitted-chart-only") return "Chart-only (Speak the Unspoken omitted)";
  if (mode === "internal-planner") return "Internal JSON planner";
  return "Active only when user words supplied";
}

function jargonPolicyLabel(
  policy: "zero-astrology-jargon" | "traditional-horary-verdict" | "internal-json-only"
) {
  if (policy === "zero-astrology-jargon") return "Zero astrology jargon in reader prose";
  if (policy === "traditional-horary-verdict") return "Traditional horary verdict preserved";
  return "Internal JSON only";
}

export default function AdminPromptAuditPage() {
  // Security: admin audit session token stays strictly in React memory — never localStorage/sessionStorage.
  const [adminToken, setAdminToken] = useState<string>("");
  const [passcode, setPasscode] = useState<string>("");
  const [confirmPasscode, setConfirmPasscode] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const [activeTab, setActiveTab] = useState<AuditTab>("checks");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    "reading-behavior-directive": true,
    "precision-placement-synthesis": true,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const statusQuery = trpc.system.promptAuditStatus.useQuery(
    adminToken ? { adminToken } : undefined,
    { retry: false, staleTime: 0 }
  );

  const isAuthorized = Boolean(statusQuery.data?.authorized);

  const reportQuery = trpc.system.promptAudit.useQuery(
    adminToken ? { adminToken } : undefined,
    {
      enabled: isAuthorized,
      retry: false,
      staleTime: 0,
    }
  );

  const claimMutation = trpc.system.claimAdminAuditPasscode.useMutation();
  const unlockMutation = trpc.system.unlockPromptAudit.useMutation();
  const lockMutation = trpc.system.lockPromptAudit.useMutation();

  async function handleClaim(event: FormEvent) {
    event.preventDefault();
    setAuthError("");
    if (passcode.trim().length < 10) {
      setAuthError("Choose a passcode with at least 10 characters.");
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError("Passcodes do not match.");
      return;
    }
    try {
      const issued = await claimMutation.mutateAsync({ passcode: passcode.trim() });
      setAdminToken(issued.token);
      setPasscode("");
      setConfirmPasscode("");
      await statusQuery.refetch();
    } catch (cause) {
      setAuthError(
        cause instanceof Error ? cause.message : "Could not claim admin audit access."
      );
    }
  }

  async function handleUnlock(event: FormEvent) {
    event.preventDefault();
    setAuthError("");
    if (!passcode.trim()) {
      setAuthError("Enter your admin passcode.");
      return;
    }
    try {
      const issued = await unlockMutation.mutateAsync({ passcode: passcode.trim() });
      setAdminToken(issued.token);
      setPasscode("");
      await statusQuery.refetch();
    } catch (cause) {
      setAuthError(
        cause instanceof Error ? cause.message : "Unlock failed. Check your passcode."
      );
    }
  }

  async function handleLock() {
    const tokenToRevoke = adminToken;
    setAdminToken("");
    setPasscode("");
    setAuthError("");
    if (tokenToRevoke) {
      try {
        await lockMutation.mutateAsync({ adminToken: tokenToRevoke });
      } catch {
        // Local memory token is already cleared.
      }
    }
    await statusQuery.refetch();
  }

  function toggleExpanded(id: string) {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId(prev => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable inside restricted frame.
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCore = useMemo(() => {
    const list = reportQuery.data?.coreDirectives ?? [];
    if (!normalizedQuery) return list;
    return list.filter(
      item =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.role.toLowerCase().includes(normalizedQuery) ||
        item.sourceLabel.toLowerCase().includes(normalizedQuery) ||
        item.content.toLowerCase().includes(normalizedQuery)
    );
  }, [reportQuery.data, normalizedQuery]);

  const filteredSurfaces = useMemo(() => {
    const list = reportQuery.data?.readingSurfaces ?? [];
    if (!normalizedQuery) return list;
    return list.filter(
      item =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.preProseGate.toLowerCase().includes(normalizedQuery) ||
        item.content.toLowerCase().includes(normalizedQuery)
    );
  }, [reportQuery.data, normalizedQuery]);

  const filteredChecks = useMemo(() => {
    const list = reportQuery.data?.filteringChecks ?? [];
    if (!normalizedQuery) return list;
    return list.filter(
      item =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.detail.toLowerCase().includes(normalizedQuery)
    );
  }, [reportQuery.data, normalizedQuery]);

  const status = statusQuery.data;
  const report = reportQuery.data;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 text-slate-100">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-200/90">
            The Absolute · Admin Diagnostics
          </p>
          <h1 className="font-serif text-3xl text-white">
            AI Prompt &amp; Specificity Filter Audit
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-slate-300">
            Live read-only inspection of the exact system prompts, KILL-IT specificity gates,
            automatic cliché kill list, and per-surface contracts currently driving the
            interpreter on this server.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAuthorized && report && (
            <button
              type="button"
              onClick={() => void reportQuery.refetch()}
              disabled={reportQuery.isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-200/40 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reportQuery.isFetching ? "animate-spin" : ""}`} />
              Refresh live prompts
            </button>
          )}
          {isAuthorized && status?.authorizedVia === "passcode-session" && (
            <button
              type="button"
              onClick={() => void handleLock()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/30 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-950/60"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock audit session
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/30 hover:text-white"
          >
            Return to observatory
          </Link>
        </div>
      </header>

      {statusQuery.isPending ? (
        <section
          role="status"
          className="rounded-xl border border-white/10 bg-slate-950/70 p-6 text-sm text-cyan-100"
        >
          Verifying admin audit access…
        </section>
      ) : !isAuthorized ? (
        <section className="mx-auto max-w-lg space-y-5 rounded-2xl border border-amber-200/25 bg-slate-950/80 p-6">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-200" />
            <div className="space-y-1">
              <h2 className="font-serif text-xl text-amber-100">
                {status?.requiresFirstRunClaim
                  ? "Claim admin audit access"
                  : "Admin authentication required"}
              </h2>
              <p className="text-xs leading-5 text-slate-300">
                {status?.requiresFirstRunClaim
                  ? "No admin audit passcode is configured yet. Set a strong passcode (at least 10 characters) to claim admin access for this server session, or configure ADMIN_AUDIT_PASSCODE in server environment secrets."
                  : status?.authMode === "env-passcode"
                    ? "Enter the server-configured admin audit passcode, or sign in with an admin account."
                    : "Enter the claimed admin audit passcode for this server, or sign in with an admin account."}
              </p>
            </div>
          </div>

          {authError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-400/30 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-100"
            >
              {authError}
            </p>
          )}

          {status?.requiresFirstRunClaim ? (
            <form onSubmit={handleClaim} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">
                  New admin audit passcode (min 10 characters)
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={128}
                  value={passcode}
                  onChange={event => setPasscode(event.target.value)}
                  placeholder="Enter a strong passcode…"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-200/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">Confirm passcode</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={128}
                  value={confirmPasscode}
                  onChange={event => setConfirmPasscode(event.target.value)}
                  placeholder="Re-enter passcode…"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-200/60 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={claimMutation.isPending}
                className="w-full rounded-lg bg-amber-200 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-100 disabled:opacity-50"
              >
                {claimMutation.isPending ? "Claiming access…" : "Set passcode & open audit"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">Admin audit passcode</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  value={passcode}
                  onChange={event => setPasscode(event.target.value)}
                  placeholder="Enter admin passcode…"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-200/60 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={unlockMutation.isPending}
                className="w-full rounded-lg bg-amber-200 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-100 disabled:opacity-50"
              >
                {unlockMutation.isPending ? "Verifying…" : "Unlock prompt audit"}
              </button>
            </form>
          )}

          <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
            <span>Session token stays in page memory only.</span>
            <Link href="/account" className="text-cyan-200 hover:underline">
              Account sign-in →
            </Link>
          </div>
        </section>
      ) : reportQuery.isPending ? (
        <section
          role="status"
          className="rounded-xl border border-white/10 bg-slate-950/70 p-6 text-sm text-cyan-100"
        >
          Loading live server prompt registry…
        </section>
      ) : reportQuery.error ? (
        <section
          role="alert"
          className="space-y-3 rounded-xl border border-rose-400/30 bg-rose-950/30 p-6 text-sm text-rose-100"
        >
          <p>{reportQuery.error.message}</p>
          <button
            type="button"
            onClick={() => void handleLock()}
            className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white"
          >
            Reset session
          </button>
        </section>
      ) : report ? (
        <div className="space-y-6">
          {/* Summary KPI strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Active Prompt Version
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-amber-200">
                {report.promptVersion}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Placement Minis: {report.placementMiniVersion}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Leak &amp; Filter Health
              </p>
              <p
                className={`mt-1.5 flex items-center gap-1.5 font-serif text-2xl ${
                  report.summary.allChecksPassed ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {report.summary.allChecksPassed ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : (
                  <ShieldAlert className="h-5 w-5" />
                )}
                {report.summary.checksPassed} / {report.summary.checksTotal} passing
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Verified live against running prompt strings
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Core Directives
              </p>
              <p className="mt-1.5 font-serif text-2xl text-slate-100">
                {report.summary.totalCoreDirectives}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Shared voice, KILL-IT, and synthesis contracts
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Audited Reading Surfaces
              </p>
              <p className="mt-1.5 font-serif text-2xl text-slate-100">
                {report.summary.totalReadingSurfaces}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Precision, Minis, Energy, Full, Planner, Companion, Horary
              </p>
            </div>
          </section>

          {/* Controls: Tabs + Search */}
          <section className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Prompt audit views">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "checks"}
                onClick={() => setActiveTab("checks")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  activeTab === "checks"
                    ? "border-amber-200/70 bg-amber-200/15 text-amber-100"
                    : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Leak &amp; Filter Checks ({report.filteringChecks.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "core"}
                onClick={() => setActiveTab("core")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  activeTab === "core"
                    ? "border-amber-200/70 bg-amber-200/15 text-amber-100"
                    : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                Core System Prompts ({report.coreDirectives.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "surfaces"}
                onClick={() => setActiveTab("surfaces")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  activeTab === "surfaces"
                    ? "border-amber-200/70 bg-amber-200/15 text-amber-100"
                    : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Per-Surface Stacks ({report.readingSurfaces.length})
              </button>
            </div>

            <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                placeholder="Search prompts, rules, or phrases…"
                className="w-full rounded-lg border border-white/15 bg-slate-950/80 py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-200/50 focus:outline-none"
              />
            </div>
          </section>

          {/* Tab 1: Automated Leak & Filter Checks + Automatic Kill List */}
          {activeTab === "checks" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                <h2 className="font-serif text-xl text-amber-100">
                  Live Automated Leak &amp; Specificity Assertions
                </h2>
                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-950/70">
                  {filteredChecks.map(check => (
                    <div key={check.id} className="flex items-start gap-3 p-4">
                      {check.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-100">{check.label}</p>
                        <p className="text-xs leading-5 text-slate-400">{check.detail}</p>
                      </div>
                    </div>
                  ))}
                  {filteredChecks.length === 0 && (
                    <p className="p-4 text-xs text-slate-400">
                      No health checks match &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
                </div>
              </div>

              <aside className="space-y-3">
                <h2 className="font-serif text-xl text-amber-100">
                  Automatic Kill List
                </h2>
                <div className="rounded-xl border border-amber-200/20 bg-slate-950/75 p-4">
                  <p className="text-xs leading-5 text-slate-300">
                    Clichés, generic analytical compliments, deterministic catalog echoes, and
                    prompt-phrase leaks explicitly banned from surviving into reader prose:
                  </p>
                  <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3 font-mono text-xs text-rose-200/90">
                    {report.automaticKillList.map(phrase => (
                      <li key={phrase} className="flex items-start gap-2">
                        <span className="text-rose-400">×</span>
                        <span>&ldquo;{phrase}&rdquo;</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-cyan-300/20 bg-slate-950/75 p-4 text-xs leading-5 text-slate-300">
                  <p className="flex items-center gap-1.5 font-semibold text-cyan-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Soul-Reaching Standard
                  </p>
                  <p className="mt-1.5">
                    Every reading must intersect 2+ materially distinct calculated witnesses,
                    discard generic traits before writing, honor warmth alongside hard truths, and
                    leave the reader feeling genuinely heard, seen, and known.
                  </p>
                </div>
              </aside>
            </div>
          )}

          {/* Tab 2: Core System Directives */}
          {activeTab === "core" && (
            <div className="space-y-4">
              {filteredCore.map(directive => {
                const isExpanded = Boolean(expandedIds[directive.id]);
                return (
                  <article
                    key={directive.id}
                    className="rounded-xl border border-white/10 bg-slate-950/75"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-lg text-amber-100">
                            {directive.name}
                          </h2>
                          <span className="font-mono text-[11px] text-slate-400">
                            {directive.wordCount} words · {directive.charCount.toLocaleString()} chars
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">{directive.role}</p>
                        <p className="font-mono text-[11px] text-cyan-200/80">
                          {directive.sourceLabel}
                        </p>
                        {directive.activeGuards.length > 0 && (
                          <p className="pt-1 text-[11px] text-emerald-300/90">
                            Active guards: {directive.activeGuards.join(" · ")}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(directive.id, directive.content)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-200/40 hover:text-white"
                        >
                          {copiedId === directive.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExpanded(directive.id)}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-200/50"
                        >
                          {isExpanded ? "Hide prompt" : "Inspect verbatim"}
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="border-t border-white/10 bg-black/50 p-4">
                        <pre className="max-h-[540px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-6 text-slate-200">
                          {directive.content}
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })}
              {filteredCore.length === 0 && (
                <p className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-sm text-slate-400">
                  No core directives match &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          )}

          {/* Tab 3: Per-Surface Prompt Stacks */}
          {activeTab === "surfaces" && (
            <div className="space-y-4">
              {filteredSurfaces.map(surface => {
                const isExpanded = Boolean(expandedIds[surface.id]);
                return (
                  <article
                    key={surface.id}
                    className="rounded-xl border border-white/10 bg-slate-950/75"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="max-w-3xl space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-lg text-amber-100">
                            {surface.name}
                          </h2>
                          <span className="font-mono text-[11px] text-slate-400">
                            {surface.wordCount} words · {surface.charCount.toLocaleString()} chars
                          </span>
                        </div>
                        <p className="text-xs leading-5 text-slate-300">
                          {surface.description}
                        </p>
                        <dl className="grid gap-1.5 pt-1 text-[11px] sm:grid-cols-3">
                          <div>
                            <dt className="text-slate-500">Pre-prose gate</dt>
                            <dd className="text-amber-100/90">{surface.preProseGate}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Speak the Unspoken</dt>
                            <dd className="text-cyan-200/90">
                              {speakModeLabel(surface.speakTheUnspokenMode)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">Jargon policy</dt>
                            <dd className="text-emerald-200/90">
                              {jargonPolicyLabel(surface.jargonPolicy)}
                            </dd>
                          </div>
                        </dl>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(surface.id, surface.content)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-200/40 hover:text-white"
                        >
                          {copiedId === surface.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExpanded(surface.id)}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-200/50"
                        >
                          {isExpanded ? "Hide system prompt" : "Inspect assembled prompt"}
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="border-t border-white/10 bg-black/50 p-4">
                        <pre className="max-h-[540px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-6 text-slate-200">
                          {surface.content}
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })}
              {filteredSurfaces.length === 0 && (
                <p className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-sm text-slate-400">
                  No reading surfaces match &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}
