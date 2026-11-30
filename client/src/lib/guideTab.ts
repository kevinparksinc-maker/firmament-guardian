import { useEffect, useState } from "react";

export type GuideTab = "blueprint" | "synastry" | "weather" | "podcast" | "social";

const VALID_GUIDE_TABS = new Set<GuideTab>([
  "blueprint",
  "synastry",
  "weather",
  "podcast",
  "social",
]);

function readGuideTabFromUrl(): GuideTab {
  if (typeof window === "undefined") return "blueprint";
  const tab = new URLSearchParams(window.location.search).get("tab");
  return tab && VALID_GUIDE_TABS.has(tab as GuideTab)
    ? (tab as GuideTab)
    : "blueprint";
}

export function useGuideTab(
  initial?: GuideTab
): [GuideTab, (tab: GuideTab) => void] {
  const [mainTab, setMainTab] = useState<GuideTab>(
    () => initial ?? readGuideTabFromUrl()
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => setMainTab(readGuideTabFromUrl());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return [mainTab, setMainTab];
}
