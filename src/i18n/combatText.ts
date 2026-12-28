import type { DailyModifierDef, GameState, StageNumber } from '../types/game';
import { getLocalizedBoss, getLocalizedDailyModifier } from './localize';
import { CARDS_EN } from './data/cardsEn';
import type { Locale } from './types';

const ENTITY_NAMES_EN: Record<string, string> = {
  '我方場地': 'Your Board',
  '敵方場地': 'Enemy Board',
  '戰場': 'Arena',
  '熔斷保護': 'Circuit Breaker',
  '流派共鳴': 'Archetype Resonance',
  '我方牌庫耗盡': 'Your Deck Exhausted',
  '敵方牌庫耗盡': 'Enemy Deck Exhausted',
  '牌庫耗盡': 'Deck Exhausted',
  '雙倍獎盃契約': 'Double Trophy Contract',
  '元件': 'Node',
  '工程師': 'Engineer',
  '混亂壓力': 'Chaos Pressure',
  '架構師 SLA': 'Architect SLA',
  '架構師場地': 'Architect Board',
};

const EXACT_COMBAT_EN: Record<string, string> = {
  '抽 2 牌 +2 金幣': 'Draw 2 +2 Budget',
  '多活復活!': 'Multi-Active Revive!',
  '共鳴! 高可用多活 +2 SLA / 全體+1攻': 'Resonance! Multi-Active HA +2 SLA / +1 ATK all',
  '⚠️ SLA 違約罰款：下回合 Budget -1': '⚠️ SLA Breach penalty: Next turn Budget -1',
  '熔斷保護！抽2牌 +2金幣': 'Circuit Breaker! Draw 2 +2 Budget',
  'Sidecar 護盾!': 'Sidecar Shield!',
  'Combo! 極速短網址 +1/+2': 'Combo! Fast Short-URL +1/+2',
  'Combo! 混合扇出全體 +1/+1': 'Combo! Hybrid Fanout +1/+1 all',
  '共鳴! 非同步削峰 抽1牌 + Boss 2穿透': 'Resonance! Async Peak-Shave Draw 1 + Boss 2 piercing',
  '-2 削峰穿透': '-2 peak-shave piercing',
  '99.999% SLA 已簽署！敵方攻擊 +1': '99.999% SLA signed! Boss ATK +1',
  '99.999% SLA 已簽署！熔斷保護停用': '99.999% SLA signed! Circuit Breaker disabled',
  'Boss +1 攻擊，風險翻倍': 'Boss +1 ATK, stakes doubled',
  '熔斷停用，風險翻倍': 'CB disabled, stakes doubled',
  '+2/+2 補滿快取': '+2/+2, Cache full',
  '先解分流!': 'Kill Taunt first!',
  'Combo! 削峰重試抽 1 牌': 'Combo! Peak-shave retry draw 1',
  '擴容 +1/+1!': 'Auto-Scale +1/+1!',
  'Combo! 長連線保活 +2 SLA': 'Combo! Keep-Alive +2 SLA',
  'PagerDuty 擋債!': 'PagerDuty blocked debt!',
  '熱點反傷 -4 SLA': 'Hotkey backlash -4 SLA',
  'Combo! 強一致多活減傷': 'Combo! Strong Quorum reduced dmg',
  'Combo! 長連線免疫隔離': 'Combo! WebSocket immune to isolation',
  '網路分區隔離!': 'Network Partition isolated!',
  '共鳴! 邊緣快取首攻 -2': 'Resonance! Edge Cache -2 first hit',
  'Combo! 快取防穿透減傷': 'Combo! Anti-penetration reduced dmg',
  'Combo! 雙層限流 +1金幣': 'Combo! Dual Rate-Limit +1 Budget',
  'Combo! 影音省流上限3': 'Combo! ABR Video capped at 3',
  '✅ SLA 契約達標！+2 金幣、全體 +1/+1': '✅ SLA Contract met! +2 Budget, +1/+1 all',
  '網路不穩隔離!': 'Unstable network isolated!',
  'Combo! 增量護盾補回': 'Combo! Delta Shield restored',
  '流派共鳴觸發！': 'Archetype resonance triggered!',
  '流派! 邊緣快取首部署 +3 護盾': 'Edge Cache! First node +3 Shield',
  '流派! 邊緣快取首攻 -2': 'Edge Cache! First enemy hit -2 dmg',
  '流派! 非同步削峰策略抽 1 牌': 'Async Peak-Shave! Strategy draw +1',
  '流派! 非同步削峰 AOE -2': 'Async Peak-Shave! Enemy AOE -2 dmg',
  '流派! 雲原生高費返還 +1 Budget': 'Cloud Native! Cost ≥4 refunded +1 Budget',
  '流派! 雲原生擴縮全體 +1/+1': 'Cloud Native! Scale Up +1/+1 all nodes',
  '流派! 高可用多活 +10 SLA / 全場 +3 護盾': 'Multi-DC HA! +10 SLA / +3 Shield all',
  '流派! 分片儲存 +2 穿透傷害': 'Sharded Storage! +2 piercing dmg',
  'COUNTER ×1.5!': 'COUNTER ×1.5!',
  'Counter! -2 Enemy Shield': 'Counter! -2 Enemy Shield',
  'Counter! +1 SLA': 'Counter! +1 SLA',
  'Partition Cleared!': 'Partition Cleared!',
  'Herd Shattered! +1 Budget': 'Herd Shattered! +1 Budget',
  'Trap Cleared! +1 Draw': 'Trap Cleared! +1 Draw',
  'Clock Synced!': 'Clock Synced!',
  'Spider Trap: -1 Budget': 'Spider Trap: -1 Budget',
  'Spider Trap: -2 SLA': 'Spider Trap: -2 SLA',
  'Clock Skew: -1 ATK': 'Clock Skew: -1 ATK',
};

const DAILY_BOSS_TITLES_EN: Record<string, string> = {
  '週五五點混合怪': 'Friday 5 PM Chimera',
  '黑五雪崩巨獸': 'Black Friday Avalanche',
  '財報日 DDoS 首領': 'Earnings Day DDoS Lord',
  '全區斷電混沌魔': 'Region Outage Chaos Fiend',
  'Hotfix 無限迴圈王': 'Hotfix Infinite Loop King',
};

const ENDLESS_BOSS_NAMES_EN: Record<string, string> = {
  'Seed 輪爆量 PM': 'Seed-Stage Surge PM',
  'Series A 爬蟲軍團': 'Series A Crawler Legion',
  'Series B 流量洪峰': 'Series B Traffic Tsunami',
  'Pre-IPO 雙11 災難長': 'Pre-IPO Flash-Sale Chief',
  '上市敲鐘混沌工程師': 'IPO Bell Chaos Engineer',
};

export function localizeCombatText(text: string, locale: Locale): string {
  if (locale !== 'en' || !text) return text;
  if (EXACT_COMBAT_EN[text]) return EXACT_COMBAT_EN[text];

  let out = text;

  // Dynamic exact templates from combatEngine.ts
  out = out
    .replace(/^牌庫耗盡！-(\d+) SLA$/, 'Deck exhausted! -$1 SLA')
    .replace(/^敵牌庫耗盡！-(\d+) HP$/, 'Enemy deck exhausted! -$1 HP')
    .replace(/^限流 (\d+)$/, 'Rate-Limited $1')
    .replace(/^快取護盾 \+0\/\+(\d+)$/, 'Cache Shield +0/+$1')
    .replace(/^護盾 \+(\d+)\/\+(\d+)$/, 'Shield +$1/+$2')
    .replace(/^淨化 \+(\d+) SLA$/, 'Cleansed +$1 SLA')
    .replace(/^共鳴! 非同步削峰 抽1牌 \+ (.+) 2穿透$/, 'Resonance! Async Peak-Shave Draw 1 + $1 2 piercing')
    .replace(/^複製延遲 -(\d+)$/, 'Replication Lag -$1')
    .replace(/^-(\d+) 穿透$/, '-$1 piercing')
    .replace(/^部署 (\d+)\/(\d+)$/, 'Deploy $1/$2')
    .replace(/\(架構鏈 ×([0-9.]+)\)/g, '(Chain ×$1)')
    .replace(/（擊破）/g, ' (KO)')
    .replace(/擊破/g, 'KO')
    .replace(/多活復活/g, 'Multi-Active Revive')
    .replace(/破盾/g, 'Shield Break')
    .replace(/陣亡/g, 'Destroyed')
    .replace(/限流/g, 'Rate-Limited')
    .replace(/架構鏈/g, 'Chain')
    .replace(/穿透/g, 'piercing')
    .replace(/抽 2 牌 \+2 金幣/g, 'Draw 2 +2 Budget')
    .replace(/抽1牌/g, 'Draw 1')
    .replace(/全體\+1攻/g, '+1 ATK all')
    .replace(/補滿快取/g, 'Cache full')
    .replace(/共鳴! 邊緣快取首攻 -2/g, 'Resonance! Edge Cache -2 first hit')
    .replace(/共鳴! 高可用多活/g, 'Resonance! Multi-Active HA')
    .replace(/共鳴! 非同步削峰/g, 'Resonance! Async Peak-Shave');

  // Replace any known Chinese boss card names inside dynamic messages (e.g. "SPOF 單機爆量 陣亡")
  for (const [tplId, entry] of Object.entries(CARDS_EN)) {
    if (entry.name && BOSS_ZH_CARD_NAMES[tplId]) {
      out = out.split(BOSS_ZH_CARD_NAMES[tplId]).join(entry.name);
    }
  }

  return out;
}

const BOSS_ZH_CARD_NAMES: Record<string, string> = {
  k8s_hpa: 'K8s HPA 擴容',
  single_server_spike: 'SPOF 單機爆量',
  static_asset_flood: 'Static Asset 海',
  db_rw_bottleneck: 'DB Lock 瓶頸',
  qps_tsunami: 'Peak QPS 海嘯',
  push_storm: 'Push Fanout 海嘯',
  cdn_egress_bill: '4K Egress 帳單',
};

export function localizeEntityName(
  name: string,
  templateId: string | undefined,
  locale: Locale
): string {
  if (locale !== 'en') return name;
  if (templateId && CARDS_EN[templateId]?.name) {
    return CARDS_EN[templateId].name!;
  }
  if (ENTITY_NAMES_EN[name]) return ENTITY_NAMES_EN[name];
  return localizeCombatText(name, locale);
}

export function localizePlayerName(name: string, locale: Locale): string {
  if (locale === 'en' && name === '工程師') return 'Engineer';
  return name;
}

export function localizeDeckSlotName(name: string, locale: Locale): string {
  if (locale !== 'en') return name;
  const m = name.match(/^自訂\s+(\d+)$/);
  if (m) return `Deck ${m[1]}`;
  return name;
}

export function localizeDeckWarning(
  reason: string | undefined,
  locale: Locale
): string {
  if (!reason) {
    return locale === 'en'
      ? 'Deck must have exactly 20 cards before battle.'
      : '牌組需滿 20 張才能出戰';
  }
  if (locale !== 'en') return reason;

  const countMatch = reason.match(/目前\s+(\d+)\s*\/\s*(\d+)/);
  if (countMatch) {
    return `Deck must have ${countMatch[2]} cards (currently ${countMatch[1]}/${countMatch[2]}).`;
  }
  const invalidMatch = reason.match(/^包含無效卡牌：(.+)$/);
  if (invalidMatch) {
    return `Invalid card in deck: ${invalidMatch[1]}`;
  }
  const copyMatch = reason.match(/^(.+)\s+超過上限\s+(\d+)\s+張$/);
  if (copyMatch) {
    return `${localizeCombatText(copyMatch[1], 'en')} exceeds max ${copyMatch[2]} copies.`;
  }
  return localizeCombatText(reason, 'en');
}

export function localizeDynamicBoss(params: {
  boss: GameState['boss'];
  mode: GameState['mode'];
  stage: StageNumber;
  locale: Locale;
  wave?: number;
  availabilityLabel?: string;
  dailyDateStr?: string;
  dailyModifier?: DailyModifierDef;
}): { name: string; signatureThreat: string; taunts: string[] } {
  const { boss, mode, stage, locale, wave, availabilityLabel, dailyDateStr, dailyModifier } =
    params;

  if (locale !== 'en') {
    return {
      name: boss.name,
      signatureThreat: boss.signatureThreat,
      taunts: boss.taunts,
    };
  }

  if (mode === 'CAMPAIGN') {
    const b = getLocalizedBoss(stage, 'en');
    return {
      name: b.name,
      signatureThreat: b.signatureThreat,
      taunts: b.taunts,
    };
  }

  if (mode === 'DAILY') {
    const rawSuffix = boss.name.replace(/^每日 P0\s*·\s*/, '');
    const titleEn = DAILY_BOSS_TITLES_EN[rawSuffix] ?? 'P0 Chaos Boss';
    const modEn = dailyModifier ? getLocalizedDailyModifier(dailyModifier, 'en') : null;
    return {
      name: `Daily P0 · ${titleEn}`,
      signatureThreat: modEn
        ? `Modifier: ${modEn.name} — ${modEn.description}`
        : 'Daily seeded multi-chapter incident',
      taunts: [
        `Welcome to the ${dailyDateStr ?? ''} Daily P0 Incident!`,
        `Today’s twist: ${modEn?.name ?? 'Chaos Mode'}. Good luck on-call!`,
        'Dare to paste today’s score into team Slack?',
      ],
    };
  }

  if (mode === 'CHAOS_REVERSAL') {
    return {
      name: `Ch. ${stage} Architect`,
      signatureThreat: 'T1→T5 Architecture Chain Defense (cap ×1.5)',
      taunts: [
        'My architecture chain is online—bring it on!',
        'Survive 12 turns and this Friday deploy ships clean!',
        'Rate-limits, caches, and multi-active HA are holding steady!',
      ],
    };
  }

  // ENDLESS mode
  const enName = ENDLESS_BOSS_NAMES_EN[boss.name] ?? `Wave ${wave ?? 1} Traffic Boss`;
  const w = wave ?? 1;
  return {
    name: enName,
    signatureThreat: `Endless Surge Lv.${w} (Target SLA ${availabilityLabel ?? '99%'})`,
    taunts: [
      `Wave ${w} incoming—can your startup survive?`,
      'Investors are staring at the dashboard. Zero downtime!',
      'Just survive this wave and IPO is next (maybe)!',
    ],
  };
}
