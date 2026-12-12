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
  afterStreamHours: number;
  afterStreamVkMode: 'both' | 'vkVideo' | 'vk';
  liveApiUrl: string;
}

export interface HeaderMenuItem {
  key: string;
  label: string;
  href: string;
  external: boolean;
  iconSvg: string;
  isPremiere: boolean;
}

export interface HeaderSettings {
  brandFirst: string;
  brandAccent: string;
  brandTagline: string;
  logoUrl: string;
  menu: HeaderMenuItem[];
}

export interface ThemeMetaEntry {
  id: string;
  name: string;
}

export interface TvCardSettings {
  eyebrowHome: string;
  labelCompact: string;
  title: string;
  subtitleHome: string;
  subtitleCompact: string;
  actionLabel: string;
  youtubeUrl: string;
  youtubeId: string;
  vkUrl: string;
  previewImageUrl: string;
  previewAlt: string;
}

export interface OriginalSongsCardSettings {
  eyebrow: string;
  showEqualizer: boolean;
  title: string;
  description: string;
  snippetsLabel: string;
  snippetsHref: string;
  snippetsExternal: boolean;
  catalogLabel: string;
  catalogHref: string;
  catalogExternal: boolean;
}

export interface SiteSettingsData {
  showPremiereGlobally: boolean;
  showPagePlatformSwitcher: boolean;
  footerBrand: string;
  footerTagline: string;
  livePanel: LivePanelSettings;
  platforms: PlatformSectionEntry[] | null;
  liveDefaults: Record<string, string> | null;
  header: HeaderSettings;
  defaultTheme: string;
  themesMeta: ThemeMetaEntry[];
  themesCss: string;
  appearanceCss: string;
  tvCard: TvCardSettings;
  originalSongsCard: OriginalSongsCardSettings;
}

interface RawLinkItem {
  label?: string;
  href?: string;
  liveKey?: string;
  customIconUrl?: string;
  iconPreset?: string;
  iconDomain?: string;
  fallbackText?: string;
  titleAttr?: string;
  enabled?: boolean;
}

interface RawMenuItem {
  key?: string;
  label?: string;
  href?: string;
  icon?: string;
  isPremiere?: boolean;
  enabled?: boolean;
}

interface RawThemeItem {
  id?: string;
  name?: string;
  colorScheme?: string;
  enabled?: boolean;
  bg?: string;
  panel?: string;
  line?: string;
  text?: string;
  muted?: string;
  pink?: string;
  gold?: string;
  accentInk?: string;
  heroStart?: string;
  heroEnd?: string;
  heroGlow?: string;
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
  liveAfterStreamHours?: number;
  liveAfterStreamVkMode?: string;
  liveApiUrl?: string;
  streamLinks?: RawLinkItem[];
  musicLinks?: RawLinkItem[];
  socialLinks?: RawLinkItem[];
  donationLinks?: RawLinkItem[];
  headerBrandFirst?: string;
  headerBrandAccent?: string;
  headerBrandTagline?: string;
  headerLogoUrl?: string;
  headerMenu?: RawMenuItem[];
  defaultTheme?: string;
  themes?: RawThemeItem[];
  fontSerif?: string;
  fontSans?: string;
  fontSizeScale?: number;
  wrapMaxWidth?: number;
  panelRadius?: number;
  buttonRadius?: number;
  showPagePlatformSwitcher?: boolean;
  customCss?: string;
  tvCardEyebrowHome?: string;
  tvCardLabelCompact?: string;
  tvCardTitle?: string;
  tvCardSubtitleHome?: string;
  tvCardSubtitleCompact?: string;
  tvCardActionLabel?: string;
  tvCardYoutubeUrl?: string;
  tvCardVkUrl?: string;
  tvCardPreviewImageUrl?: string;
  tvCardPreviewAlt?: string;
  originalSongsEyebrow?: string;
  originalSongsShowEqualizer?: boolean;
  originalSongsTitle?: string;
  originalSongsDescription?: string;
  originalSongsSnippetsLabel?: string;
  originalSongsSnippetsHref?: string;
  originalSongsCatalogLabel?: string;
  originalSongsCatalogHref?: string;
  showPremiereGlobally?: boolean;
  footerBrand?: string;
  footerTagline?: string;
}

const PROJECT_ID = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'xee3vn34';
const DATASET = import.meta.env.PUBLIC_SANITY_DATASET || 'production';
const API_VERSION = '2024-01-01';

const LINK_PROJECTION = `{ label, href, liveKey, "customIconUrl": customIcon.asset->url, iconPreset, iconDomain, fallbackText, titleAttr, enabled }`;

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
  liveAfterStreamHours,
  liveAfterStreamVkMode,
  liveApiUrl,
  streamLinks[] ${LINK_PROJECTION},
  musicLinks[] ${LINK_PROJECTION},
  socialLinks[] ${LINK_PROJECTION},
  donationLinks[] ${LINK_PROJECTION},
  headerBrandFirst,
  headerBrandAccent,
  headerBrandTagline,
  "headerLogoUrl": headerLogo.asset->url,
  headerMenu[] { key, label, href, icon, isPremiere, enabled },
  defaultTheme,
  themes[] {
    id, name, colorScheme, enabled,
    bg, panel, line, text, muted, pink, gold, accentInk, heroStart, heroEnd, heroGlow
  },
  fontSerif,
  fontSans,
  fontSizeScale,
  wrapMaxWidth,
  panelRadius,
  buttonRadius,
  showPagePlatformSwitcher,
  customCss,
  tvCardEyebrowHome,
  tvCardLabelCompact,
  tvCardTitle,
  tvCardSubtitleHome,
  tvCardSubtitleCompact,
  tvCardActionLabel,
  tvCardYoutubeUrl,
  tvCardVkUrl,
  "tvCardPreviewImageUrl": tvCardPreviewImage.asset->url,
  tvCardPreviewAlt,
  originalSongsEyebrow,
  originalSongsShowEqualizer,
  originalSongsTitle,
  originalSongsDescription,
  originalSongsSnippetsLabel,
  originalSongsSnippetsHref,
  originalSongsCatalogLabel,
  originalSongsCatalogHref,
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

const NAV_ICON_SVGS: Record<string, string> = {
  home: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></svg>',
  songs: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 18V5l12-2v13M9 7l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></svg>',
  about: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>',
  originals: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 5h13M3 10h9M3 15h6"/><path d="M17 17V5l4 2v3M17 17c0 2-3 3-5 2s-1-4 2-4h3"/></svg>',
  release: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 5a7 7 0 0 1 7 7M12 19a7 7 0 0 1-7-7"/></svg>',
  news: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h12v14H4z"/><path d="M16 9h4v8a2 2 0 0 1-2 2h-2"/><path d="M8 9h4M8 13h4"/></svg>',
  videos: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>',
  signs: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-5 5 5"/></svg>',
  support: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 5.4a5 5 0 0 0-7.1 0L12 7.1l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.5a5 5 0 0 0 0-7.1Z"/></svg>',
  star: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
};

const DEFAULT_THEMES_META: ThemeMetaEntry[] = [
  { id: 'scarlet', name: 'Алое золото' },
  { id: 'berry', name: 'Клубничная' },
  { id: 'winter', name: 'Зимняя сказка' },
  { id: 'lavender', name: 'Лавандовая' },
  { id: 'honey', name: 'Медовая' },
  { id: 'lime', name: 'Лаймовая' },
  { id: 'coral', name: 'Коралловая' },
];

const DEFAULT_MENU_SPEC: Array<{ key: string; label: string; href: string; icon: string; isPremiere?: boolean }> = [
  { key: 'index', label: 'Главная', href: '/', icon: 'home' },
  { key: 'songs', label: 'Заказать песню', href: '/songs/', icon: 'songs' },
  { key: 'release', label: 'Новый релиз', href: '/release/', icon: 'release', isPremiere: true },
  { key: 'originals', label: 'Моё творчество', href: '/originals/', icon: 'originals' },
  { key: 'videos', label: 'Мои видео', href: '/videos/', icon: 'videos' },
  { key: 'news', label: 'Новости', href: '/news/', icon: 'news' },
  { key: 'signs', label: 'Сигны', href: '/signs/', icon: 'signs' },
  { key: 'about', label: 'Обо мне', href: '/about/', icon: 'about' },
  { key: 'support', label: 'Доброе слово', href: '/support/', icon: 'support' },
];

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

function safeHex(val?: string): string {
  const s = String(val || '').trim();
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ? s : '';
}

function buildLinkEntry(item: RawLinkItem, isStreamSection: boolean): PlatformLinkEntry | null {
  if (!item || item.enabled === false) return null;
  const label = item.label?.trim();
  const href = item.href?.trim();
  if (!label || !href) return null;

  const customIconUrl = item.customIconUrl?.trim() || '';
  const preset = (item.iconPreset || 'favicon').trim();
  let markHtml = '';

  if (customIconUrl) {
    const imgSrc = `${customIconUrl}?w=64&h=64&fit=max&auto=format`;
    const fallback = escHtml((item.fallbackText?.trim() || label.slice(0, 2)).slice(0, 3));
    markHtml = `<span class="platform-mark" aria-hidden="true"><img src="${escHtml(imgSrc)}" alt="" width="32" height="32" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${fallback}</span></span>`;
  } else if (preset === 'placeholder') {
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

function buildMenu(rawMenu?: RawMenuItem[]): HeaderMenuItem[] {
  const source = Array.isArray(rawMenu) && rawMenu.length > 0 ? rawMenu : DEFAULT_MENU_SPEC;
  const items: HeaderMenuItem[] = [];
  for (const item of source) {
    if (!item || (item as RawMenuItem).enabled === false) continue;
    const key = (item.key || '').trim();
    const label = (item.label || '').trim();
    if (!key || !label) continue;
    const rawHref = (item.href || '/').trim();
    const external = /^https?:\/\//i.test(rawHref);
    const href = external ? rawHref : rawHref.startsWith('/') ? rawHref : `/${rawHref}`;
    const iconKey = (item.icon || key).trim();
    items.push({
      key,
      label,
      href,
      external,
      iconSvg: NAV_ICON_SVGS[iconKey] || NAV_ICON_SVGS.star,
      isPremiere: Boolean(item.isPremiere || key === 'release'),
    });
  }
  const orderIndex = items.findIndex(item => item.key === 'songs');
  const releaseIndex = items.findIndex(item => item.key === 'release');
  if (releaseIndex >= 0 && orderIndex > releaseIndex) {
    [items[releaseIndex], items[orderIndex]] = [items[orderIndex], items[releaseIndex]];
  }
  return items;
}

function buildThemesCss(themes: RawThemeItem[] | undefined, defaultThemeId: string): { meta: ThemeMetaEntry[]; css: string; defaultId: string } {
  if (!Array.isArray(themes) || themes.length === 0) {
    return { meta: DEFAULT_THEMES_META, css: '', defaultId: defaultThemeId || 'scarlet' };
  }

  const active = themes.filter((t) => t && t.enabled !== false && t.id && /^[a-z0-9-]+$/.test(t.id.trim()) && t.name?.trim());
  if (!active.length) {
    return { meta: DEFAULT_THEMES_META, css: '', defaultId: defaultThemeId || 'scarlet' };
  }

  const meta: ThemeMetaEntry[] = active.map((t) => ({ id: t.id!.trim(), name: t.name!.trim() }));
  const validDefault = meta.some((m) => m.id === defaultThemeId) ? defaultThemeId : meta[0].id;

  const blocks: string[] = [];
  for (const t of active) {
    const id = t.id!.trim();
    const decls: string[] = [];
    decls.push(`color-scheme:${t.colorScheme === 'light' ? 'light' : 'dark'};`);
    const pairs: Array<[string, string | undefined]> = [
      ['--bg', t.bg],
      ['--panel', t.panel],
      ['--line', t.line],
      ['--text', t.text],
      ['--muted', t.muted],
      ['--pink', t.pink],
      ['--gold', t.gold],
      ['--accent-ink', t.accentInk],
      ['--hero-start', t.heroStart],
      ['--hero-end', t.heroEnd],
      ['--hero-glow', t.heroGlow],
    ];
    for (const [prop, val] of pairs) {
      const hex = safeHex(val);
      if (hex) decls.push(`${prop}:${hex};`);
    }
    if (decls.length > 1) {
      const selector = id === validDefault ? `:root,:root[data-theme="${id}"]` : `:root[data-theme="${id}"]`;
      blocks.push(`${selector}{${decls.join('')}}`);
    }
  }

  return { meta, css: blocks.join('\n'), defaultId: validDefault };
}

function buildAppearanceCss(doc: RawSiteSettingsDoc): string {
  const rules: string[] = [];
  const rootDecls: string[] = [];

  if (doc.fontSerif === 'georgia') {
    rootDecls.push('--font-serif:Georgia,"Times New Roman",serif;');
  } else if (doc.fontSerif === 'manrope') {
    rootDecls.push('--font-serif:"Manrope",system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;');
  }

  if (doc.fontSans === 'system') {
    rootDecls.push('--font-sans:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;');
  }

  if (rootDecls.length) {
    rules.push(`:root{${rootDecls.join('')}}`);
  }

  if (typeof doc.fontSizeScale === 'number' && Number.isFinite(doc.fontSizeScale) && doc.fontSizeScale !== 100) {
    const scale = Math.min(115, Math.max(90, Math.round(doc.fontSizeScale)));
    rules.push(`html{font-size:${scale}%;}`);
  }

  if (typeof doc.wrapMaxWidth === 'number' && Number.isFinite(doc.wrapMaxWidth) && doc.wrapMaxWidth !== 1120) {
    const w = Math.min(1400, Math.max(960, Math.round(doc.wrapMaxWidth)));
    rules.push(`.wrap{width:min(${w}px,calc(100% - 40px));}`);
  }

  if (typeof doc.panelRadius === 'number' && Number.isFinite(doc.panelRadius) && doc.panelRadius !== 16) {
    const r = Math.min(28, Math.max(0, Math.round(doc.panelRadius)));
    rules.push(
      `body.site-unified-panels main :is(.hero,.home-premiere,.site-tv-card,.shorts-section,.profile-card,.feature-section),main > .site-platforms-hub,main > .site-live-panel{border-radius:${r}px;}`
    );
  }

  if (typeof doc.buttonRadius === 'number' && Number.isFinite(doc.buttonRadius) && doc.buttonRadius !== 10) {
    const r = Math.min(24, Math.max(0, Math.round(doc.buttonRadius)));
    rules.push(`.primary,.outline,.site-platforms-hub .platform-link,.site-nav a{border-radius:${r}px;}`);
  }

  if (typeof doc.customCss === 'string' && doc.customCss.trim()) {
    rules.push(doc.customCss.trim());
  }

  return rules.join('\n');
}

function parseTimeMsk(raw?: string): { hour: number; minute: number } {
  const m = String(raw || '').trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!m) return { hour: 19, minute: 30 };
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

function extractYoutubeId(raw?: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^[-\w]{11}$/.test(val)) return val;
  try {
    const u = new URL(val);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.slice(1).split('/')[0] || '';
      return /^[-\w]{11}$/.test(id) ? id : '';
    }
    const v = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|live|embed)\/([^/?#]+)/)?.[1] || '';
    return /^[-\w]{11}$/.test(v) ? v : '';
  } catch {
    return '';
  }
}

function normalizeNavLink(raw: string | undefined, fallbackHref: string): { href: string; external: boolean } {
  const val = (raw || '').trim() || fallbackHref;
  const external = /^https?:\/\//i.test(val);
  const href = external ? val : val.startsWith('/') ? val : `/${val}`;
  return { href, external };
}

function getDefaults(): SiteSettingsData {
  return {
    showPremiereGlobally: true,
    showPagePlatformSwitcher: false,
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
      afterStreamHours: 12,
      afterStreamVkMode: 'both',
      liveApiUrl: 'https://clubnika-admin.aicheif.workers.dev/api/live-state',
    },
    platforms: null,
    liveDefaults: null,
    header: {
      brandFirst: 'Ника',
      brandAccent: 'Моисеева',
      brandTagline: 'МУЗЫКА ОТ ДУШИ',
      logoUrl: '',
      menu: buildMenu(),
    },
    defaultTheme: 'scarlet',
    themesMeta: DEFAULT_THEMES_META,
    themesCss: '',
    appearanceCss: '',
    tvCard: {
      eyebrowHome: 'ТЕЛЕВИДЕНИЕ',
      labelCompact: 'ЭФИР НА ТЕЛЕВИДЕНИИ',
      title: 'Песни от всей души',
      subtitleHome: 'Выступление в программе Андрея Малахова.',
      subtitleCompact: 'Выступление в программе Андрея Малахова',
      actionLabel: 'Смотреть фрагмент выпуска →',
      youtubeUrl: 'https://www.youtube.com/watch?v=OeMVMUq8QUc',
      youtubeId: 'OeMVMUq8QUc',
      vkUrl: '',
      previewImageUrl: '',
      previewAlt: 'Ника Моисеева и Андрей Малахов в программе Песни от всей души',
    },
    originalSongsCard: {
      eyebrow: 'МОЁ ТВОРЧЕСТВО',
      showEqualizer: true,
      title: 'Авторские песни',
      description: 'В каждой мелодии — частичка моей души. Выберите любимую композицию и послушайте её на удобной площадке.',
      snippetsLabel: 'Слушать отрывки',
      snippetsHref: '/videos/?type=original',
      snippetsExternal: false,
      catalogLabel: 'Весь каталог',
      catalogHref: '/originals/',
      catalogExternal: false,
    },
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

  const themesBuilt = buildThemesCss(doc.themes, doc.defaultTheme?.trim() || defaults.defaultTheme);

  return {
    showPremiereGlobally: doc.showPremiereGlobally ?? defaults.showPremiereGlobally,
    showPagePlatformSwitcher: doc.showPagePlatformSwitcher === true,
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
      afterStreamHours:
        typeof doc.liveAfterStreamHours === 'number' &&
        doc.liveAfterStreamHours >= 1 &&
        doc.liveAfterStreamHours <= 168
          ? doc.liveAfterStreamHours
          : defaults.livePanel.afterStreamHours,
      afterStreamVkMode:
        doc.liveAfterStreamVkMode === 'vkVideo' || doc.liveAfterStreamVkMode === 'vk'
          ? doc.liveAfterStreamVkMode
          : defaults.livePanel.afterStreamVkMode,
      liveApiUrl:
        typeof doc.liveApiUrl === 'string' && doc.liveApiUrl.trim()
          ? doc.liveApiUrl.trim()
          : defaults.livePanel.liveApiUrl,
    },
    platforms,
    liveDefaults,
    header: {
      brandFirst: doc.headerBrandFirst?.trim() || defaults.header.brandFirst,
      brandAccent: doc.headerBrandAccent?.trim() ?? defaults.header.brandAccent,
      brandTagline: doc.headerBrandTagline?.trim() ?? defaults.header.brandTagline,
      logoUrl: doc.headerLogoUrl ? `${doc.headerLogoUrl}?w=128&h=128&fit=max&auto=format` : '',
      menu: buildMenu(doc.headerMenu),
    },
    defaultTheme: themesBuilt.defaultId,
    themesMeta: themesBuilt.meta,
    themesCss: themesBuilt.css,
    appearanceCss: buildAppearanceCss(doc),
    tvCard: (() => {
      const youtubeUrl = doc.tvCardYoutubeUrl?.trim() || defaults.tvCard.youtubeUrl;
      const youtubeId = extractYoutubeId(youtubeUrl) || (youtubeUrl === defaults.tvCard.youtubeUrl ? defaults.tvCard.youtubeId : '');
      const vkUrl = doc.tvCardVkUrl?.trim() || '';
      const previewImageUrl = doc.tvCardPreviewImageUrl?.trim()
        ? `${doc.tvCardPreviewImageUrl.trim()}?w=960&auto=format`
        : '';
      return {
        eyebrowHome: doc.tvCardEyebrowHome?.trim() ?? defaults.tvCard.eyebrowHome,
        labelCompact: doc.tvCardLabelCompact?.trim() ?? defaults.tvCard.labelCompact,
        title: doc.tvCardTitle?.trim() || defaults.tvCard.title,
        subtitleHome: doc.tvCardSubtitleHome?.trim() ?? defaults.tvCard.subtitleHome,
        subtitleCompact: doc.tvCardSubtitleCompact?.trim() ?? defaults.tvCard.subtitleCompact,
        actionLabel: doc.tvCardActionLabel?.trim() || defaults.tvCard.actionLabel,
        youtubeUrl,
        youtubeId,
        vkUrl,
        previewImageUrl,
        previewAlt: doc.tvCardPreviewAlt?.trim() || defaults.tvCard.previewAlt,
      };
    })(),
    originalSongsCard: (() => {
      const snippetsLink = normalizeNavLink(doc.originalSongsSnippetsHref, defaults.originalSongsCard.snippetsHref);
      const catalogLink = normalizeNavLink(doc.originalSongsCatalogHref, defaults.originalSongsCard.catalogHref);
      return {
        eyebrow: doc.originalSongsEyebrow?.trim() ?? defaults.originalSongsCard.eyebrow,
        showEqualizer: doc.originalSongsShowEqualizer ?? defaults.originalSongsCard.showEqualizer,
        title: doc.originalSongsTitle?.trim() || defaults.originalSongsCard.title,
        description: doc.originalSongsDescription?.trim() ?? defaults.originalSongsCard.description,
        snippetsLabel: doc.originalSongsSnippetsLabel?.trim() || defaults.originalSongsCard.snippetsLabel,
        snippetsHref: snippetsLink.href,
        snippetsExternal: snippetsLink.external,
        catalogLabel: doc.originalSongsCatalogLabel?.trim() || defaults.originalSongsCard.catalogLabel,
        catalogHref: catalogLink.href,
        catalogExternal: catalogLink.external,
      };
    })(),
  };
}
