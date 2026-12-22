export const LOADING_QUOTE_STORAGE_KEY = 'friday_deploy_last_loading_quote_v1';

export interface LoadingQuote {
  chapterNum: number;
  chapterLabel: string;
  en: string;
  zhTW: string;
}

/**
 * 16 high-signal system design quotes aligned 1:1 with Ch. 1–16 chapter titles in src/data/bosses.ts.
 */
export const LOADING_QUOTES: readonly LoadingQuote[] = [
  {
    chapterNum: 1,
    chapterLabel: 'Ch. 1 · Scale from Zero to Millions',
    en: "Keep servers stateless so adding machines doesn't break active logins.",
    zhTW: '「伺服器保持無狀態，流量來了才能隨時加機器。」',
  },
  {
    chapterNum: 2,
    chapterLabel: 'Ch. 2 · Back-of-the-Envelope Estimation',
    en: 'Round a day to 100,000 seconds—divide daily requests for average QPS.',
    zhTW: '「一天抓十萬秒，日流量除以十萬就是平均 QPS。」',
  },
  {
    chapterNum: 3,
    chapterLabel: 'Ch. 3 · Framework for Interviews',
    en: 'Ask the read-write ratio before choosing caching or sharding.',
    zhTW: '「先問清讀寫比例，再決定要加快取還是拆資料庫。」',
  },
  {
    chapterNum: 4,
    chapterLabel: 'Ch. 4 · Design a Rate Limiter',
    en: 'Rate limit at the edge and reject excess traffic with HTTP 429.',
    zhTW: '「限流擋在最外層，超額直接回 429。」',
  },
  {
    chapterNum: 5,
    chapterLabel: 'Ch. 5 · Design Consistent Hashing',
    en: 'Consistent hashing limits data moves; virtual nodes keep load even.',
    zhTW: '「一致性雜湊減少資料搬移，加虛擬節點避免冷熱不均。」',
  },
  {
    chapterNum: 6,
    chapterLabel: 'Ch. 6 · Design a Key-Value Store',
    en: 'When W + R > N, every read overlaps with the latest write.',
    zhTW: '「只要 W + R > N，讀取就會碰到最新寫入的節點。」',
  },
  {
    chapterNum: 7,
    chapterLabel: 'Ch. 7 · Unique ID Generator',
    en: 'Put time first in IDs—sorted keys keep database indexes fast.',
    zhTW: '「ID 前面放時間戳，排序和資料庫索引才會快。」',
  },
  {
    chapterNum: 8,
    chapterLabel: 'Ch. 8 · Design a URL Shortener',
    en: 'Use 301 to save server load, or 302 to track every click.',
    zhTW: '「301 幫你省流量，302 才能精準統計點擊數。」',
  },
  {
    chapterNum: 9,
    chapterLabel: 'Ch. 9 · Design a Web Crawler',
    en: "Throttle requests per domain so your crawler doesn't look like an attack.",
    zhTW: '「對同一個網域限速，別讓爬蟲打掛別人。」',
  },
  {
    chapterNum: 10,
    chapterLabel: 'Ch. 10 · Notification System',
    en: 'Network calls fail—pair retry queues with duplicate protection.',
    zhTW: '「網路遲早會斷，通知除了重試佇列，還得防重複發送。」',
  },
  {
    chapterNum: 11,
    chapterLabel: 'Ch. 11 · News Feed System',
    en: 'Push posts to regular followers; pull them for celebrity accounts.',
    zhTW: '「一般人發文主動推給粉絲，百萬網紅改成等粉絲來拉。」',
  },
  {
    chapterNum: 12,
    chapterLabel: 'Ch. 12 · Design a Chat System',
    en: 'Server clocks drift—order chat messages by sequence ID, not time.',
    zhTW: '「各台伺服器時間會飄，對話順序要靠統一序號排。」',
  },
  {
    chapterNum: 13,
    chapterLabel: 'Ch. 13 · Search Autocomplete',
    en: 'Cache top-K results per prefix so autocomplete stays instant.',
    zhTW: '「每個搜尋前綴預存 Top-K，邊打字邊補全才能秒回。」',
  },
  {
    chapterNum: 14,
    chapterLabel: 'Ch. 14 · Design YouTube',
    en: 'Split video into chunks on a CDN to adapt smoothly to slow Wi-Fi.',
    zhTW: '「影片切小段放 CDN，網速變慢就自動降畫質。」',
  },
  {
    chapterNum: 15,
    chapterLabel: 'Ch. 15 · Design Google Drive',
    en: 'Slice large files into blocks and sync only what changed.',
    zhTW: '「大檔案切塊同步，每次只上傳有變動的那幾塊。」',
  },
  {
    chapterNum: 16,
    chapterLabel: 'Ch. 16 · The Learning Continues',
    en: 'Every design is a trade-off—lower latency usually costs consistency.',
    zhTW: '「沒有零缺點的架構，換來低延遲通常得讓出一點一致性。」',
  },
];

export function loadLastLoadingQuoteIndex(): number {
  if (typeof window === 'undefined') return -1;
  try {
    const raw = window.localStorage.getItem(LOADING_QUOTE_STORAGE_KEY);
    if (raw === null) return -1;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num >= LOADING_QUOTES.length) return -1;
    return Math.floor(num);
  } catch {
    return -1;
  }
}

/**
 * Strictly rotates 0 -> 1 -> ... -> 15 -> 0 (Ch. 1 -> ... -> Ch. 16 -> Ch. 1)
 * and persists the index to localStorage so rotation survives page reloads.
 */
export function getNextLoadingQuote(): LoadingQuote {
  const prev = loadLastLoadingQuoteIndex();
  const nextIdx = (prev + 1) % LOADING_QUOTES.length;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOADING_QUOTE_STORAGE_KEY, String(nextIdx));
    } catch {
      // ignore storage quota errors
    }
  }
  return LOADING_QUOTES[nextIdx];
}

export function resetLoadingQuoteIndex(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOADING_QUOTE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
