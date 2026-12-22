import { GAME_CONFIG } from '../types/game';

const TUTORIAL_KEY = 'friday_deploy_tutorial_completed_v1';
const TUTORIAL_REWARD_KEY = 'friday_deploy_tutorial_reward_claimed_v1';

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

export function loadTutorialCompleted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === '1';
  } catch {
    return false;
  }
}

export function setTutorialCompleted(completed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (completed) window.localStorage.setItem(TUTORIAL_KEY, '1');
    else window.localStorage.removeItem(TUTORIAL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadTutorialRewardClaimed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTORIAL_REWARD_KEY) === '1';
  } catch {
    return false;
  }
}

export function setTutorialRewardClaimed(claimed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (claimed) window.localStorage.setItem(TUTORIAL_REWARD_KEY, '1');
    else window.localStorage.removeItem(TUTORIAL_REWARD_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Marks the tutorial completed and awards the one-time $1,000 Project Bonus reward.
 * Subsequent calls NEVER grant duplicate bonus currency.
 */
export function claimTutorialReward(): { claimedNow: boolean; bonusAwarded: number } {
  setTutorialCompleted(true);
  if (loadTutorialRewardClaimed()) {
    return { claimedNow: false, bonusAwarded: 0 };
  }
  setTutorialRewardClaimed(true);
  return { claimedNow: true, bonusAwarded: GAME_CONFIG.TUTORIAL_REWARD_BONUS };
}

/**
 * Helper used for testing & state transitions: marks tutorial completed on skip or finish.
 */
export function completeOrSkipTutorial(): boolean {
  setTutorialCompleted(true);
  return true;
}

/**
 * Dynamic dwell time (ms) for BlueprintViewer optional Auto-Play mode.
 * Always at least 6.5s so players can comfortably read every narration.
 */
export function computeStoryStepDwellMs(text: string): number {
  return Math.max(6500, Math.min(9500, 4500 + text.length * 90));
}
