import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useProfileSession } from "@/contexts/ProfileSessionContext";
import { trpc } from "@/lib/trpc";
import { formatReadingError } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
const Chat = lazy(() =>
  import("./AIChatBox").then(module => ({ default: module.AIChatBox }))
);
type Message = { role: "user" | "assistant"; content: string };
const LOCAL_CHART_READING_PAGES = new Set([
  "/horary", "/zodiac-readings", "/synastry", "/transit-sky", "/sports-lab", "/sky", "/legacy",
]);

export function FloatingInterpreter() {
  const { chart, energyChart, profile } = useProfileSession();
  const [path] = useLocation();
  const hasLocalChart = LOCAL_CHART_READING_PAGES.has(path.replace(/\/$/, ""));
  const currentChart = hasLocalChart ? undefined
    : path.startsWith("/energy") || path === "/forecast" ? energyChart : chart;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const host = trpc.interpretation.host.useMutation();
  const generation = useRef(0);
  const lastQuestionRef = useRef<string>("");
  const identity =
    profile?.id ||
    `${profile?.date || ""}:${profile?.time || ""}:${profile?.location || ""}`;
  useEffect(() => {
    generation.current++;
    lastQuestionRef.current = "";
    setMessages([]);
    host.reset();
    return () => {
      generation.current++;
    };
  }, [identity, path, currentChart?.utc, currentChart?.transitDate]);
  const send = (question: string) => {
    const trimmed = question.trim();
    if (host.isPending || !trimmed) return;
    lastQuestionRef.current = trimmed;
    const request = generation.current;
    const history = [
      ...messages,
      { role: "user" as const, content: trimmed },
    ];
    setMessages(history);
    host.mutate(
      {
        question: trimmed,
        history: history.slice(-12),
        chart: currentChart || undefined,
        mode: currentChart?.readingScope || "natal",
      },
      {
        onSuccess: answer => {
          if (generation.current === request)
            setMessages(current => [
              ...current,
              { role: "assistant", content: answer },
            ]);
        },
      }
    );
  };
  const retryLast = () => {
    const last = lastQuestionRef.current || messages.filter(m => m.role === "user").at(-1)?.content;
    if (!last || host.isPending) return;
    const request = generation.current;
    host.mutate(
      {
        question: last,
        history: messages.slice(-12),
        chart: currentChart || undefined,
        mode: currentChart?.readingScope || "natal",
      },
      {
        onSuccess: answer => {
          if (generation.current === request)
            setMessages(current => [
              ...current,
              { role: "assistant", content: answer },
            ]);
        },
      }
    );
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Open AI guide"
          title="Ask the AI guide"
          className="fixed right-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-fuchsia-300/45 bg-[linear-gradient(135deg,rgba(44,21,74,0.96),rgba(56,16,44,0.96))] text-rose-100 shadow-lg shadow-fuchsia-950/50 backdrop-blur-xl transition-colors hover:border-rose-300/70 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-fuchsia-300 md:bottom-5 md:right-5 md:h-11 md:w-11"
          style={{
            bottom: profile
              ? "calc(4.35rem + env(safe-area-inset-bottom, 0px))"
              : "calc(1.15rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <Sparkles size={18} />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-2rem)] overflow-y-auto border-fuchsia-300/20 bg-[#140E24] p-5 text-slate-100 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl text-white">
            Your AI guide
          </DialogTitle>
          <DialogDescription className="pr-6 text-slate-400">
            Ask a question or explore a pattern.{" "}
            {currentChart
              ? "Your calculated chart evidence is connected."
              : hasLocalChart ? "Use this page’s reading controls for its selected chart." : "Calculate a chart for personal interpretation."}
          </DialogDescription>
        </DialogHeader>
        <Suspense fallback={<p role="status">Opening your chat…</p>}>
          <Chat
            messages={messages}
            onSendMessage={send}
            isLoading={host.isPending}
            height="min(55dvh, 500px)"
            emptyStateMessage="What would you like to explore?"
            suggestedPrompts={currentChart
              ? ["Help me understand my chart", "What should I focus on today?"]
              : ["How do I find the reading controls?"]}
          />
        </Suspense>
        {host.error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-400/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
            <span>{formatReadingError(host.error)}</span>
            <button
              type="button"
              disabled={host.isPending}
              onClick={retryLast}
              className="rounded border border-rose-300/40 px-2.5 py-1 text-xs font-medium text-rose-100 hover:bg-rose-900/40"
            >
              Retry
            </button>
          </div>
        )}
        {messages.length > 0 && (
          <button
            type="button"
            disabled={host.isPending}
            onClick={() => {
              generation.current++;
              setMessages([]);
              host.reset();
            }}
            className="justify-self-start text-xs text-slate-400 underline"
          >
            Clear conversation
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
