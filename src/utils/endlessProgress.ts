import { getAvailabilityInfo } from '../data/endless';

const STORAGE_KEY = 'friday_deploy_endless_v1';

export interface EndlessProgress {
  bestWave: number;
  bestAvailability: string;
  totalRuns: number;
}

export function getDefaultEndlessProgress(): EndlessProgress {
  return {
    bestWave: 0,
    bestAvailability: '—',
    totalRuns: 0,
  };
}

export function loadEndlessProgress(): EndlessProgress {
  if (typeof window === 'undefined') return getDefaultEndlessProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultEndlessProgress();
    const parsed = JSON.parse(raw) as Partial<EndlessProgress>;
    const bestWave = Math.max(0, Number(parsed.bestWave) || 0);
    return {
      bestWave,
      bestAvailability:
        typeof parsed.bestAvailability === 'string' && parsed.bestAvailability
          ? parsed.bestAvailability
          : bestWave > 0
            ? getAvailabilityInfo(bestWave).current
            : '—',
      totalRuns: Math.max(0, Number(parsed.totalRuns) || 0),
    };
  } catch {
    return getDefaultEndlessProgress();
  }
}

export function saveEndlessProgress(progress: EndlessProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function recordEndlessRun(
  current: EndlessProgress,
  reachedWave: number
): EndlessProgress {
  const bestWave = Math.max(current.bestWave, reachedWave);
  const updated: EndlessProgress = {
    bestWave,
    bestAvailability:
      bestWave > 0 ? getAvailabilityInfo(bestWave).current : '—',
    totalRuns: current.totalRuns + 1,
  };
  saveEndlessProgress(updated);
  return updated;
}
