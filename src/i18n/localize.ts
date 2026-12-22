import { BOSS_CATALOG, STAGE_BRIEFINGS, type BossDef } from '../data/bosses';
import { CHAPTER_BLUEPRINTS, CARD_KNOWLEDGE, STAGE_SPEC_DECISIONS, SYNERGY_DEFS } from '../data/learning';
import type {
  CardDef,
  CardInstance,
  CardKnowledge,
  ChapterBlueprint,
  DailyModifierDef,
  RelicDef,
  StageBriefingInfo,
  StageNumber,
  StageSpecDecision,
  SynergyDef,
} from '../types/game';
import type { AchievementDef } from '../data/achievements';
import type { ShopCardItem, ShopThemeItem } from '../data/shop';
import type { Locale } from './types';
import { CARDS_EN } from './data/cardsEn';
import { BOSSES_EN } from './data/bossesEn';
import { CARD_KNOWLEDGE_EN, STAGE_SPEC_DECISIONS_EN, SYNERGY_DEFS_EN } from './data/learningEn';
import { BLUEPRINTS_EN } from './data/blueprintsEn';
import { ACHIEVEMENTS_EN, DAILY_MODIFIERS_EN, RELICS_EN, SHOP_CARDS_EN, SHOP_THEMES_EN } from './data/miscEn';

export function getLocalizedCardName(
  card: Pick<CardDef, 'templateId' | 'name'>,
  locale: Locale
): string {
  if (locale === 'en') return CARDS_EN[card.templateId]?.name ?? card.name;
  return card.name;
}

export function getLocalizedCardHint(
  card: Pick<CardDef, 'templateId' | 'shortHint'>,
  locale: Locale
): string {
  if (locale === 'en') return CARDS_EN[card.templateId]?.shortHint ?? card.shortHint;
  return card.shortHint;
}

export function getLocalizedCardTaunt(
  card: Pick<CardDef, 'templateId' | 'tauntLine'>,
  locale: Locale
): string | undefined {
  if (locale === 'en') return CARDS_EN[card.templateId]?.tauntLine ?? card.tauntLine;
  return card.tauntLine;
}

export function localizeCardInstance(
  card: CardInstance,
  locale: Locale
): CardInstance {
  if (locale !== 'en') return card;
  const ov = CARDS_EN[card.templateId];
  if (!ov) return card;
  return {
    ...card,
    name: ov.name ?? card.name,
    shortHint: ov.shortHint,
    tauntLine: ov.tauntLine ?? card.tauntLine,
  };
}

export function getLocalizedBoss(stage: StageNumber, locale: Locale): BossDef {
  const base = BOSS_CATALOG[stage];
  if (locale !== 'en') return base;
  const ov = BOSSES_EN[stage];
  return {
    ...base,
    name: ov.name,
    signatureThreat: ov.signatureThreat,
    taunts: ov.taunts,
  };
}

export function getLocalizedBriefing(
  stage: StageNumber,
  locale: Locale
): StageBriefingInfo {
  const base = STAGE_BRIEFINGS.find((b) => b.stage === stage) ?? STAGE_BRIEFINGS[0];
  if (locale !== 'en') return base;
  const ov = BOSSES_EN[stage];
  return {
    ...base,
    shortTitle: ov.shortTitle,
    bossSignature: ov.bossSignature,
    reviewWin: ov.reviewWin,
    reviewLoss: ov.reviewLoss,
  };
}

export function getLocalizedKnowledge(
  templateId: string,
  locale: Locale
): CardKnowledge {
  if (locale === 'en' && CARD_KNOWLEDGE_EN[templateId]) {
    return CARD_KNOWLEDGE_EN[templateId];
  }
  return CARD_KNOWLEDGE[templateId];
}

export function getLocalizedSpecDecision(
  stage: StageNumber,
  locale: Locale
): StageSpecDecision {
  const base = STAGE_SPEC_DECISIONS[stage];
  if (locale !== 'en') return base;
  const ov = STAGE_SPEC_DECISIONS_EN[stage];
  return {
    ...base,
    prompt: ov.prompt,
    options: [
      { ...base.options[0], ...(ov.options[base.options[0].id] ?? {}) },
      { ...base.options[1], ...(ov.options[base.options[1].id] ?? {}) },
      { ...base.options[2], ...(ov.options[base.options[2].id] ?? {}) },
    ],
  };
}

export function getLocalizedSynergies(locale: Locale): SynergyDef[] {
  if (locale !== 'en') return SYNERGY_DEFS;
  return SYNERGY_DEFS.map((syn) => {
    const ov = SYNERGY_DEFS_EN[syn.id];
    return ov ? { ...syn, name: ov.name, effectSummary: ov.effectSummary } : syn;
  });
}

export function getLocalizedBlueprint(
  stage: StageNumber,
  locale: Locale
): ChapterBlueprint {
  const base = CHAPTER_BLUEPRINTS[stage];
  if (locale !== 'en') return base;
  const ov = BLUEPRINTS_EN[stage];
  return {
    ...base,
    nodes: base.nodes.map((n) => ({
      ...n,
      label: ov.nodeLabels?.[n.id] ?? n.label,
      role: ov.nodeRoles[n.id] ?? n.role,
    })),
    edges: base.edges.map((e) => ({
      ...e,
      label: ov.edgeLabels?.[`${e.from}->${e.to}`] ?? e.label,
    })),
    story: base.story
      ? {
          incident: {
            ...base.story.incident,
            ...ov.story.incident,
          },
          resolutionSteps: base.story.resolutionSteps.map((st, idx) => ({
            ...st,
            ...(ov.story.resolutionSteps[idx] ?? {}),
          })),
          aftermath: {
            ...base.story.aftermath,
            ...ov.story.aftermath,
          },
        }
      : undefined,
  };
}

export function getLocalizedAchievement(
  ach: AchievementDef,
  locale: Locale
): AchievementDef {
  if (locale !== 'en') return ach;
  const ov = ACHIEVEMENTS_EN[ach.id];
  return ov ? { ...ach, ...ov } : ach;
}

export function getLocalizedRelic(relic: RelicDef, locale: Locale): RelicDef {
  if (locale !== 'en') return relic;
  const ov = RELICS_EN[relic.id];
  return ov ? { ...relic, ...ov } : relic;
}

export function getLocalizedDailyModifier(
  mod: DailyModifierDef,
  locale: Locale
): DailyModifierDef {
  if (locale !== 'en') return mod;
  const ov = DAILY_MODIFIERS_EN[mod.id];
  return ov ? { ...mod, ...ov } : mod;
}

export function getLocalizedShopCardTagline(
  item: ShopCardItem,
  locale: Locale
): string {
  if (locale === 'en') return SHOP_CARDS_EN[item.templateId] ?? item.tagline;
  return item.tagline;
}

export function getLocalizedShopTheme(
  item: ShopThemeItem,
  locale: Locale
): ShopThemeItem {
  if (locale !== 'en') return item;
  const ov = SHOP_THEMES_EN[item.id];
  return ov ? { ...item, ...ov } : item;
}
