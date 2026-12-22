import React from 'react';
import { Check, Palette, Wallet, X } from 'lucide-react';
import { SHOP_THEME_ITEMS, ShopThemeId } from '../data/shop';
import { getLocalizedShopTheme } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { ShopState } from '../utils/shopProgress';

interface Props {
  bonusBalance: number;
  shop: ShopState;
  onSelectOrBuyTheme: (themeId: ShopThemeId) => void;
  onClose: () => void;
}

export const TrophyLabModal: React.FC<Props> = ({
  bonusBalance,
  shop,
  onSelectOrBuyTheme,
  onClose,
}) => {
  const { locale, t } = useI18n();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="trophy-lab-modal"
        role="dialog"
        aria-label={t('trophyLab.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="blueprint-header">
          <div className="blueprint-title-row">
            <Wallet size={20} color="#4ade80" />
            <span className="cr-title">{t('trophyLab.title')}</span>
          </div>
          <div className="lab-header-right">
            <span className="lab-balance-pill">
              ${bonusBalance.toLocaleString()} {t('common.bonus')}
            </span>
            <button className="cr-btn icon-btn" onClick={onClose} aria-label={t('common.close')}>
              <X size={15} />
            </button>
          </div>
        </div>

        <p className="lab-apex-moved-note">{t('trophyLab.apexMovedNote')}</p>

        <section className="lab-section">
          <h3 className="lab-sec-title">
            <Palette size={15} color="#38bdf8" /> {t('trophyLab.themesTab')}
          </h3>
          <div className="lab-grid">
            {SHOP_THEME_ITEMS.map((rawTheme) => {
              const theme = getLocalizedShopTheme(rawTheme, locale);
              const owned = shop.unlockedThemes.includes(theme.id);
              const active = shop.activeTheme === theme.id;
              const affordable = bonusBalance >= theme.price;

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
                        <Check size={13} /> {t('trophyLab.active')}
                      </>
                    ) : owned ? (
                      t('trophyLab.equip')
                    ) : (
                      <>
                        {t('trophyLab.buy')} ${theme.price.toLocaleString()}
                      </>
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
