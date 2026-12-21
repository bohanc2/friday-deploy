import { beforeEach, describe, expect, it } from 'vitest';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../../data/cards';
import { CARD_KNOWLEDGE, CHAPTER_BLUEPRINTS, STAGE_SPEC_DECISIONS, SYNERGY_DEFS } from '../../data/learning';
import { ACHIEVEMENTS } from '../../data/achievements';
import { RELIC_CATALOG } from '../../data/endless';
import { SHOP_CARD_ITEMS, SHOP_THEME_ITEMS } from '../../data/shop';
import { DAILY_MODIFIERS } from '../../data/daily';
import {
  createDailyIncidentState,
  createEndlessRunState,
  createInitialState,
} from '../../engine/combatEngine';
import {
  localizeCombatText,
  localizeDeckSlotName,
  localizeDeckWarning,
  localizeDynamicBoss,
  localizeEntityName,
  localizePlayerName,
} from '../combatText';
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

  it('contains zero CJK characters anywhere in en.ts or English data overlays', () => {
    const cjk = /[\u4e00-\u9fff]/;
    const enLeaves = collectLeaves(en as unknown as Record<string, unknown>);
    for (const [key, val] of enLeaves.entries()) {
      expect(val, `CJK found in en.ts key ${key}: "${val}"`).not.toMatch(cjk);
    }

    const overlayGroups: Array<[string, unknown]> = [
      ['CARDS_EN', CARDS_EN],
      ['BOSSES_EN', BOSSES_EN],
      ['CARD_KNOWLEDGE_EN', CARD_KNOWLEDGE_EN],
      ['STAGE_SPEC_DECISIONS_EN', STAGE_SPEC_DECISIONS_EN],
      ['SYNERGY_DEFS_EN', SYNERGY_DEFS_EN],
      ['BLUEPRINTS_EN', BLUEPRINTS_EN],
      ['ACHIEVEMENTS_EN', ACHIEVEMENTS_EN],
      ['RELICS_EN', RELICS_EN],
      ['DAILY_MODIFIERS_EN', DAILY_MODIFIERS_EN],
      ['SHOP_CARDS_EN', SHOP_CARDS_EN],
      ['SHOP_THEMES_EN', SHOP_THEMES_EN],
    ];
    for (const [name, obj] of overlayGroups) {
      const json = JSON.stringify(obj);
      expect(json, `CJK found in ${name}`).not.toMatch(cjk);
    }
  });

  it('translates all combat engine events, battle logs, warnings, and dynamic bosses with zero CJK in en mode', () => {
    const cjk = /[\u4e00-\u9fff]/;

    const sampleCombatTexts = [
      '抽 2 牌 +2 金幣',
      '多活復活!',
      '共鳴! 高可用多活 +2 SLA / 全體+1攻',
      '⚠️ SLA 違約罰款：下回合 Budget -1',
      '熔斷保護！抽2牌 +2金幣',
      'Sidecar 護盾!',
      'Combo! 極速短網址 +1/+2',
      'Combo! 混合扇出全體 +1/+1',
      '共鳴! 非同步削峰 抽1牌 + SPOF 單機爆量 2穿透',
      '共鳴! 非同步削峰 抽1牌 + Boss 2穿透',
      '-2 削峰穿透',
      '99.999% SLA 已簽署！敵方攻擊 +1',
      '99.999% SLA 已簽署！熔斷保護停用',
      'Boss +1 攻擊，風險翻倍',
      '熔斷停用，風險翻倍',
      '+2/+2 補滿快取',
      '先解分流!',
      'Boss -6 HP (架構鏈 ×1.5)（擊破）',
      'SPOF 單機爆量 破盾',
      'Static Asset 海 多活復活',
      'DB Lock 瓶頸 陣亡',
      'Peak QPS 海嘯 限流 2',
      '牌庫耗盡！-3 SLA',
      '敵牌庫耗盡！-2 HP',
      '限流 3',
      '快取護盾 +0/+2',
      '護盾 +1/+2',
      '淨化 +6 SLA',
      '部署 3/4',
      'Combo! 削峰重試抽 1 牌',
      '擴容 +1/+1!',
      'Combo! 長連線保活 +2 SLA',
      '複製延遲 -2',
      'PagerDuty 擋債!',
      '熱點反傷 -4 SLA',
      'Combo! 強一致多活減傷',
      'Combo! 長連線免疫隔離',
      '網路分區隔離!',
      '共鳴! 邊緣快取首攻 -2',
      'Combo! 快取防穿透減傷',
      'Combo! 雙層限流 +1金幣',
      'Combo! 影音省流上限3',
      '-2 穿透',
      '✅ SLA 契約達標！+2 金幣、全體 +1/+1',
      '網路不穩隔離!',
      'Combo! 增量護盾補回',
    ];
    for (const raw of sampleCombatTexts) {
      const translated = localizeCombatText(raw, 'en');
      expect(translated, `CJK left in "${raw}" -> "${translated}"`).not.toMatch(cjk);
    }

    const entities = [
      '我方場地',
      '敵方場地',
      '戰場',
      '熔斷保護',
      '流派共鳴',
      '我方牌庫耗盡',
      '敵方牌庫耗盡',
      '雙倍獎盃契約',
      '元件',
    ];
    for (const e of entities) {
      expect(localizeEntityName(e, undefined, 'en')).not.toMatch(cjk);
    }

    expect(localizePlayerName('工程師', 'en')).toBe('Engineer');
    expect(localizePlayerName('Alice', 'en')).toBe('Alice');
    expect(localizeDeckSlotName('自訂 2', 'en')).toBe('Deck 2');
    expect(localizeDeckWarning('牌組需滿 20 張才能出戰（目前 12 / 20）', 'en')).not.toMatch(cjk);
    expect(localizeDeckWarning('包含無效卡牌：foo', 'en')).not.toMatch(cjk);
    expect(localizeDeckWarning('K8s HPA 擴容 超過上限 3 張', 'en')).not.toMatch(cjk);

    // Dynamic bosses across Campaign, Daily, and Endless
    for (let s = 1; s <= 16; s++) {
      const st = createInitialState(s as StageNumber);
      const b = localizeDynamicBoss({ boss: st.boss, mode: 'CAMPAIGN', stage: s as StageNumber, locale: 'en' });
      expect(JSON.stringify(b), `CJK in Campaign boss ${s}`).not.toMatch(cjk);
    }
    const daily = createDailyIncidentState('2026-12-21');
    const dBoss = localizeDynamicBoss({
      boss: daily.boss,
      mode: 'DAILY',
      stage: daily.stage,
      locale: 'en',
      dailyDateStr: daily.dailyChallenge?.dateStr,
      dailyModifier: daily.dailyChallenge?.modifier,
    });
    expect(JSON.stringify(dBoss), 'CJK in Daily boss').not.toMatch(cjk);

    const endless = createEndlessRunState(12345);
    const eBoss = localizeDynamicBoss({
      boss: endless.boss,
      mode: 'ENDLESS',
      stage: endless.stage,
      locale: 'en',
      wave: endless.endlessRun?.wave,
      availabilityLabel: endless.endlessRun?.availabilityLabel,
    });
    expect(JSON.stringify(eBoss), 'CJK in Endless boss').not.toMatch(cjk);
  });
});
