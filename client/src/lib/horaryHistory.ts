import type { HoraryChart } from "../../../server/horaryTypes";
import { buildHoraryEvidenceMap, type OrreryFilterMode } from "@shared/horaryEvidenceMap";

const STORAGE_KEY = "absolute_horary_saved_readings_v1";
const MAX_SAVED_READINGS = 16;

export type SavedHoraryReading = {
  id: string;
  savedAt: string;
  inputKey: string;
  question: string;
  location: string;
  askedAt: string;
  verdict: string;
  hasNatal: boolean;
  filterMode: OrreryFilterMode;
  selectedWitnessId: string | null;
  activeParagraphId: string | null;
  synthesisStatus: "ai_completed" | "ai_unavailable";
  reading: string | null;
  chart: HoraryChart;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSavedHoraryReadings(): SavedHoraryReading[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedHoraryReading =>
          Boolean(entry) &&
          typeof entry.id === "string" &&
          typeof entry.question === "string" &&
          Boolean(entry.chart) &&
          Array.isArray(entry.chart.houses)
      )
      .map(entry => ({
        ...entry,
        chart: entry.chart.evidenceMap
          ? entry.chart
          : { ...entry.chart, evidenceMap: buildHoraryEvidenceMap(entry.chart) },
      }));
  } catch {
    return [];
  }
}

export function saveHoraryReading(entry: Omit<SavedHoraryReading, "id" | "savedAt">): SavedHoraryReading[] {
  const existing = loadSavedHoraryReadings();
  const ensuredChart: HoraryChart = entry.chart.evidenceMap
    ? entry.chart
    : { ...entry.chart, evidenceMap: buildHoraryEvidenceMap(entry.chart) };

  const id = `horary-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nextItem: SavedHoraryReading = {
    ...entry,
    id,
    savedAt: new Date().toISOString(),
    chart: ensuredChart,
  };

  const deduped = existing.filter(
    item => !(item.question === nextItem.question && item.askedAt === nextItem.askedAt && item.hasNatal === nextItem.hasNatal)
  );
  const updated = [nextItem, ...deduped].slice(0, MAX_SAVED_READINGS);

  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // If storage is tight, retain fewer full-chart snapshots rather than failing silently.
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 6)));
      } catch {
        // Ignore quota errors cleanly.
      }
    }
  }
  return updated;
}

export function deleteSavedHoraryReading(id: string): SavedHoraryReading[] {
  const updated = loadSavedHoraryReadings().filter(item => item.id !== id);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors cleanly.
    }
  }
  return updated;
}
