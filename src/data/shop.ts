export type ShopThemeId = 'default' | 'aws_dark' | 'matrix_green';

export interface ShopCardItem {
  templateId: string;
  price: number;
  tagline: string;
}

export interface ShopThemeItem {
  id: ShopThemeId;
  name: string;
  price: number;
  swatch: string;
  description: string;
}

export const SHOP_CARD_ITEMS: ShopCardItem[] = [
  {
    templateId: 'envoy_proxy',
    price: 60,
    tagline: 'Service Mesh 邊車代理 · T2 LB · 登場幫左右鄰居套護盾',
  },
  {
    templateId: 'google_spanner',
    price: 90,
    tagline: '全球強一致分散式 DB · T5 DB · 免疫網路分區與技術債',
  },
  {
    templateId: 'ebpf_cilium',
    price: 120,
    tagline: '核心層零開銷防護策略 · 消除敵方全體增益並穿透 4 傷',
  },
];

export const SHOP_THEME_ITEMS: ShopThemeItem[] = [
  {
    id: 'default',
    name: '深海藍圖戰場（預設）',
    price: 0,
    swatch: 'linear-gradient(135deg, #0f172a 0%, #38bdf8 100%)',
    description: '60-30-10 深海藍黑與青金藍圖美學。',
  },
  {
    id: 'aws_dark',
    name: 'AWS Console 暗黑模式',
    price: 40,
    swatch: 'linear-gradient(135deg, #161e2e 0%, #ff9900 100%)',
    description: '炭灰主控台底色搭配經典 AWS 橘色光框。',
  },
  {
    id: 'matrix_green',
    name: 'Matrix 終端機綠光模式',
    price: 40,
    swatch: 'linear-gradient(135deg, #020804 0%, #22c55e 100%)',
    description: '黑客帝國純黑底色與磷光綠終端機網格。',
  },
];
