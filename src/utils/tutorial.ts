import { GAME_CONFIG } from '../types/game';

const TUTORIAL_KEY = 'friday_deploy_tutorial_completed_v1';
const TUTORIAL_REWARD_KEY = 'friday_deploy_tutorial_reward_claimed_v1';
const TUTORIAL_PHASE1_DONE_KEY = 'friday_deploy_tutorial_phase1_done_v1';
const TUTORIAL_PHASE2_DONE_KEY = 'friday_deploy_tutorial_phase2_done_v1';
const TUTORIAL_PHASE1_REWARD_KEY = 'friday_deploy_tutorial_phase1_reward_claimed_v1';
const TUTORIAL_PHASE2_REWARD_KEY = 'friday_deploy_tutorial_phase2_reward_claimed_v1';

export type TutorialPhase2Step = 'PROMPT_GACHA' | 'PROMPT_INTEL' | 'DECK_GUIDE';

export interface OnboardingStepDef {
  id: string;
  title: string;
  body: string;
  /** CSS selectors of elements to highlight inside the spotlight mask */
  selectors: string[];
  preferredSide: 'top' | 'bottom' | 'right' | 'center';
}

export const ONBOARDING_STEPS: OnboardingStepDef[] = [
  {
    id: 'sla_and_boss',
    title: 'SLA 可用性與 Boss 血量',
    body: '左下方 SLA 代表你的系統可用性，歸零就會宕機敗北。目標是守住防線並把上方 Boss 血量打空！',
    selectors: ['.sla-badge', '.boss-hero-anchor'],
    preferredSide: 'center',
  },
  {
    id: 'budget',
    title: 'Budget 預算金幣',
    body: '每回合會自動補充並提高上限（從 2 金幣起跳，最高 10）。打出卡牌會消耗左上角標示的金幣。',
    selectors: ['.budget-bar-wrap'],
    preferredSide: 'top',
  },
  {
    id: 'cards',
    title: '節點卡 (Node) 與策略卡 (Strategy)',
    body: '「節點卡」會部署到場上扛傷與反擊輸出。「策略卡」則是打出後直接生效的演算法或限流技能！',
    selectors: ['.fan-hand-stage'],
    preferredSide: 'top',
  },
  {
    id: 'board_combat',
    title: '部署與指定攻擊',
    body: '點擊手牌即可部署到下方空位（左→右可串接架構鏈）。下回合節點亮起綠/青框時，點它再點敵方目標即可攻擊！',
    selectors: ['.player-board'],
    preferredSide: 'top',
  },
  {
    id: 'intel_and_history',
    title: '知識卡背與歷史紀錄條',
    body: '點開組牌情報頁點擊卡牌可翻面看真實業界事故案例。左側歷史條會記錄每回合攻防，滑鼠移過即可回看！',
    selectors: ['.history-bar', '.player-deck-spot'],
    preferredSide: 'right',
  },
];

function readFlag(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string, val: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (val) window.localStorage.setItem(key, '1');
    else window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function loadTutorialPhase1Done(): boolean {
  return readFlag(TUTORIAL_PHASE1_DONE_KEY) || readFlag(TUTORIAL_KEY);
}

export function setTutorialPhase1Done(done: boolean): void {
  writeFlag(TUTORIAL_PHASE1_DONE_KEY, done);
  writeFlag(TUTORIAL_KEY, done);
}

export function loadTutorialPhase2Done(): boolean {
  return readFlag(TUTORIAL_PHASE2_DONE_KEY);
}

export function setTutorialPhase2Done(done: boolean): void {
  writeFlag(TUTORIAL_PHASE2_DONE_KEY, done);
}

export function loadTutorialCompleted(): boolean {
  return loadTutorialPhase1Done();
}

export function setTutorialCompleted(completed: boolean): void {
  setTutorialPhase1Done(completed);
}

export function loadTutorialRewardClaimed(): boolean {
  return readFlag(TUTORIAL_PHASE1_REWARD_KEY) || readFlag(TUTORIAL_REWARD_KEY);
}

export function setTutorialRewardClaimed(claimed: boolean): void {
  writeFlag(TUTORIAL_PHASE1_REWARD_KEY, claimed);
  writeFlag(TUTORIAL_REWARD_KEY, claimed);
}

export function loadTutorialPhase2RewardClaimed(): boolean {
  return readFlag(TUTORIAL_PHASE2_REWARD_KEY);
}

/**
 * Completes Phase 1 (Combat Basics) and awards $1,000 strictly once.
 */
export function claimTutorialPhase1Reward(): { claimedNow: boolean; bonusAwarded: number } {
  setTutorialPhase1Done(true);
  if (loadTutorialRewardClaimed()) {
    return { claimedNow: false, bonusAwarded: 0 };
  }
  setTutorialRewardClaimed(true);
  return { claimedNow: true, bonusAwarded: GAME_CONFIG.TUTORIAL_REWARD_BONUS };
}

/**
 * Completes Phase 2 (Gacha & Deck Building Hands-on) and awards $1,000 strictly once.
 */
export function claimTutorialPhase2Reward(): { claimedNow: boolean; bonusAwarded: number } {
  setTutorialPhase2Done(true);
  if (loadTutorialPhase2RewardClaimed()) {
    return { claimedNow: false, bonusAwarded: 0 };
  }
  writeFlag(TUTORIAL_PHASE2_REWARD_KEY, true);
  return { claimedNow: true, bonusAwarded: GAME_CONFIG.TUTORIAL_REWARD_BONUS };
}

/**
 * Backward-compatible alias for Phase 1 reward claim.
 */
export function claimTutorialReward(): { claimedNow: boolean; bonusAwarded: number } {
  return claimTutorialPhase1Reward();
}

/**
 * Helper used for testing & state transitions: marks Phase 1 tutorial completed on skip or finish.
 */
export function completeOrSkipTutorial(): boolean {
  setTutorialPhase1Done(true);
  return true;
}

/**
 * Dynamic dwell time (ms) for BlueprintViewer optional Auto-Play mode.
 * Always at least 6.5s so players can comfortably read every narration.
 */
export function computeStoryStepDwellMs(text: string): number {
  return Math.max(6500, Math.min(9500, 4500 + text.length * 90));
}
