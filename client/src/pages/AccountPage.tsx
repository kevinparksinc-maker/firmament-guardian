import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useProfileSession } from "@/contexts/ProfileSessionContext";
import { startLegacyLogin } from "@/const";

function returnPath() {
  const path = new URLSearchParams(window.location.search).get("next");
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/account") && !/[\\\r\n]/.test(path) ? path : "/";
}

export default function AccountPage() {
  const { user, refresh, logout } = useAuth();
  const { deviceProfilesCount, importDeviceProfiles } = useProfileSession();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const availability = trpc.auth.availability.useQuery(undefined, { retry: false, staleTime: 0 });
  const login = trpc.auth.login.useMutation();
  const register = trpc.auth.register.useMutation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting || !availability.data?.available) return;
    setSubmitting(true);
    setError("");
    try {
      if (mode === "register") await register.mutateAsync({ name, email, password });
      else await login.mutateAsync({ email, password });
      setPassword("");
      try { sessionStorage.removeItem("manus-cookie"); } catch { /* Cookie login does not require browser token storage. */ }
      const account = await utils.auth.me.fetch();
      if (!account) throw new Error("The browser did not retain your sign-in session. Open this app directly in your browser and try again.");
      navigate(returnPath());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in could not complete. Please retry.");
    } finally { setSubmitting(false); }
  }

  return (
    <main className="mx-auto max-w-lg py-10 text-slate-100">
      <div className="space-y-6 rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 shadow-xl sm:p-8">
        <header className="space-y-2 border-b border-fuchsia-300/15 pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
            The Absolute · Account
          </p>
          <h1 className="font-serif text-3xl font-semibold text-white">
            {user ? "Your private observatory" : mode === "register" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            Accounts keep saved chart history connected to you. Birth profiles on this browser remain on this device and can be imported explicitly.
          </p>
        </header>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-950/30 p-3.5 text-sm text-rose-100">
            {error}
          </p>
        )}

        {user ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-fuchsia-300/15 bg-[#0D0819]/85 px-4 py-3 text-sm text-slate-200">
              Signed in as <strong className="text-white">{user.name || user.email || "your account"}</strong>
            </p>
            {deviceProfilesCount > 0 && (
              <button
                type="button"
                onClick={importDeviceProfiles}
                className="w-full rounded-xl border border-rose-300/40 bg-fuchsia-500/15 px-4 py-3 text-sm font-medium text-rose-100 hover:bg-fuchsia-500/25"
              >
                Import {deviceProfilesCount} existing device profile{deviceProfilesCount === 1 ? "" : "s"} into this account’s browser space
              </button>
            )}
            <button
              type="button"
              onClick={() => void logout().catch(cause => setError(cause.message))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-white/30 hover:text-white"
            >
              Sign out
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {availability.isPending ? (
              <p role="status" className="text-sm text-slate-300">Checking the account connection…</p>
            ) : !availability.data?.available ? (
              <div className="space-y-3 rounded-xl border border-fuchsia-300/25 bg-[#0D0819]/80 p-4 text-sm text-slate-200">
                <p role="status">{availability.data?.message || "The account connection is unavailable. Your device profiles have been preserved."}</p>
                <button
                  type="button"
                  onClick={() => { void availability.refetch(); void refresh(); }}
                  className="rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:border-rose-300/45"
                >
                  Check connection again
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {mode === "register" && (
                  <label className="block space-y-1.5 text-xs font-medium text-slate-300">
                    <span>Name</span>
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      maxLength={100}
                      value={name}
                      onChange={event => setName(event.target.value)}
                      className="w-full rounded-xl border border-fuchsia-300/20 bg-[#0D0819] px-3.5 py-2.5 text-sm text-white"
                    />
                  </label>
                )}
                <label className="block space-y-1.5 text-xs font-medium text-slate-300">
                  <span>Email</span>
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    maxLength={320}
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-fuchsia-300/20 bg-[#0D0819] px-3.5 py-2.5 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-medium text-slate-300">
                  <span>Password{mode === "register" ? " (at least 12 characters)" : ""}</span>
                  <input
                    name="password"
                    type="password"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    required
                    minLength={mode === "register" ? 12 : 1}
                    maxLength={128}
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-fuchsia-300/20 bg-[#0D0819] px-3.5 py-2.5 text-sm text-white"
                  />
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] px-4 py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-95 disabled:opacity-50"
                >
                  {submitting ? "Checking your account…" : mode === "register" ? "Create account" : "Sign in"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => { setMode(mode === "login" ? "register" : "login"); setPassword(""); setError(""); }}
                  className="text-sm font-medium text-cyan-300 hover:text-cyan-200 hover:underline"
                >
                  {mode === "login" ? "Create an account" : "Already registered? Sign in"}
                </button>
              </form>
            )}
            {availability.data?.legacySignInAvailable && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void startLegacyLogin().catch(cause => setError(cause.message))}
                className="w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-white/30"
              >
                Sign in with your original account
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-fuchsia-300/15 pt-5">
          <Link
            href="/"
            className="inline-flex min-h-9 items-center rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-4 text-xs font-medium text-slate-200 hover:border-rose-300/45 hover:text-white"
          >
            Continue to the observatory
          </Link>
          {(import.meta.env.DEV || user?.role === "admin") && (
            <Link href="/admin/prompts" className="text-xs text-slate-400 underline-offset-4 hover:text-[#D9B66F] hover:underline">
              AI Prompt &amp; Filter Audit (Admin)
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
