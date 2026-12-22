# Friday Deploy

**System Design CCG & Deckbuilder** — Survive 16 production disaster stages inspired by Alex Xu's *System Design Interview* (Vol. 1, Ch. 1–16) in a fast, high-feedback card battler with pack opening, archetypes, and Red Team reversals.

**[Play Live Demo →](https://bohanc2.github.io/friday-deploy/)** *(Recommended on desktop browsers)*

---

## Core Gameplay

- **Fixed 5-Slot Two-Sided Battles** — Both you and the enemy share a hand, a Budget meter, and a fixed 5-slot board. Choose the exact slot (1–5) when deploying nodes; destroyed units leave their slot empty without shifting neighbors, enabling deliberate left-to-right **Architecture Chains (`T1 → T5`)** and live combat previews with `Taunt` targeting.
- **Realistic Budget Curve & Scale Up** — Start at **2 Budget** on Turn 1 and gain **+1 per turn (up to 10)**. Card costs reflect infrastructure overhead: lightweight algorithms (`Token Bucket`, `Bloom Filter`) cost 1–2, middleware (`Redis`, `Kafka`, `API Gateway`) costs 3–4, and global facilities (`Cloudflare CDN`, `Sharded DB`, `Multi-DC`) cost 5–7. From Turn 4 onward, spend **Scale Up** once per turn to buff and re-shield key nodes.
- **Blind Step 1 Requirement Clarification** — Before campaign battles, choose from **3 architectural options** with hidden stat effects (each stage has at least one sound practice and realistic anti-patterns). Picking one reveals the trade-off, buff/penalty, and why it works or fails in production.
- **5 System Design Archetypes & Combos** — Beyond component synergies, build around 5 real-world strategies (**Edge Cache**, **Async Peak-Shaving**, **Cloud-Native Scaling**, **Multi-DC HA**, **Sharded Storage**). Each requires all 5 signature cards in your 20-card deck to activate (overlapping cards allowed, up to 2 archetypes active at once), with bonus strength scaling modestly by rarity weight.
- **Chaos Reversal (Red Team Mode)** — Clearing any stage from **Stage 8 to 16** unlocks its asymmetric reversal challenge. Play as the Chaos Engineer against an AI System Architect using **fixed 20-vs-20 decks** and a **12-turn limit**.
- **99.999% SLA Pledge, Endless IPO & Daily P0** — Sign optional five-nines wagers in campaign matches to double stage Bonus payouts (or take `$0` overtime pay and a P0 Incident Report on defeat). Clearing Stage 3 unlocks **Daily P0** and **Endless IPO** modes.

## Collection, Economy & Gacha

- **57 Cards Across 4 Rarity Tiers** — Organized in a bottom-heavy pyramid: **Basic (25)**, **Plus (17)**, **Prime (11)**, and **Apex (4)**. All player cards share a unified dark card frame with original tech logos and rarity-coded outer glows (`#E2E8F0` / `#38BDF8` / `#C084FC` / `#FBBF24`).
- **Bonus (`$`) & Code Shards** — Campaign clears earn Bonus (`$1,000` first clear, `$300` repeat, `+$500` first S-grade) with `$150` **Overtime Pay** on standard defeats; Chaos Reversal grants `$600` first clear / `$150` repeat. Spend Bonus on battlefield themes in the Architect Theme Store or on card packs.
- **Gacha Packs & Pity System** — Single pull (`$100`) or 10-pull (`$1,000`) with rates of **85% Basic / 10% Plus / 4.5% Prime / 0.5% Apex**. Every 10-pull guarantees at least one **Prime+** card (`99.5% Prime / 0.5% Apex` on the guarantee slot), with a **50-pull hard pity** for Apex. Includes package-download opening VFX tinted by the pull's highest rarity, manual sequential card flipping, and a persistent pull history log.
- **Hearthstone-Style Deckbuilder & Crafting** — Build 20-card decks (up to 2 copies per card) from a uniform vertical card grid with archetype completion tracking and missing-card shortcuts. Disenchant duplicates (individually or one-click excess) into **Code Shards** and craft missing cards directly (Basic `5/20`, Plus `20/80`, Prime `80/320`, Apex `300/1,200`).
- **Two-Phase Onboarding** — First-time players complete a guided combat tutorial (`+$1,000`) followed by a gacha and deckbuilding walkthrough (`+$1,000`), funding their first packs and deck upgrades immediately.

## Audio, Localization & Polish

- **Dynamic Procedural BGM & SFX** — Zero-asset Web Audio API engine with a calm ambient lobby track, an epic orchestral-style combat track (with a high-tension layer under low SLA / five-nines pledges), smooth fade transitions, loudness normalization (`DynamicsCompressorNode`), and independent **Master / SFX / BGM** sliders.
- **Bilingual Support (i18n)** — Defaults to **English (`en`)** with instant switching to **Traditional Chinese (`zh-TW`)** across UI strings, cards, blueprints, combat logs, and modals.
- **3s Transition Loader & Interactive Blueprints** — Major screen transitions feature a running-engineer SVG loader rotating through **16 high-frequency system design interview takeaways** (Ch. 1–16). Each cleared stage also unlocks a step-by-step SVG **Chapter Architecture Blueprint**, and combat keeps a streamlined top bar with a confirmed **Abort** action (no rewards on forfeit).

## Tech Stack

- **React 18** + **TypeScript**
- **Vite 6** (relative `base: './'` for GitHub Pages)
- **Custom CSS3** (unified card frames, rarity glows, 3D jelly buttons, arc fan hands, clash/flip/download animations)
- **Lightweight TypeScript i18n Context** (`en` / `zh-TW` with zero runtime i18n library overhead)
- **Lucide React** + **Simple Icons** (with built-in SVG fallbacks)
- **Web Audio API** (procedural BGM, dynamic tension layers, and synthesized SFX)
- **Vitest** (unit tests covering combat, fixed slots, gacha/pity, shards, archetypes, Chaos Reversal, tutorial rewards, and i18n parity)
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
