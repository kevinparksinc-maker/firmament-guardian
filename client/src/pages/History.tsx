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
      <main className="min-h-screen bg-[#080b14] px-5 py-8 text-slate-100 md:px-10">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-6">
            <Link href="/" className="font-serif text-xl text-white">The Absolute</Link>
            <AccountControl />
          </div>
          <div className="flex min-h-[60vh] items-center justify-center">
            <Card className="max-w-lg border-cyan-200/15 bg-white/[0.045] text-center text-slate-100">
              <CardContent className="p-8 sm:p-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-cyan-200/20 bg-cyan-300/10">
                  <LogIn className="h-6 w-6 text-cyan-200" />
                </div>
                <h1 className="mt-5 font-serif text-3xl text-white">Your observatory is waiting</h1>
                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Sign in to revisit saved charts, readings, and the questions you want to keep close.
                </p>
                <Button type="button" onClick={startLogin} className="mt-6 bg-cyan-400 text-slate-950 hover:bg-cyan-300">
                  Sign in to continue
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b14] px-5 py-8 text-slate-100 md:px-10 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link href="/" className="text-xs uppercase tracking-[0.25em] text-violet-300">
              Back to the observatory
            </Link>
            <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">Your private sky archive</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Saved charts and readings stay connected to your account, so you can return to the same evidence instead of starting from zero.
            </p>
          </div>
          <AccountControl />
        </header>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card className="border-cyan-200/15 bg-white/[0.04] text-slate-100">
            <CardHeader className="border-b border-white/10">
              <CardTitle className="flex items-center gap-2 font-serif text-2xl">
                <ChartNoAxesCombined className="h-5 w-5 text-cyan-300" /> Saved charts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5">
              {charts.isPending ? (
                <p role="status" className="text-sm text-slate-400">Opening your chart archive…</p>
              ) : charts.isError ? (
                <p role="alert" className="rounded-xl border border-rose-200/25 bg-rose-400/10 p-4 text-sm text-rose-200">
                  Chart archive could not be loaded. Your saved charts have not been changed. Refresh or try again.
                </p>
              ) : charts.data?.length ? (
                charts.data.map(chart => (
                  <div key={chart.id} className="rounded-xl border border-white/10 bg-black/15 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-white">{chart.title}</div>
                        <div className="mt-1 text-xs text-slate-500">{chart.location}</div>
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-cyan-300">Saved</span>
                    </div>
                    <SavedChartDetails value={chart.chart} />
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 p-5 text-sm leading-6 text-slate-500">
                  Your first saved chart will appear here. Calculate a chart on the observatory, then choose{" "}
                  <span className="text-cyan-200">Save chart</span>.
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="border-violet-200/15 bg-white/[0.04] text-slate-100">
            <CardHeader className="border-b border-white/10">
              <CardTitle className="flex items-center gap-2 font-serif text-2xl">
                <BookMarked className="h-5 w-5 text-violet-300" /> Saved readings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5">
              {readings.isPending ? (
                <p role="status" className="text-sm text-slate-400">Opening your reading archive…</p>
              ) : readings.isError ? (
                <p role="alert" className="rounded-xl border border-rose-200/25 bg-rose-400/10 p-4 text-sm text-rose-200">
                  Reading archive could not be loaded. Your saved readings have not been changed. Refresh or try again.
                </p>
              ) : readings.data?.length ? (
                readings.data.map(reading => (
                  <div key={reading.id} className="rounded-xl border border-white/10 bg-black/15 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-white">{reading.title}</div>
                        <div className="mt-1 text-xs capitalize text-slate-500">{reading.mode} reading</div>
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-violet-300">Saved</span>
                    </div>
                    <SavedReadingDetails value={reading.content} />
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 p-5 text-sm leading-6 text-slate-500">
                  Your saved reading records will appear here after you save a completed interpretation.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
