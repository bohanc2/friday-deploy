import React from 'react';
import { Check, Lock, Palette, Sparkles, Trophy, X } from 'lucide-react';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { SHOP_CARD_ITEMS, SHOP_THEME_ITEMS, ShopThemeId } from '../data/shop';
import { ShopState, getAvailableTrophies } from '../utils/shopProgress';
import { CardArt } from './CardArt';

interface Props {
  totalTrophies: number;
  shop: ShopState;
  onBuyCard: (templateId: string) => void;
  onSelectOrBuyTheme: (themeId: ShopThemeId) => void;
  onClose: () => void;
}

export const TrophyLabModal: React.FC<Props> = ({
  totalTrophies,
  shop,
  onBuyCard,
  onSelectOrBuyTheme,
  onClose,
}) => {
  const balance = getAvailableTrophies(totalTrophies, shop);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="trophy-lab-modal"
        role="dialog"
        aria-label="架構師商店 Trophy Lab"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="blueprint-header">
          <div className="blueprint-title-row">
            <Trophy size={20} color="#facc15" />
            <span className="cr-title">架構師商店 · Trophy Lab</span>
          </div>
          <div className="lab-header-right">
            <span className="lab-balance-pill">
              可用 🏆 {balance}
              <small>（總獎盃 {totalTrophies}）</small>
            </span>
            <button className="cr-btn icon-btn" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        <section className="lab-section">
          <h3 className="lab-sec-title">
            <Sparkles size={15} color="#facc15" /> 傳說級架構卡（解鎖後可加入自訂牌組）
          </h3>
          <div className="lab-grid">
            {SHOP_CARD_ITEMS.map((item) => {
              const card = PLAYER_CARD_CATALOG[item.templateId];
              if (!card) return null;
              const owned = shop.unlockedCardIds.includes(item.templateId);
              const affordable = balance >= item.price;

              return (
                <div
                  key={item.templateId}
                  className={`lab-item-card ${owned ? 'owned' : ''}`}
                >
                  <div className="lab-art-thumb">
                    <CardArt card={card} size={26} />
                  </div>
                  <div className="lab-item-info">
                    <div className="lab-item-name">
                      {card.name}
                      <span className="lab-cost-chip">{card.cost} 金幣</span>
                    </div>
                    <div className="lab-item-desc">{item.tagline}</div>
                  </div>
                  <button
                    className={`cr-btn lab-buy-btn ${
                      owned ? 'is-owned' : affordable ? 'can-buy' : 'cant-buy'
                    }`}
                    disabled={owned || !affordable}
                    onClick={() => onBuyCard(item.templateId)}
                  >
                    {owned ? (
                      <>
                        <Check size={13} /> 已擁有
                      </>
                    ) : !affordable ? (
                      <>
                        <Lock size={12} /> 🏆 {item.price}
                      </>
                    ) : (
                      <>兌換 🏆 {item.price}</>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lab-section">
          <h3 className="lab-sec-title">
            <Palette size={15} color="#38bdf8" /> 戰場外觀主題
          </h3>
          <div className="lab-grid">
            {SHOP_THEME_ITEMS.map((theme) => {
              const owned = shop.unlockedThemes.includes(theme.id);
              const active = shop.activeTheme === theme.id;
              const affordable = balance >= theme.price;

              return (
                <div
                  key={theme.id}
                  className={`lab-item-card ${active ? 'active-theme' : ''}`}
                >
                  <div
                    className="lab-theme-swatch"
                    style={{ background: theme.swatch }}
                  />
                  <div className="lab-item-info">
                    <div className="lab-item-name">{theme.name}</div>
                    <div className="lab-item-desc">{theme.description}</div>
                  </div>
                  <button
                    className={`cr-btn lab-buy-btn ${
                      active
                        ? 'is-owned'
                        : owned || affordable
                          ? 'can-buy'
                          : 'cant-buy'
                    }`}
                    disabled={!owned && !affordable}
                    onClick={() => onSelectOrBuyTheme(theme.id)}
                  >
                    {active ? (
                      <>
                        <Check size={13} /> 使用中
                      </>
                    ) : owned ? (
                      '套用'
                    ) : (
                      <>解鎖 🏆 {theme.price}</>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
