import { SHOP_CARD_ITEMS, SHOP_THEME_ITEMS, ShopThemeId } from '../data/shop';

const STORAGE_KEY = 'friday_deploy_shop_v1';

export interface ShopState {
  spentTrophies: number;
  unlockedCardIds: string[];
  unlockedThemes: ShopThemeId[];
  activeTheme: ShopThemeId;
}

export function getDefaultShopState(): ShopState {
  return {
    spentTrophies: 0,
    unlockedCardIds: [],
    unlockedThemes: ['default'],
    activeTheme: 'default',
  };
}

export function loadShopState(): ShopState {
  if (typeof window === 'undefined') return getDefaultShopState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultShopState();
    const parsed = JSON.parse(raw) as Partial<ShopState>;
    const unlockedThemes: ShopThemeId[] = Array.isArray(parsed.unlockedThemes)
      ? Array.from(new Set(['default', ...parsed.unlockedThemes])) as ShopThemeId[]
      : ['default'];
    const activeTheme: ShopThemeId =
      parsed.activeTheme && unlockedThemes.includes(parsed.activeTheme)
        ? parsed.activeTheme
        : 'default';
    return {
      spentTrophies: Math.max(0, Number(parsed.spentTrophies) || 0),
      unlockedCardIds: Array.isArray(parsed.unlockedCardIds)
        ? Array.from(new Set(parsed.unlockedCardIds.filter((x): x is string => typeof x === 'string')))
        : [],
      unlockedThemes,
      activeTheme,
    };
  } catch {
    return getDefaultShopState();
  }
}

export function saveShopState(shop: ShopState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shop));
  } catch {
    // ignore storage errors
  }
}

export function getAvailableTrophies(
  totalTrophies: number,
  shop: ShopState
): number {
  return Math.max(0, totalTrophies - shop.spentTrophies);
}

export function purchaseShopCard(
  shop: ShopState,
  totalTrophies: number,
  templateId: string
): ShopState {
  const item = SHOP_CARD_ITEMS.find((i) => i.templateId === templateId);
  if (!item) return shop;
  if (shop.unlockedCardIds.includes(templateId)) return shop;
  if (getAvailableTrophies(totalTrophies, shop) < item.price) return shop;

  const updated: ShopState = {
    ...shop,
    spentTrophies: shop.spentTrophies + item.price,
    unlockedCardIds: [...shop.unlockedCardIds, templateId],
  };
  saveShopState(updated);
  return updated;
}

export function purchaseOrSelectTheme(
  shop: ShopState,
  totalTrophies: number,
  themeId: ShopThemeId
): ShopState {
  if (shop.unlockedThemes.includes(themeId)) {
    const updated: ShopState = { ...shop, activeTheme: themeId };
    saveShopState(updated);
    return updated;
  }
  const item = SHOP_THEME_ITEMS.find((t) => t.id === themeId);
  if (!item) return shop;
  if (getAvailableTrophies(totalTrophies, shop) < item.price) return shop;

  const updated: ShopState = {
    ...shop,
    spentTrophies: shop.spentTrophies + item.price,
    unlockedThemes: [...shop.unlockedThemes, themeId],
    activeTheme: themeId,
  };
  saveShopState(updated);
  return updated;
}
