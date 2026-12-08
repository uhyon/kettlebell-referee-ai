import type { WorkoutHistoryEntry } from '../types/referee.ts';

const STORAGE_KEY = 'girevoy_judge_history_v1';

export function loadWorkoutHistory(): WorkoutHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkoutEntry(entry: WorkoutHistoryEntry): WorkoutHistoryEntry[] {
  const current = loadWorkoutHistory();
  const next = [entry, ...current].slice(0, 50);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function clearWorkoutHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function exportHistoryToCsv(entries: WorkoutHistoryEntry[]): string {
  const header = [
    'Date',
    'Discipline',
    'Grip',
    'Federation',
    'WeightKg',
    'DurationSec',
    'ValidReps',
    'NoCounts',
    'YellowCards',
    'RedCardStop',
    'AvgRPM',
    'AvgElbowDeg',
    'AvgFixationMs',
    'StopReason',
  ].join(',');

  const rows = entries.map((e) =>
    [
      `"${e.dateIso}"`,
      e.discipline,
      e.bellMode,
      e.federation,
      e.kettlebellKg,
      Math.round(e.elapsedSec),
      e.validReps,
      e.noCountReps,
      e.yellowCards,
      e.redCardStopped ? 'YES' : 'NO',
      e.avgRpm.toFixed(1),
      e.avgElbowDeg.toFixed(1),
      Math.round(e.avgFixationMs),
      `"${(e.stopReasonKo ?? '').replace(/"/g, '""')}"`,
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
