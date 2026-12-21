import { beforeEach, describe, expect, it } from 'vitest';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../../data/cards';
import { CARD_KNOWLEDGE, CHAPTER_BLUEPRINTS, STAGE_SPEC_DECISIONS, SYNERGY_DEFS } from '../../data/learning';
import { ACHIEVEMENTS } from '../../data/achievements';
import { RELIC_CATALOG } from '../../data/endless';
import { SHOP_CARD_ITEMS, SHOP_THEME_ITEMS } from '../../data/shop';
import { DAILY_MODIFIERS } from '../../data/daily';
import { createDailyIncidentState } from '../../engine/combatEngine';
import { generatePostBattleReview } from '../../engine/reviewGenerator';
import { buildDailyShareReport } from '../../utils/shareReport';
import type { StageNumber } from '../../types/game';
import { en } from '../locales/en';
import { zhTW } from '../locales/zhTW';
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY } from '../types';
import { loadSavedLocale, saveLocale, translate } from '../useI18n';
import { CARDS_EN } from '../data/cardsEn';
import { BOSSES_EN } from '../data/bossesEn';
import { CARD_KNOWLEDGE_EN, STAGE_SPEC_DECISIONS_EN, SYNERGY_DEFS_EN } from '../data/learningEn';
import { BLUEPRINTS_EN } from '../data/blueprintsEn';
import {
  ACHIEVEMENTS_EN,
  DAILY_MODIFIERS_EN,
  RELICS_EN,
  SHOP_CARDS_EN,
  SHOP_THEMES_EN,
} from '../data/miscEn';

function collectLeaves(obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const map = new Map<string, string>();
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') {
      for (const [subK, subV] of collectLeaves(v as Record<string, unknown>, path)) {
        map.set(subK, subV);
      }
    } else if (typeof v === 'string') {
      map.set(path, v);
    }
  }
  return map;
}

function extractPlaceholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

describe('i18n dictionaries and runtime helpers', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      },
    });
  });

  it('keeps en and zh-TW keys 100% symmetric with non-empty values and matching placeholders', () => {
    const enLeaves = collectLeaves(en as unknown as Record<string, unknown>);
    const zhLeaves = collectLeaves(zhTW as unknown as Record<string, unknown>);

    const missingInZh = [...enLeaves.keys()].filter((k) => !zhLeaves.has(k));
    const missingInEn = [...zhLeaves.keys()].filter((k) => !enLeaves.has(k));
    expect(missingInZh).toEqual([]);
    expect(missingInEn).toEqual([]);

    for (const [key, enVal] of enLeaves.entries()) {
      const zhVal = zhLeaves.get(key)!;
      expect(enVal.trim().length, `empty en value for ${key}`).toBeGreaterThan(0);
      expect(zhVal.trim().length, `empty zh-TW value for ${key}`).toBeGreaterThan(0);
      expect(
        extractPlaceholders(enVal),
        `placeholder mismatch for ${key}`
      ).toEqual(extractPlaceholders(zhVal));
    }
  });

  it('defaults to English (en) and persists locale changes to localStorage', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(loadSavedLocale()).toBe('en');

    saveLocale('zh-TW');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-TW');
    expect(loadSavedLocale()).toBe('zh-TW');

    saveLocale('en');
    expect(loadSavedLocale()).toBe('en');

    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'invalid-lang');
    expect(loadSavedLocale()).toBe('en');
  });

  it('interpolates translation parameters accurately', () => {
    expect(translate('en', 'combat.turnBadge', { turn: 5 })).toBe('Turn 5');
    expect(translate('zh-TW', 'combat.turnBadge', { turn: 5 })).toBe('第 5 回合');
    expect(translate('en', 'combat.budgetSpending', { cost: 3, left: 4 })).toBe(
      ' · Cost 3, left 4'
    );
    expect(translate('en', 'nonexistent.key')).toBe('nonexistent.key');
  });

  it('provides English overlay coverage for every card, boss, knowledge back, synergy, blueprint, and misc item', () => {
    for (const [tplId, def] of Object.entries(PLAYER_CARD_CATALOG)) {
      expect(CARDS_EN[tplId]?.shortHint, `missing CARDS_EN player ${tplId}`).toBeTruthy();
      expect(CARDS_EN[tplId]?.name ?? def.name, `CJK in player card name ${tplId}`).not.toMatch(/[\u4e00-\u9fff]/);
    }
    for (const [tplId, def] of Object.entries(BOSS_CARD_CATALOG)) {
      expect(CARDS_EN[tplId]?.shortHint, `missing CARDS_EN boss ${tplId}`).toBeTruthy();
      expect(CARDS_EN[tplId]?.name ?? def.name, `CJK in boss card name ${tplId}`).not.toMatch(/[\u4e00-\u9fff]/);
    }
    for (const tplId of Object.keys(CARD_KNOWLEDGE)) {
      const k = CARD_KNOWLEDGE_EN[tplId];
      expect(k, `missing CARD_KNOWLEDGE_EN ${tplId}`).toBeTruthy();
      expect(k.painPoint.length).toBeGreaterThan(0);
      expect(k.tradeOff.length).toBeGreaterThan(0);
      expect(k.realWorld.length).toBeGreaterThan(0);
    }
    for (const syn of SYNERGY_DEFS) {
      expect(SYNERGY_DEFS_EN[syn.id]?.name, `missing synergy ${syn.id}`).toBeTruthy();
      expect(SYNERGY_DEFS_EN[syn.id]?.effectSummary).toBeTruthy();
    }
    for (let s = 1; s <= 16; s++) {
      const stage = s as StageNumber;
      expect(BOSSES_EN[stage]?.name, `missing boss stage ${stage}`).toBeTruthy();
      expect(BOSSES_EN[stage]?.taunts.length).toBeGreaterThan(0);
      const spec = STAGE_SPEC_DECISIONS[stage];
      const specEn = STAGE_SPEC_DECISIONS_EN[stage];
      expect(specEn?.prompt, `missing spec prompt stage ${stage}`).toBeTruthy();
      for (const opt of spec.options) {
        expect(specEn.options[opt.id]?.title, `missing spec opt ${stage}.${opt.id}`).toBeTruthy();
      }
      const bp = CHAPTER_BLUEPRINTS[stage];
      const bpEn = BLUEPRINTS_EN[stage];
      expect(bpEn?.story?.incident?.title, `missing blueprint story ${stage}`).toBeTruthy();
      for (const node of bp.nodes) {
        expect(bpEn.nodeRoles[node.id], `missing nodeRole ${stage}.${node.id}`).toBeTruthy();
      }
    }
    for (const ach of ACHIEVEMENTS) {
      expect(ACHIEVEMENTS_EN[ach.id]?.title, `missing achievement ${ach.id}`).toBeTruthy();
    }
    for (const rId of Object.keys(RELIC_CATALOG)) {
      expect(RELICS_EN[rId as keyof typeof RELIC_CATALOG]?.name).toBeTruthy();
    }
    for (const m of DAILY_MODIFIERS) {
      expect(DAILY_MODIFIERS_EN[m.id]?.badgeLabel).toBeTruthy();
    }
    for (const sc of SHOP_CARD_ITEMS) {
      expect(SHOP_CARDS_EN[sc.templateId]).toBeTruthy();
    }
    for (const st of SHOP_THEME_ITEMS) {
      expect(SHOP_THEMES_EN[st.id]?.name).toBeTruthy();
    }
  });

  it('produces English post-battle reviews and daily share reports when locale is en', () => {
    const state = {
      ...createDailyIncidentState('2026-12-21'),
      result: 'VICTORY' as const,
      turn: 6,
      sla: 42,
    };
    const review = generatePostBattleReview(state, 'en');
    expect(review).not.toMatch(/[\u4e00-\u9fff]/);
    const report = buildDailyShareReport(state, '2026-12-21', 'Alex', 'en');
    expect(report).toContain('Friday Deploy Daily #2026-12-21');
    expect(report).toContain('On-Call Engineer: Alex');
    expect(report).not.toMatch(/[\u4e00-\u9fff]/);
  });
});
