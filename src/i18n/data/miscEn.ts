import type { AchievementId } from '../../data/achievements';
import type { RelicId } from '../../types/game';
import type { ShopThemeId } from '../../data/shop';

export const ACHIEVEMENTS_EN: Record<
  AchievementId,
  { title: string; hint: string; howUnlocked: string; realWorldEvent: string }
> = {
  five_nines: {
    title: 'Five Nines Miracle',
    hint: 'Clear a run without losing a single point of SLA…',
    howUnlocked: 'Win any stage at full SLA (100%).',
    realWorldEvent: 'Achieved 99.999% uptime (<5 min downtime/year)—on-call can finally sleep tonight.',
  },
  friday_survivor: {
    title: 'Friday 5 PM Survivor',
    hint: 'Come back from the brink after your emergency fuse blows…',
    howUnlocked: 'Trigger Circuit Breaker (<15 SLA) and still win the match.',
    realWorldEvent: 'Shed load during a P0 meltdown and held the last line through weekend traffic.',
  },
  stack_overflow_2013: {
    title: 'Monolith Legend (Stack Overflow 2013)',
    hint: 'Keep Stage 1 tiny and scale vertically instead…',
    howUnlocked: 'Win Stage 1 with ≤2 nodes ever on board simultaneously after using Scale Up.',
    realWorldEvent: 'Salute to Stack Overflow serving tens of millions on a handful of beefy SQL Servers.',
  },
  scaling_memcache: {
    title: 'Scaling Memcache Engineer',
    hint: 'Assemble the Edge + LB + Cache triad together…',
    howUnlocked: 'Have Nginx LB, Redis, and Cloudflare CDN on board simultaneously.',
    realWorldEvent: 'Recreated Facebook’s layered cache edge, deflecting 99% of reads from the DB.',
  },
  ship_now_fix_later: {
    title: 'Ship Now, Fix Later',
    hint: 'Swallow heavy replication lag debt and still ship a win…',
    howUnlocked: 'Take over 12 SLA damage from Tech Debt (Debt) and still win.',
    realWorldEvent: 'Shipped fast despite painful lag and debt—ugly, yes, but the startup survived.',
  },
  zero_downtime_rebalance: {
    title: 'Zero-Downtime Rebalance',
    hint: 'Pair the hash ring with Virtual Nodes before a node dies…',
    howUnlocked: 'Survive Node Rehashing while Consistent Hashing & Virtual Nodes are active.',
    realWorldEvent: 'Like Discord & Cassandra dynamically rebalancing clusters with zero cache avalanche.',
  },
  ticketmaster_survivor: {
    title: 'Ticketmaster Survivor',
    hint: 'Neutralize a superstar hotkey in Ch. 11 using hybrid fanout…',
    howUnlocked: 'In Stage 11, run both Fanout-on-Write & Read and defeat a Celebrity Hotkey.',
    realWorldEvent: 'Defused Taylor-Swift-scale ticket storms with hybrid push/pull architecture.',
  },
  thundering_herd_tamer: {
    title: 'Thundering Herd Tamer',
    hint: 'Survive an enemy AoE stampede with ≥2 nodes untouched…',
    howUnlocked: 'After Thundering Herd AoE, keep ≥2 player nodes alive with zero deaths.',
    realWorldEvent: 'Cache shields and buffering absorbed an entire flash-sale stampede cleanly.',
  },
  defense_in_depth: {
    title: 'Defense in Depth',
    hint: 'Pair API Gateway with Sliding Window vs an Edge Spike…',
    howUnlocked: 'Block an Edge Spike while API Gateway and Sliding Window Log are active.',
    realWorldEvent: 'Like Cloudflare & Stripe stopping boundary bursts right at the edge gateway.',
  },
  finops_master: {
    title: 'FinOps Master',
    hint: 'Save unspent Budget to trigger Auto-Scaling multiple times…',
    howUnlocked: 'Trigger Auto-Scaling unspent-Budget buffs ≥3 times and win.',
    realWorldEvent: 'Avoided over-provisioning and slashed cloud spend with elastic auto-scaling.',
  },
};

export const RELICS_EN: Record<RelicId, { name: string; description: string }> = {
  aws_free_tier: {
    name: 'AWS Free Tier',
    description: '+1 extra Budget coin on Turn 1 of every wave.',
  },
  senior_dba: {
    name: 'Senior DBA',
    description: 'All DATABASE nodes gain +2 DEF.',
  },
  pagerduty_alerts: {
    name: 'PagerDuty Alerts',
    description: 'Reduce Fatigue and Tech Debt damage by 2.',
  },
  chaos_engineering: {
    name: 'Chaos GameDay',
    description: 'Draw 1 extra card at the start of every wave.',
  },
  cdn_edge_shield: {
    name: 'Edge Shield Net',
    description: 'Every deployed node starts with 1 Cache Shield.',
  },
  finops_discount: {
    name: 'FinOps Reserved Plan',
    description: 'Cards costing ≥4 cost 1 less Budget coin.',
  },
};

export const DAILY_MODIFIERS_EN: Record<
  string,
  { name: string; badgeLabel: string; description: string }
> = {
  CLOUD_PRICE_HIKE: {
    name: 'Cloud Price Hike',
    badgeLabel: 'Cloud +1 Cost',
    description: 'All cards with cost ≥ 4 cost +1 extra Budget.',
  },
  DOUBLE_11_SPIKE: {
    name: 'Flash-Sale Day',
    badgeLabel: 'Flash Sale',
    description: 'Boss starts with 1 extra Thundering Herd in hand!',
  },
  FLAKY_NETWORK: {
    name: 'Flaky Cross-Region Net',
    badgeLabel: 'Flaky Net (T3)',
    description: 'Every 3 turns, isolate your highest-ATK node for 1 turn.',
  },
  SLO_CRUNCH: {
    name: 'Tight SLO Crunch',
    badgeLabel: 'SLA Cap (+1 Coin)',
    description: 'Start with tighter SLA pressure but +1 Budget on Turn 1.',
  },
  DDOS_MONDAY: {
    name: 'DDoS Monday',
    badgeLabel: 'Boss +1 Budget',
    description: 'Boss starts with +1 extra Budget for faster pressure!',
  },
};

export const SHOP_CARDS_EN: Record<string, string> = {
  envoy_proxy: 'Service Mesh sidecar · T2 LB · Shields adjacent nodes on deploy',
  google_spanner: 'Global strong-consistency DB · T5 DB · Immune to partition & Debt',
  ebpf_cilium: 'Kernel-level zero-overhead defense · Strips buffs & deals 4 piercing',
};

export const SHOP_THEMES_EN: Record<ShopThemeId, { name: string; description: string }> = {
  default: {
    name: 'Deep Navy Blueprint (Default)',
    description: 'Calm 60-30-10 navy & cyan-gold blueprint aesthetic.',
  },
  aws_dark: {
    name: 'AWS Console Dark',
    description: 'Charcoal console slate with classic AWS amber glow.',
  },
  matrix_green: {
    name: 'Matrix Terminal Green',
    description: 'Obsidian black terminal with phosphor green grid lines.',
  },
};
