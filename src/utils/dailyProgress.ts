import { getTodayDateString } from '../data/daily';

const STORAGE_KEY = 'friday_deploy_daily_v1';

export interface DailyProgress {
  lastCompletedDate: string | null;
  streak: number;
}

export function getDefaultDailyProgress(): DailyProgress {
  return {
    lastCompletedDate: null,
    streak: 0,
  };
}

function getPreviousDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getTodayDateString(dt);
}

export function loadDailyProgress(): DailyProgress {
  if (typeof window === 'undefined') return getDefaultDailyProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultDailyProgress();
    const parsed = JSON.parse(raw) as Partial<DailyProgress>;
    return {
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string'
          ? parsed.lastCompletedDate
          : null,
      streak: Math.max(0, Number(parsed.streak) || 0),
    };
  } catch {
    return getDefaultDailyProgress();
  }
}

export function saveDailyProgress(progress: DailyProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function isDailyCompletedOn(
  progress: DailyProgress,
  dateStr: string = getTodayDateString()
): boolean {
  return progress.lastCompletedDate === dateStr;
}

export function markDailyCompleted(
  current: DailyProgress,
  dateStr: string = getTodayDateString()
): DailyProgress {
  if (current.lastCompletedDate === dateStr) return current;
  const yesterday = getPreviousDateString(dateStr);
  const nextStreak =
    current.lastCompletedDate === yesterday ? current.streak + 1 : 1;
  const updated: DailyProgress = {
    lastCompletedDate: dateStr,
    streak: nextStreak,
  };
  saveDailyProgress(updated);
  return updated;
}
