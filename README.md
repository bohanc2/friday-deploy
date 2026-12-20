# Friday Deploy

**System Design Deckbuilder Game** — Survive 16 production disaster stages inspired by Alex Xu's *System Design Interview* (Vol. 1, Ch. 1–16) in a fast, high-feedback card battler.

**[Play Live Demo →](https://bohanc2.github.io/friday-deploy/)**

---

## Core Gameplay

- **Clash Royale-Style Two-Sided Battles** — Both you and the Chaos Engineer Boss have a hand, a Budget meter, and a 5-slot board. Select ready units to clash directly with enemy minions (respecting `Taunt`) or hit the Boss, complete with Hearthstone-style arc fan hands, 3-phase lunge/clash animations, and live combat previews.
- **Realistic Budget Coin Curve** — Starts at **2 Budget coins** on Turn 1 and grows strictly by **+1 per turn (up to 10)**. Card costs reflect real cloud/architecture overhead: lightweight algorithms (`Token Bucket`, `Sliding Window`, `Bloom Filter`) cost 1–2, middleware (`Redis`, `Kafka`, `API Gateway`) costs 3–4, and global infrastructure (`Cloudflare CDN`, `DB Sharding`, `Multi-DC`) costs 5–6.
- **Step 1 Requirement Clarification** — Before every match, pick between two authentic architectural trade-offs (e.g., *Vertical vs. Horizontal Scaling*, *CP vs. AP*, *301 vs. 302 Redirect*) that immediately shape your run's rules.
- **10 Architectural Synergies (Combos)** — Real component pairings trigger live bonuses (e.g., `Nginx LB` + `Stateless Web` discounts `Auto-Scaling`; `WebSocket` + `Heartbeat` heals SLA and blocks `Network Partition`; `Bloom Filter` + `Redis` mitigates crawler damage).
- **16-Stage Campaign & Interactive Blueprints** — Progress sequentially from Ch. 1 (*Scale from Zero to Millions*) through Ch. 16 (*The Learning Continues*) with `localStorage` persistence and trophies. Clearing each stage unlocks an interactive SVG **Chapter Architecture Blueprint**, and cards in **Deck & Intel** flip in 3D to show pain points, trade-offs, and real-world examples.
- **Fatigue & Scale Up** — Empty decks deal escalating fatigue damage (`5 → 10 → 15 → ...`) to SLA or Boss HP. From Turn 4 onward, spend **Scale Up** charges (`+2/+2` and refill cache shield) to protect key nodes.

## Tech Stack

- **React 18** + **TypeScript**
- **Vite 6** (configured with relative `base: './'` for GitHub Pages)
- **Custom CSS3** (3D jelly buttons, arc fan hand transforms, clash/slam/flip animations)
- **Lucide React** + **Simple Icons** (with built-in SVG fallbacks)
- **Web Audio API** (synthesized SFX with zero external audio assets)
- **Vitest** (unit tests for combat engine, synergies, fatigue, and deadlock regression)
- **GitHub Actions** (automated build & deploy to GitHub Pages)

## Local Development

```bash
# Install dependencies
npm install

# Start the local dev server
npm run dev

# Run unit tests
npm test

# Type-check and build for production
npm run build
```
