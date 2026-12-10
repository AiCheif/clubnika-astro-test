export type SongCtaStyle = 'theme' | 'gold' | 'accent';
export type SongMotionStyle = 'none' | 'halo' | 'drift';

export interface SongDesignData {
  enabled: boolean;
  excludedThemes: string[];
  keepDecorOnExcludedThemes: boolean;
  bgStart: string;
  bgEnd: string;
  overlayColor: string;
  textColor: string;
  mutedColor: string;
  titleColor: string;
  accentColor: string;
  glowColor: string;
  ctaStyle: SongCtaStyle;
  coverBlurOpacity: number | null;
  decorDesktop: string;
  decorMobile: string;
  decorPosition: string;
  decorSize: number;
  decorOpacity: number;
  motion: SongMotionStyle;
  customCss: string;
}

export const VALID_SITE_THEMES = new Set([
  'scarlet',
  'berry',
  'emerald',
  'sapphire',
  'winter',
  'lavender',
  'honey',
  'lime',
  'coral',
  'turquoise',
]);

const VALID_DECOR_POSITIONS = new Set([
  'right top',
  'left top',
  'right bottom',
  'left bottom',
  'center',
  'right center',
]);

export const EMPTY_SONG_DESIGN: SongDesignData = {
  enabled: false,
  excludedThemes: [],
  keepDecorOnExcludedThemes: false,
  bgStart: '',
  bgEnd: '',
  overlayColor: '',
  textColor: '',
  mutedColor: '',
  titleColor: '',
  accentColor: '',
  glowColor: '',
  ctaStyle: 'theme',
  coverBlurOpacity: null,
  decorDesktop: '',
  decorMobile: '',
  decorPosition: 'right top',
  decorSize: 46,
  decorOpacity: 95,
  motion: 'none',
  customCss: '',
};

/**
 * Фирменное оформление «Окаянной» (действует по умолчанию, пока в Sanity
 * не сохранена своя настройка songDesign.enabled).
 */
export const OKAYANNAYA_DEFAULT_DESIGN: SongDesignData = {
  enabled: true,
  excludedThemes: ['winter'],
  keepDecorOnExcludedThemes: true,
  bgStart: '#581026',
  bgEnd: '#200913',
  overlayColor: '#240913',
  textColor: '#fff3f5',
  mutedColor: '#edc7d0',
  titleColor: '#ffe6af',
  accentColor: '#ffd1db',
  glowColor: '#e93452',
  ctaStyle: 'gold',
  coverBlurOpacity: 48,
  decorDesktop: 'img/premiere-ribbons.png?v=2',
  decorMobile: 'img/premiere-ribbons-mobile.png',
  decorPosition: 'right top',
  decorSize: 46,
  decorOpacity: 100,
  motion: 'halo',
  customCss: '',
};

function cleanHex(val: unknown): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ? s : '';
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSongDesign(raw: any, slug: string): SongDesignData {
  if (!raw || typeof raw !== 'object' || typeof raw.enabled !== 'boolean') {
    if (slug === 'okayannaya') return { ...OKAYANNAYA_DEFAULT_DESIGN };
    return { ...EMPTY_SONG_DESIGN };
  }

  const excludedThemes = Array.isArray(raw.excludedThemes)
    ? raw.excludedThemes
        .map((t: unknown) => String(t ?? '').trim())
        .filter((t: string) => VALID_SITE_THEMES.has(t))
    : [];

  const ctaStyle: SongCtaStyle =
    raw.ctaStyle === 'gold' || raw.ctaStyle === 'accent' ? raw.ctaStyle : 'theme';

  const motion: SongMotionStyle =
    raw.motion === 'halo' || raw.motion === 'drift' ? raw.motion : 'none';

  const decorPosRaw = typeof raw.decorPosition === 'string' ? raw.decorPosition.trim() : '';
  const decorPosition = VALID_DECOR_POSITIONS.has(decorPosRaw) ? decorPosRaw : 'right top';

  const decorDesktopRaw =
    typeof raw.decorDesktopUrl === 'string' && raw.decorDesktopUrl.trim()
      ? `${raw.decorDesktopUrl.trim()}?w=900&auto=format`
      : '';
  const decorMobileRaw =
    typeof raw.decorMobileUrl === 'string' && raw.decorMobileUrl.trim()
      ? `${raw.decorMobileUrl.trim()}?w=720&auto=format`
      : '';

  return {
    enabled: Boolean(raw.enabled),
    excludedThemes,
    keepDecorOnExcludedThemes: Boolean(raw.keepDecorOnExcludedThemes),
    bgStart: cleanHex(raw.bgStart),
    bgEnd: cleanHex(raw.bgEnd),
    overlayColor: cleanHex(raw.overlayColor),
    textColor: cleanHex(raw.textColor),
    mutedColor: cleanHex(raw.mutedColor),
    titleColor: cleanHex(raw.titleColor),
    accentColor: cleanHex(raw.accentColor),
    glowColor: cleanHex(raw.glowColor),
    ctaStyle,
    coverBlurOpacity:
      typeof raw.coverBlurOpacity === 'number' && Number.isFinite(raw.coverBlurOpacity)
        ? clampNum(raw.coverBlurOpacity, 0, 100, 45)
        : null,
    decorDesktop: decorDesktopRaw,
    decorMobile: decorMobileRaw,
    decorPosition,
    decorSize: clampNum(raw.decorSize, 10, 100, 46),
    decorOpacity: clampNum(raw.decorOpacity, 0, 100, 95),
    motion,
    customCss: typeof raw.customCss === 'string' ? raw.customCss.replace(/<\/style/gi, '').trim() : '',
  };
}

function splitTopLevelCssBlocks(css: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = 0;
  let inStr: string | null = null;
  let inComment = false;

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];
    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i++;
      }
      continue;
    }
    if (inStr) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '/' && next === '*') {
      inComment = true;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        blocks.push(css.slice(start, i + 1).trim());
        start = i + 1;
      }
    }
  }
  return blocks.filter(Boolean);
}

function scopeCustomCss(
  rawCss: string,
  themeGate: string,
  slug: string,
  target: 'hero' | 'banner' | 'both'
): string {
  const safe = rawCss.replace(/<\/style/gi, '').trim();
  if (!safe) return '';

  const heroRoot = `${themeGate} .release-page[data-song-slug="${slug}"]`;
  const bannerRoot = `${themeGate} .premiere-banner.home-premiere[data-song-slug="${slug}"]`;

  const rewriteSelector = (sel: string): string | null => {
    const s = sel.trim();
    if (!s) return null;
    if (/^(?::root|html|body)\b/i.test(s)) return s;
    if (s.startsWith('.release-page')) {
      if (target === 'banner') return null;
      return s.replace(/^\.release-page/, heroRoot);
    }
    if (s.startsWith('.premiere-banner')) {
      if (target === 'hero') return null;
      return s.replace(/^\.premiere-banner(?:\.home-premiere)?/, bannerRoot);
    }
    if (target === 'hero') return `${heroRoot} ${s}`;
    if (target === 'banner') return `${bannerRoot} ${s}`;
    return `${heroRoot} ${s}, ${bannerRoot} ${s}`;
  };

  const rewriteBlock = (block: string): string => {
    const braceIdx = block.indexOf('{');
    if (braceIdx < 0) return '';
    const header = block.slice(0, braceIdx).trim();
    const inner = block.slice(braceIdx + 1, -1).trim();
    if (!header) return '';

    if (/^@(?:keyframes|-webkit-keyframes)\b/i.test(header)) {
      return `${header} { ${inner} }`;
    }
    if (/^@(?:media|supports)\b/i.test(header)) {
      const children = splitTopLevelCssBlocks(inner).map(rewriteBlock).filter(Boolean).join('\n');
      return children ? `${header} {\n${children}\n}` : '';
    }
    if (header.startsWith('@')) return '';

    const mapped = header
      .split(',')
      .map(rewriteSelector)
      .filter((x): x is string => Boolean(x));
    if (!mapped.length) return '';
    return `${mapped.join(', ')} { ${inner} }`;
  };

  return splitTopLevelCssBlocks(safe).map(rewriteBlock).filter(Boolean).join('\n');
}

function resolveAssetUrl(src: string, base: string): string {
  const val = src.trim();
  if (!val) return '';
  if (/^(?:https?:)?\/\/|^(?:data|blob):/i.test(val)) return val;
  const cleanBase = base.replace(/^\/+|\/+$/g, '');
  let clean = val.replace(/^\/+/, '');
  if (cleanBase) {
    while (clean === cleanBase || clean.startsWith(`${cleanBase}/`)) {
      clean = clean.slice(cleanBase.length).replace(/^\/+/, '');
    }
  }
  return `${base}/${clean}`;
}

export function buildSongDesignCss(
  slug: string,
  design: SongDesignData | undefined,
  base: string,
  target: 'hero' | 'banner' | 'both' = 'both'
): string {
  if (!design?.enabled || !slug) return '';

  const safeSlug = slug.replace(/[^a-z0-9-]/gi, '');
  if (!safeSlug) return '';

  const excluded = design.excludedThemes.filter((t) => VALID_SITE_THEMES.has(t));
  const themeGate = excluded.length
    ? `:root${excluded.map((t) => `:not([data-theme="${t}"])`).join('')}`
    : ':root';
  const decorGate = design.keepDecorOnExcludedThemes ? ':root' : themeGate;

  const hero = `${themeGate} .release-page[data-song-slug="${safeSlug}"]`;
  const heroAnyTheme = `.release-page[data-song-slug="${safeSlug}"]`;
  const banner = `${themeGate} .premiere-banner.home-premiere[data-song-slug="${safeSlug}"]`;

  const rules: string[] = [];

  const decorDesktopUrl = design.decorDesktop ? resolveAssetUrl(design.decorDesktop, base) : '';
  const decorMobileUrl = design.decorMobile ? resolveAssetUrl(design.decorMobile, base) : decorDesktopUrl;
  const decorOpacity = (design.decorOpacity / 100).toFixed(2).replace(/\.00$/, '');
  const decorMobileSize = Math.min(80, design.decorSize + 19);

  // --- 1. Стили шапки страницы песни (/originals/slug/) ---
  if (target === 'hero' || target === 'both') {
    const heroVars: string[] = [];
    if (design.textColor) heroVars.push(`--text: ${design.textColor}; color: ${design.textColor};`);
    if (design.mutedColor) heroVars.push(`--muted: ${design.mutedColor};`);
    if (design.accentColor) heroVars.push(`--gold: ${design.accentColor}; --premiere-frame: ${design.accentColor};`);
    if (design.bgEnd) heroVars.push(`--bg: ${design.bgEnd}; --hero-end: ${design.bgEnd};`);
    if (design.bgStart) heroVars.push(`--hero-start: ${design.bgStart};`);
    if (design.glowColor) heroVars.push(`--hero-glow: ${design.glowColor};`);
    if (design.bgStart && design.bgEnd) {
      heroVars.push(`background: linear-gradient(120deg, ${design.bgStart}, ${design.bgEnd} 78%);`);
    } else if (design.bgStart) {
      heroVars.push(`background: linear-gradient(120deg, ${design.bgStart}, var(--hero-end, var(--panel)) 78%);`);
    }
    if (design.accentColor) {
      heroVars.push(`border-color: color-mix(in srgb, ${design.accentColor} 78%, var(--line));`);
    }
    if (heroVars.length) {
      rules.push(`${hero} .release { ${heroVars.join(' ')} }`);
    }

    if (design.coverBlurOpacity !== null) {
      const blurOp = (design.coverBlurOpacity / 100).toFixed(2).replace(/\.00$/, '');
      rules.push(`${hero} .release::before { opacity: ${blurOp}; }`);
    }

    if (design.overlayColor) {
      rules.push(
        `${hero} .release::after { background: linear-gradient(110deg, color-mix(in srgb, ${design.overlayColor} 8%, transparent), color-mix(in srgb, ${design.overlayColor} 93%, transparent) 60%); }`
      );
      rules.push(
        `@media (max-width: 740px) { ${hero} .release::after { background: linear-gradient(180deg, color-mix(in srgb, ${design.overlayColor} 8%, transparent), color-mix(in srgb, ${design.overlayColor} 93%, transparent) 52%); } }`
      );
    }

    if (design.glowColor) {
      rules.push(
        `${hero} .release-art::before { background: radial-gradient(ellipse, color-mix(in srgb, ${design.glowColor} 58%, transparent) 28%, color-mix(in srgb, ${design.glowColor} 36%, transparent) 55%, transparent 76%); opacity: .82; }`
      );
    }

    if (design.titleColor) {
      rules.push(
        `${hero} #release-title { color: ${design.titleColor}; text-shadow: 0 3px 20px color-mix(in srgb, ${design.titleColor} 22%, transparent); }`
      );
    }

    if (design.accentColor) {
      rules.push(
        `${hero} .release :is(.eyebrow, .release-clock .countdown strong) { color: ${design.accentColor}; }`
      );
    }

    if (design.ctaStyle === 'gold') {
      rules.push(
        `${hero} :is(#presave-hero, #boosty-prerelease-link, #presave-link) { background: linear-gradient(135deg, #ffe9ae, #e5b54f); color: #30150c; border-color: #ffe4a3; }`
      );
    } else if (design.ctaStyle === 'accent' && design.accentColor) {
      rules.push(
        `${hero} :is(#presave-hero, #boosty-prerelease-link, #presave-link) { background: ${design.accentColor}; border-color: ${design.accentColor}; }`
      );
    }

    if (decorDesktopUrl) {
      rules.push(
        `${decorGate} ${heroAnyTheme} .release .song-decor-layer { background-image: url(${JSON.stringify(decorDesktopUrl)}); background-position: ${design.decorPosition}; background-size: min(${design.decorSize}%, 420px) auto; opacity: ${decorOpacity}; }`
      );
      rules.push(
        `@media (max-width: 740px) { ${decorGate} ${heroAnyTheme} .release .song-decor-layer { background-image: url(${JSON.stringify(decorMobileUrl)}); background-position: ${design.decorPosition}; background-size: min(${decorMobileSize}%, 300px) auto; opacity: ${decorOpacity}; } }`
      );
    }

    if (design.motion === 'halo') {
      rules.push(
        `@media (prefers-reduced-motion: no-preference) { html.anim-ready:not([data-anim="off"]) ${heroAnyTheme}.release-motion-start .release-art::before { animation: releaseHaloBreathe 13s linear infinite paused; } html.anim-ready:not([data-anim="off"]) ${heroAnyTheme}.release-motion-active .release-art::before { animation-play-state: running; } }`
      );
    } else if (design.motion === 'drift') {
      rules.push(
        `@media (prefers-reduced-motion: no-preference) { html.anim-ready:not([data-anim="off"]) ${heroAnyTheme} .release-art { animation: songGentleDrift 7.5s ease-in-out infinite; } html.anim-ready:not([data-anim="off"]) ${heroAnyTheme} .song-decor-layer { animation: songGentleDrift 9.5s ease-in-out infinite reverse; } }`
      );
    }
  }

  // --- 2. Стили промо-баннера текущей премьеры (.premiere-banner) ---
  if (target === 'banner' || target === 'both') {
    const bannerVars: string[] = [];
    if (design.textColor) bannerVars.push(`--text: ${design.textColor};`);
    if (design.mutedColor) bannerVars.push(`--muted: ${design.mutedColor};`);
    if (design.accentColor) bannerVars.push(`--gold: ${design.accentColor}; --premiere-frame: ${design.accentColor};`);
    if (design.bgStart && design.bgEnd) {
      bannerVars.push(`background: linear-gradient(120deg, ${design.bgStart}, ${design.bgEnd} 78%);`);
    } else if (design.bgStart) {
      bannerVars.push(`background: linear-gradient(120deg, ${design.bgStart}, var(--hero-end, var(--panel)) 78%);`);
    }
    if (design.accentColor) {
      bannerVars.push(`border-color: color-mix(in srgb, ${design.accentColor} 78%, var(--line));`);
    }
    if (bannerVars.length) {
      rules.push(`${banner} { ${bannerVars.join(' ')} }`);
    }

    if (design.coverBlurOpacity !== null) {
      const blurOp = (design.coverBlurOpacity / 100).toFixed(2).replace(/\.00$/, '');
      rules.push(`${banner}::before { inset: -28px; filter: blur(26px); opacity: ${blurOp}; }`);
    }

    if (design.overlayColor) {
      rules.push(
        `${banner}::after { background: linear-gradient(110deg, color-mix(in srgb, ${design.overlayColor} 8%, transparent), color-mix(in srgb, ${design.overlayColor} 93%, transparent) 60%); }`
      );
    }

    if (design.titleColor) {
      rules.push(
        `${banner} h2 { color: ${design.titleColor}; text-shadow: 0 3px 20px color-mix(in srgb, ${design.titleColor} 22%, transparent); }`
      );
    }

    if (design.glowColor) {
      rules.push(
        `${banner} .premiere-cover { box-shadow: 0 0 24px color-mix(in srgb, ${design.glowColor} 40%, transparent); }`
      );
    }

    if (decorDesktopUrl) {
      const bannerDecorSize = Math.min(46, design.decorSize);
      const bannerAnyTheme = `.premiere-banner.home-premiere[data-song-slug="${safeSlug}"]`;
      rules.push(
        `${decorGate} ${bannerAnyTheme} .song-decor-layer { background-image: url(${JSON.stringify(decorDesktopUrl)}); background-position: ${design.decorPosition}; background-size: min(${bannerDecorSize}%, 420px) auto; opacity: ${decorOpacity}; }`
      );
      rules.push(
        `@media (max-width: 740px) { ${decorGate} ${bannerAnyTheme} .song-decor-layer { background-image: url(${JSON.stringify(decorMobileUrl)}); background-position: ${design.decorPosition}; background-size: min(40%, 180px) auto; opacity: ${decorOpacity}; } }`
      );
    }

    if (design.motion === 'drift') {
      rules.push(
        `@media (prefers-reduced-motion: no-preference) { html.anim-ready:not([data-anim="off"]) .premiere-banner.home-premiere[data-song-slug="${safeSlug}"] .premiere-cover { animation: songGentleDrift 7.5s ease-in-out infinite; } }`
      );
    }
  }

  // --- 3. Произвольный CSS от ИИ / редактора ---
  if (design.customCss) {
    const scoped = scopeCustomCss(design.customCss, themeGate, safeSlug, target);
    if (scoped) rules.push(scoped);
  }

  return rules.join('\n');
}
