import { BookMarked, ChartNoAxesCombined, LogIn } from "lucide-react";
import { Link } from "wouter";
import { AccountControl } from "@/components/AccountControl";
import { SavedChartDetails, SavedReadingDetails } from "@/components/SavedHistoryDetails";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";

export default function History() {
  const me = trpc.auth.me.useQuery();
  const charts = trpc.history.charts.useQuery(undefined, { enabled: Boolean(me.data), retry: false });
  const readings = trpc.history.readings.useQuery(undefined, { enabled: Boolean(me.data), retry: false });

  if (!me.data) {
    return (
      <main className="mx-auto max-w-4xl px-2 py-8 text-slate-100">
        <div className="flex min-h-[55vh] items-center justify-center">
          <Card className="max-w-lg border-fuchsia-300/20 bg-[#140E24]/92 text-center text-slate-100">
            <CardContent className="p-8 sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-300/35 bg-fuchsia-500/15">
                <LogIn className="h-5 w-5 text-rose-300" aria-hidden="true" />
              </div>
              <h1 className="mt-5 font-serif text-3xl font-semibold text-white">Your observatory is waiting</h1>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Sign in to revisit saved charts, readings, and the questions you want to keep close.
              </p>
              <Button
                type="button"
                onClick={startLogin}
                className="mt-6 bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] font-semibold text-slate-950 hover:opacity-95"
              >
                Sign in to continue
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 pb-16 pt-2 text-slate-100">
      <header className="flex flex-col gap-5 border-b border-fuchsia-300/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Link href="/" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300 hover:underline">
            ← Back to the observatory
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-white sm:text-4xl">Your private sky archive</h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-300">
            Saved charts and readings stay connected to your account, so you can return to the same evidence instead of starting from zero.
          </p>
        </div>
        <AccountControl />
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-fuchsia-300/20 bg-[#140E24]/92 text-slate-100">
          <CardHeader className="border-b border-fuchsia-300/15">
            <CardTitle className="flex items-center gap-2 font-serif text-2xl text-white">
              <ChartNoAxesCombined className="h-5 w-5 text-cyan-300" aria-hidden="true" /> Saved charts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {charts.isPending ? (
              <p role="status" className="text-sm text-slate-400">Opening your chart archive…</p>
            ) : charts.isError ? (
              <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-950/30 p-4 text-sm text-rose-200">
                Chart archive could not be loaded. Your saved charts have not been changed. Refresh or try again.
              </p>
            ) : charts.data?.length ? (
              charts.data.map(chart => (
                <div key={chart.id} className="rounded-xl border border-fuchsia-300/15 bg-[#0D0819]/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">{chart.title}</div>
                      <div className="mt-1 text-xs text-slate-400">{chart.location}</div>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">Saved</span>
                  </div>
                  <SavedChartDetails value={chart.chart} />
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 p-5 text-sm leading-6 text-slate-400">
                Your first saved chart will appear here. Calculate a chart on the observatory, then choose{" "}
                <span className="text-cyan-200">Save chart</span>.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-fuchsia-300/20 bg-[#140E24]/92 text-slate-100">
          <CardHeader className="border-b border-fuchsia-300/15">
            <CardTitle className="flex items-center gap-2 font-serif text-2xl text-white">
              <BookMarked className="h-5 w-5 text-rose-300" aria-hidden="true" /> Saved readings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {readings.isPending ? (
              <p role="status" className="text-sm text-slate-400">Opening your reading archive…</p>
            ) : readings.isError ? (
              <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-950/30 p-4 text-sm text-rose-200">
                Reading archive could not be loaded. Your saved readings have not been changed. Refresh or try again.
              </p>
            ) : readings.data?.length ? (
              readings.data.map(reading => (
                <div key={reading.id} className="rounded-xl border border-fuchsia-300/15 bg-[#0D0819]/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">{reading.title}</div>
                      <div className="mt-1 text-xs capitalize text-slate-400">{reading.mode} reading</div>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9B66F]">Saved</span>
                  </div>
                  <SavedReadingDetails value={reading.content} />
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 p-5 text-sm leading-6 text-slate-400">
                Your saved reading records will appear here after you save a completed interpretation.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
