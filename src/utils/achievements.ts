import { ACHIEVEMENTS, AchievementId } from '../data/achievements';

const STORAGE_KEY = 'friday_deploy_achievements_v1';
const VALID_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

export function loadUnlockedAchievements(): AchievementId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((id): id is AchievementId => typeof id === 'string' && VALID_IDS.has(id)))
    );
  } catch {
    return [];
  }
}

export function saveUnlockedAchievements(ids: AchievementId[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore quota / privacy errors
  }
}

export function mergeUnlockedAchievements(
  current: AchievementId[],
  newlyEarned: AchievementId[]
): { updated: AchievementId[]; fresh: AchievementId[] } {
  const existing = new Set(current);
  const fresh: AchievementId[] = [];
  for (const id of newlyEarned) {
    if (!existing.has(id)) {
      existing.add(id);
      fresh.push(id);
    }
  }
  const updated = fresh.length > 0 ? [...current, ...fresh] : current;
  if (fresh.length > 0) {
    saveUnlockedAchievements(updated);
  }
  return { updated, fresh };
}
