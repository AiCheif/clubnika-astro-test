export interface PlatformLinkEntry {
  href: string;
  attrs: string;
  html: string;
  text?: string;
}

export interface PlatformSectionEntry {
  id: 'stream-platforms' | 'listen' | 'social' | 'donations';
  label: string;
  title: string;
  links: PlatformLinkEntry[];
}

export interface LivePanelSettings {
  scheduleDays: number[];
  scheduleHourMsk: number;
  scheduleMinuteMsk: number;
  scheduleLabel: string;
  titleDefault: string;
  titleToday: string;
  titleOnline: string;
  onlineSubtitle: string;
  orderButtonLabel: string;
  cancelFallback: string;
}

export interface SiteSettingsData {
  showPremiereGlobally: boolean;
  footerBrand: string;
  footerTagline: string;
  livePanel: LivePanelSettings;
  platforms: PlatformSectionEntry[] | null;
  liveDefaults: Record<string, string> | null;
}

interface RawLinkItem {
  label?: string;
  href?: string;
  liveKey?: string;
  iconPreset?: string;
  iconDomain?: string;
  fallbackText?: string;
  titleAttr?: string;
  enabled?: boolean;
}

interface RawSiteSettingsDoc {
  scheduleDays?: Array<string | number>;
  scheduleTimeMsk?: string;
  scheduleLabel?: string;
  liveTitleDefault?: string;
  liveTitleToday?: string;
  liveTitleOnline?: string;
  liveOnlineSubtitle?: string;
  liveOrderButtonLabel?: string;
  liveCancelFallback?: string;
  streamLinks?: RawLinkItem[];
  musicLinks?: RawLinkItem[];
  socialLinks?: RawLinkItem[];
  donationLinks?: RawLinkItem[];
  showPremiereGlobally?: boolean;
  footerBrand?: string;
  footerTagline?: string;
}

const PROJECT_ID = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'xee3vn34';
const DATASET = import.meta.env.PUBLIC_SANITY_DATASET || 'production';
const API_VERSION = '2024-01-01';

const QUERY = `*[_type == "siteSettings"] | order(_updatedAt desc)[0] {
  scheduleDays,
  scheduleTimeMsk,
  scheduleLabel,
  liveTitleDefault,
  liveTitleToday,
  liveTitleOnline,
  liveOnlineSubtitle,
  liveOrderButtonLabel,
  liveCancelFallback,
  streamLinks[] { label, href, liveKey, iconPreset, iconDomain, fallbackText, titleAttr, enabled },
  musicLinks[] { label, href, iconPreset, iconDomain, fallbackText, titleAttr, enabled },
  socialLinks[] { label, href, iconPreset, iconDomain, fallbackText, titleAttr, enabled },
  donationLinks[] { label, href, iconPreset, iconDomain, fallbackText, titleAttr, enabled },
  showPremiereGlobally,
  footerBrand,
  footerTagline
}`;

const PRESET_SVGS: Record<string, string> = {
  youtube:
    '<svg class="platform-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="5" fill="#ff0033"/><path d="m10 8 6 4-6 4z" fill="#fff"/></svg>',
  twitch:
    '<svg class="platform-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#9146ff" d="M5 2h18v13l-6 6h-5l-4 3v-3H3V6z"/><path fill="#fff" d="M7 4h14v10l-5 5h-4l-3 2v-2H7z"/><path stroke="#9146ff" stroke-width="2" d="M12 7v6m5-6v6"/></svg>',
  vkLive:
    '<svg class="platform-icon" width="24" height="24" viewBox="-2.4 -2.4 28.8 28.8" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0077ff"/><path d="M12 0H19Q24 0 24 5V19Q24 24 19 24H12Q4 24 4 17V7Q4 0 12 0Z" fill="#ff2442"/><path d="M8 9v5.5h2.5M12 9v5.5M13.5 9l1.5 5.5L16.5 9M20 9h-2.2v5.5H20m-2.2-2.75H20" fill="none" stroke="#fff" stroke-width=".85" stroke-linejoin="round"/></svg>',
  spotify:
    '<svg class="platform-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1ed760"/><g fill="none" stroke="#191414" stroke-linecap="round"><path d="M5.5 9c4.6-1.6 9.2-1 13 1.3" stroke-width="2"/><path d="M6.5 12.5c3.9-1.1 7.7-.7 10.9 1.2" stroke-width="1.7"/><path d="M7.5 16c3.1-.8 6.1-.4 8.8 1.1" stroke-width="1.5"/></g></svg>',
};

function escHtml(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function extractDomain(rawHref: string): string {
  try {
    return new URL(rawHref).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function buildLinkEntry(item: RawLinkItem, isStreamSection: boolean): PlatformLinkEntry | null {
  if (!item || item.enabled === false) return null;
  const label = item.label?.trim();
  const href = item.href?.trim();
  if (!label || !href) return null;

  const preset = (item.iconPreset || 'favicon').trim();
  let markHtml = '';

  if (preset === 'placeholder') {
    markHtml = '<span class="platform-mark platform-placeholder" aria-hidden="true"></span>';
  } else if (PRESET_SVGS[preset]) {
    markHtml = `<span class="platform-mark" aria-hidden="true">${PRESET_SVGS[preset]}</span>`;
  } else {
    const domain = item.iconDomain?.trim() || extractDomain(href);
    const fallback = escHtml((item.fallbackText?.trim() || label.slice(0, 2)).slice(0, 3));
    if (domain) {
      const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&amp;sz=64`;
      markHtml = `<span class="platform-mark" aria-hidden="true"><img src="${favicon}" alt="" width="32" height="32" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${fallback}</span></span>`;
    } else {
      markHtml = `<span class="platform-mark" aria-hidden="true"><span>${fallback}</span></span>`;
    }
  }

  const attrsParts: string[] = [];
  if (isStreamSection && item.liveKey?.trim()) {
    attrsParts.push(`data-live-platform="${escHtml(item.liveKey.trim())}"`);
  }
  attrsParts.push('target="_blank" rel="noopener noreferrer"');
  if (item.titleAttr?.trim()) {
    attrsParts.push(`title="${escHtml(item.titleAttr.trim())}"`);
  }

  const labelHtml = isStreamSection ? `<span>${escHtml(label)}</span>` : escHtml(label);

  return {
    href,
    attrs: attrsParts.join(' '),
    html: `${markHtml}${labelHtml}`,
    text: label,
  };
}

function parseTimeMsk(raw?: string): { hour: number; minute: number } {
  const m = String(raw || '').trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!m) return { hour: 19, minute: 30 };
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

function getDefaults(): SiteSettingsData {
  return {
    showPremiereGlobally: true,
    footerBrand: 'Ника Моисеева',
    footerTagline: 'С любовью к музыке',
    livePanel: {
      scheduleDays: [2, 6],
      scheduleHourMsk: 19,
      scheduleMinuteMsk: 30,
      scheduleLabel: 'вт и сб в 19:30 (МСК)',
      titleDefault: 'До нашего эфира',
      titleToday: 'Сегодня поём!',
      titleOnline: 'Сейчас в эфире!',
      onlineSubtitle: 'Присоединяйтесь к музыкальному вечеру!',
      orderButtonLabel: '♫ Заказать песню',
      cancelFallback: 'Следите за анонсами ближайшего эфира в Telegram.',
    },
    platforms: null,
    liveDefaults: null,
  };
}

let cachedPromise: Promise<SiteSettingsData> | null = null;

export function getSiteSettings(): Promise<SiteSettingsData> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = fetchSiteSettings();
  return cachedPromise;
}

async function fetchSiteSettings(): Promise<SiteSettingsData> {
  const defaults = getDefaults();

  let doc: RawSiteSettingsDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawSiteSettingsDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity siteSettings HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity siteSettings fetch error:', err);
  }

  if (!doc) return defaults;

  const parsedDays = Array.isArray(doc.scheduleDays)
    ? doc.scheduleDays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    : [];
  const { hour, minute } = parseTimeMsk(doc.scheduleTimeMsk);

  const hasPlatformLists = Boolean(doc.streamLinks || doc.musicLinks || doc.socialLinks || doc.donationLinks);
  let platforms: PlatformSectionEntry[] | null = null;
  let liveDefaults: Record<string, string> | null = null;

  if (hasPlatformLists) {
    const streamLinks = (doc.streamLinks || []).map((l) => buildLinkEntry(l, true)).filter((x): x is PlatformLinkEntry => x !== null);
    const musicLinks = (doc.musicLinks || []).map((l) => buildLinkEntry(l, false)).filter((x): x is PlatformLinkEntry => x !== null);
    const socialLinks = (doc.socialLinks || []).map((l) => buildLinkEntry(l, false)).filter((x): x is PlatformLinkEntry => x !== null);
    const donationLinks = (doc.donationLinks || []).map((l) => buildLinkEntry(l, false)).filter((x): x is PlatformLinkEntry => x !== null);

    platforms = [
      { id: 'stream-platforms', label: 'ПРЯМЫЕ ЭФИРЫ', title: 'Смотрите мои эфиры', links: streamLinks },
      { id: 'listen', label: 'МУЗЫКА НА ПЛОЩАДКАХ', title: 'Слушайте мои песни', links: musicLinks },
      { id: 'social', label: 'КЛУБНИЧНАЯ СЕМЬЯ', title: 'Будем на связи', links: socialLinks },
      { id: 'donations', label: 'Поддержка', title: 'Поддержать донатом', links: donationLinks },
    ];

    liveDefaults = {};
    for (const item of doc.streamLinks || []) {
      if (item && item.enabled !== false && item.liveKey?.trim() && item.href?.trim()) {
        liveDefaults[item.liveKey.trim()] = item.href.trim();
      }
    }
  }

  return {
    showPremiereGlobally: doc.showPremiereGlobally ?? defaults.showPremiereGlobally,
    footerBrand: doc.footerBrand?.trim() || defaults.footerBrand,
    footerTagline: doc.footerTagline?.trim() ?? defaults.footerTagline,
    livePanel: {
      scheduleDays: parsedDays.length > 0 ? parsedDays : defaults.livePanel.scheduleDays,
      scheduleHourMsk: hour,
      scheduleMinuteMsk: minute,
      scheduleLabel: doc.scheduleLabel?.trim() || defaults.livePanel.scheduleLabel,
      titleDefault: doc.liveTitleDefault?.trim() || defaults.livePanel.titleDefault,
      titleToday: doc.liveTitleToday?.trim() || defaults.livePanel.titleToday,
      titleOnline: doc.liveTitleOnline?.trim() || defaults.livePanel.titleOnline,
      onlineSubtitle: doc.liveOnlineSubtitle?.trim() || defaults.livePanel.onlineSubtitle,
      orderButtonLabel: doc.liveOrderButtonLabel?.trim() || defaults.livePanel.orderButtonLabel,
      cancelFallback: doc.liveCancelFallback?.trim() || defaults.livePanel.cancelFallback,
    },
    platforms,
    liveDefaults,
  };
}
