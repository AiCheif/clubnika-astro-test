import { normalizeSongDesign, OKAYANNAYA_DEFAULT_DESIGN, type SongDesignData } from './song-design';

export interface PresavePlatform {
  title: string;
  url: string;
  iconDomain?: string;
}

export interface ListenPlatform {
  title: string;
  url: string;
  iconDomain?: string;
}

export interface ReleaseSnippets {
  youtubeNew?: string;
  vkNew?: string;
  tiktokNew?: string;
  previewNew?: string;
  youtube?: string;
  vk?: string;
  tiktok?: string;
  previewFirst?: string;
}

export interface ReleaseData {
  _id: string;
  title: string;
  slug: string;
  shortSlug?: string;
  isFeatured: boolean;
  hasPage: boolean;
  showInCatalog: boolean;
  availableForOrder: boolean;
  catalogOrder?: number;
  date: string;
  dateLabel?: string;
  catalogDescription?: string;
  cover: string;
  ogImage?: string;
  description: string;
  releasedDescription: string;
  presave?: string;
  listenUrl?: string;
  boostyPrerelease?: string;
  presavePlatforms: PresavePlatform[];
  platforms: ListenPlatform[];
  snippets: ReleaseSnippets;
  story: string;
  teaser: string;
  videoUrl?: string;
  showFanClips: boolean;
  hashtag: string;
  vkSound: string;
  youtubeSound: string;
  tiktokSound: string;
  showAchievements: boolean;
  songDesign: SongDesignData;
}

const SANITY_PROJECT_ID = 'xee3vn34';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2024-01-01';

export const RESERVED_SLUGS = new Set([
  'about',
  'news',
  'originals',
  'release',
  'signs',
  'songs',
  'support',
  'videos',
  'video-player',
  'music',
  'index',
  '404',
]);

const FALLBACK_RELEASES: ReleaseData[] = [
  {
    _id: 'fallback-okayannaya',
    title: 'Окаянная',
    slug: 'okayannaya',
    shortSlug: 'okayannaya',
    isFeatured: true,
    hasPage: true,
    showInCatalog: true,
    availableForOrder: true,
    date: '2026-12-11T00:00:00+03:00',
    cover: 'img/e9f858e6-d85e-4b1c-a06a-dab8897f6c3e_1120_1120.jpeg',
    ogImage: '/img/og/release.jpg',
    description: 'Очень жду, когда вы услышите «Окаянную»! 🍓',
    releasedDescription: 'Спасибо, что разделяете этот момент со мной! 🍓',
    presave: 'https://band.link/dcUeW',
    listenUrl: '',
    boostyPrerelease: 'https://boosty.to/clubnika',
    presavePlatforms: [
      {
        title: 'Яндекс Музыка',
        url: 'https://band.link/save-presave?type=yandex&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https://band.link/dcUeW',
        iconDomain: 'music.yandex.ru',
      },
      {
        title: 'КИОН Музыка',
        url: 'https://band.link/save-presave?type=mts&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https%3A%2F%2Fband.link%2FdcUeW',
        iconDomain: 'music.mts.ru',
      },
      {
        title: 'VK Музыка',
        url: 'https://band.link/save-presave?type=vkmusic&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https%3A%2F%2Fband.link%2FdcUeW',
        iconDomain: 'music.vk.com',
      },
      {
        title: 'Spotify',
        url: 'https://accounts.spotify.com/authorize?response_type=code&client_id=b4a316c64a59474d976ffc5dbf6e25e0&scope=user-follow-modify%20user-read-email%20user-library-modify&redirect_uri=https://band.link/spotify&state=undefined%7Chttps%3A%2F%2Fband.link%2FdcUeW%7C4660285199996%7CdcUeW',
        iconDomain: 'spotify',
      },
      {
        title: 'Apple Music',
        url: 'https://band.link/dcUeW',
        iconDomain: 'music.apple.com',
      },
    ],
    platforms: [],
    snippets: {
      youtubeNew: 'https://www.youtube.com/shorts/CehR7wqdMgI',
      vkNew: 'https://vk.ru/clip-211665841_456240307?c=1',
      tiktokNew: 'https://vt.tiktok.com/ZSsXh7M8N/',
      previewNew: 'img/release-snippet-new.jpg',
      youtube: 'https://youtube.com/shorts/4_LbOZCFSVM',
      vk: 'https://vk.ru/clip-211665841_456240296?c=1',
      tiktok: 'https://vt.tiktok.com/ZSsDpAdUt/',
      previewFirst: 'img/release-snippet-first.jpg',
    },
    story: '',
    teaser: '',
    showFanClips: true,
    hashtag: '#ПоёмСНикой',
    vkSound: '',
    youtubeSound: '',
    tiktokSound: '',
    showAchievements: true,
    songDesign: { ...OKAYANNAYA_DEFAULT_DESIGN },
  },
];

export function resolvePlatformIconDomain(title: string, url: string, explicitDomain?: string): string {
  const direct = String(explicitDomain ?? '').trim();
  if (direct) return direct;
  const t = String(title ?? '').trim().toLowerCase();
  const u = String(url ?? '').trim().toLowerCase();
  if (t.includes('spotify') || u.includes('spotify.com')) return 'spotify';
  if (t.includes('яндекс') || t.includes('yandex') || u.includes('yandex.')) return 'music.yandex.ru';
  if (t.includes('vk') || t.includes('вк') || u.includes('vk.com') || u.includes('vk.ru')) return 'music.vk.com';
  if (t.includes('apple') || u.includes('apple.com')) return 'music.apple.com';
  if (t.includes('кион') || t.includes('kion') || t.includes('мтс') || t.includes('mts') || u.includes('mts.ru')) return 'music.mts.ru';
  if (t.includes('звук') || t.includes('zvuk') || u.includes('zvuk.com')) return 'zvuk.com';
  if (t.includes('youtube') || u.includes('youtube.com') || u.includes('youtu.be')) return 'music.youtube.com';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host && !host.includes('band.link')) return host;
  } catch {}
  return '';
}

function cleanSlug(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '');
}

function normalizeSanityRelease(raw: any): ReleaseData | null {
  if (!raw || typeof raw !== 'object') return null;
  const slug = cleanSlug(raw.slug);
  const title = String(raw.title ?? '').trim();
  if (!slug || !title || !/^[a-z0-9-]+$/.test(slug)) return null;

  const shortRaw = cleanSlug(raw.shortSlug);
  const shortSlug =
    shortRaw && /^[a-z0-9-]+$/.test(shortRaw) && !RESERVED_SLUGS.has(shortRaw)
      ? shortRaw
      : undefined;

  const coverBase = typeof raw.coverUrl === 'string' && raw.coverUrl.trim() ? raw.coverUrl.trim() : '';
  const coverPath = typeof raw.coverPath === 'string' && raw.coverPath.trim() ? raw.coverPath.trim() : '';
  const cover = coverBase
    ? `${coverBase}?w=1120&auto=format`
    : coverPath || (slug === 'okayannaya' ? 'img/e9f858e6-d85e-4b1c-a06a-dab8897f6c3e_1120_1120.jpeg' : '');

  const ogBase = typeof raw.ogImageUrl === 'string' && raw.ogImageUrl.trim() ? raw.ogImageUrl.trim() : '';
  const ogImage = ogBase
    ? `${ogBase}?w=1200&h=630&fit=crop&auto=format`
    : coverBase
      ? `${coverBase}?w=1200&h=630&fit=crop&auto=format`
      : '/img/og/release.jpg';

  const previewNew =
    typeof raw.snippetNewPreviewUrl === 'string' && raw.snippetNewPreviewUrl.trim()
      ? `${raw.snippetNewPreviewUrl.trim()}?w=720&auto=format`
      : '';
  const previewFirst =
    typeof raw.snippetFirstPreviewUrl === 'string' && raw.snippetFirstPreviewUrl.trim()
      ? `${raw.snippetFirstPreviewUrl.trim()}?w=720&auto=format`
      : '';

  const presavePlatforms: PresavePlatform[] = Array.isArray(raw.presavePlatforms)
    ? raw.presavePlatforms
        .filter((p: any) => p && typeof p.title === 'string' && typeof p.url === 'string' && p.url.trim())
        .map((p: any) => ({
          title: p.title.trim(),
          url: p.url.trim(),
          iconDomain: typeof p.iconDomain === 'string' ? p.iconDomain.trim() : undefined,
        }))
    : [];

  const platforms: ListenPlatform[] = Array.isArray(raw.platforms)
    ? raw.platforms
        .filter((p: any) => p && typeof p.title === 'string' && typeof p.url === 'string' && p.url.trim())
        .map((p: any) => {
          const title = p.title.trim();
          const url = p.url.trim();
          const iconDomain = resolvePlatformIconDomain(title, url, typeof p.iconDomain === 'string' ? p.iconDomain : undefined);
          return {
            title,
            url,
            ...(iconDomain ? { iconDomain } : {}),
          };
        })
    : [];

  const hashtagRaw = typeof raw.hashtag === 'string' && raw.hashtag.trim() ? raw.hashtag.trim() : '#ПоёмСНикой';
  const hashtag = hashtagRaw.startsWith('#') ? hashtagRaw : `#${hashtagRaw}`;

  const hasRichPageData = Boolean(
    Boolean(raw.isFeatured) ||
      (typeof raw.story === 'string' && raw.story.trim()) ||
      (typeof raw.presave === 'string' && raw.presave.trim()) ||
      platforms.length > 0 ||
      (typeof raw.snippetNew?.youtube === 'string' && raw.snippetNew.youtube.trim()) ||
      (typeof raw.snippetNew?.vk === 'string' && raw.snippetNew.vk.trim()) ||
      (typeof raw.snippetFirst?.youtube === 'string' && raw.snippetFirst.youtube.trim()) ||
      (typeof raw.snippetFirst?.vk === 'string' && raw.snippetFirst.vk.trim())
  );
  const hasPage = typeof raw.hasPage === 'boolean' ? raw.hasPage : hasRichPageData;

  return {
    _id: String(raw._id || slug),
    title,
    slug,
    shortSlug,
    isFeatured: Boolean(raw.isFeatured),
    hasPage,
    showInCatalog: raw.showInCatalog !== false,
    availableForOrder: raw.availableForOrder !== false,
    catalogOrder: typeof raw.catalogOrder === 'number' && Number.isFinite(raw.catalogOrder) ? raw.catalogOrder : undefined,
    date: typeof raw.date === 'string' && raw.date.trim() ? raw.date.trim() : '2026-12-11T00:00:00+03:00',
    dateLabel: typeof raw.dateLabel === 'string' ? raw.dateLabel.trim() : '',
    catalogDescription: typeof raw.catalogDescription === 'string' ? raw.catalogDescription.trim() : '',
    cover,
    ogImage,
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : `Очень жду, когда вы услышите «${title}»! 🍓`,
    releasedDescription:
      typeof raw.releasedDescription === 'string' && raw.releasedDescription.trim()
        ? raw.releasedDescription.trim()
        : 'Спасибо, что разделяете этот момент со мной! 🍓',
    presave: typeof raw.presave === 'string' ? raw.presave.trim() : '',
    listenUrl: typeof raw.listenUrl === 'string' ? raw.listenUrl.trim() : '',
    boostyPrerelease: typeof raw.boostyPrerelease === 'string' ? raw.boostyPrerelease.trim() : '',
    presavePlatforms,
    platforms,
    snippets: {
      youtubeNew: typeof raw.snippetNew?.youtube === 'string' ? raw.snippetNew.youtube.trim() : '',
      vkNew: typeof raw.snippetNew?.vk === 'string' ? raw.snippetNew.vk.trim() : '',
      tiktokNew: typeof raw.snippetNew?.tiktok === 'string' ? raw.snippetNew.tiktok.trim() : '',
      previewNew,
      youtube: typeof raw.snippetFirst?.youtube === 'string' ? raw.snippetFirst.youtube.trim() : '',
      vk: typeof raw.snippetFirst?.vk === 'string' ? raw.snippetFirst.vk.trim() : '',
      tiktok: typeof raw.snippetFirst?.tiktok === 'string' ? raw.snippetFirst.tiktok.trim() : '',
      previewFirst,
    },
    story: typeof raw.story === 'string' ? raw.story.trim() : '',
    teaser: typeof raw.teaser === 'string' ? raw.teaser.trim() : '',
    videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl.trim() : '',
    showFanClips: raw.showFanClips !== false,
    hashtag,
    vkSound: typeof raw.vkSound === 'string' ? raw.vkSound.trim() : '',
    youtubeSound: typeof raw.youtubeSound === 'string' ? raw.youtubeSound.trim() : '',
    tiktokSound: typeof raw.tiktokSound === 'string' ? raw.tiktokSound.trim() : '',
    showAchievements: raw.showAchievements !== false,
    songDesign: normalizeSongDesign(raw.songDesign, slug),
  };
}

let cachedBuildReleases: Promise<ReleaseData[]> | null = null;

async function fetchReleasesFromSanity(): Promise<ReleaseData[]> {
  try {
    const groq = `*[_type == "release" && defined(slug.current)] | order(isFeatured desc, date desc) {
      _id,
      title,
      "slug": slug.current,
      shortSlug,
      isFeatured,
      hasPage,
      showInCatalog,
      availableForOrder,
      catalogOrder,
      date,
      dateLabel,
      catalogDescription,
      "coverUrl": cover.asset->url,
      coverPath,
      "ogImageUrl": ogImage.asset->url,
      description,
      releasedDescription,
      presave,
      listenUrl,
      boostyPrerelease,
      presavePlatforms[] { title, url, iconDomain },
      platforms[] { title, url },
      snippetNew { youtube, vk, tiktok },
      "snippetNewPreviewUrl": snippetNew.preview.asset->url,
      snippetFirst { youtube, vk, tiktok },
      "snippetFirstPreviewUrl": snippetFirst.preview.asset->url,
      story,
      teaser,
      videoUrl,
      showFanClips,
      hashtag,
      vkSound,
      youtubeSound,
      tiktokSound,
      showAchievements,
      songDesign {
        enabled,
        excludedThemes,
        keepDecorOnExcludedThemes,
        bgStart,
        bgEnd,
        overlayColor,
        textColor,
        mutedColor,
        titleColor,
        accentColor,
        glowColor,
        ctaStyle,
        coverBlurOpacity,
        "decorDesktopUrl": decorDesktop.asset->url,
        "decorMobileUrl": decorMobile.asset->url,
        decorPosition,
        decorSize,
        decorOpacity,
        motion,
        customCss
      }
    }`;
    const res = await fetch(
      `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`
    );
    if (!res.ok) return FALLBACK_RELEASES;
    const json = await res.json();
    const list = Array.isArray(json.result)
      ? json.result.map(normalizeSanityRelease).filter((x: ReleaseData | null): x is ReleaseData => Boolean(x))
      : [];
    if (!list.length) return FALLBACK_RELEASES;
    return list;
  } catch (err) {
    console.error('Sanity releases fetch error:', err);
    return FALLBACK_RELEASES;
  }
}

export function getReleases(): Promise<ReleaseData[]> {
  if (import.meta.env.DEV) {
    return fetchReleasesFromSanity();
  }
  if (!cachedBuildReleases) {
    cachedBuildReleases = fetchReleasesFromSanity();
  }
  return cachedBuildReleases;
}

export async function getFeaturedRelease(): Promise<ReleaseData | null> {
  const releases = await getReleases();
  return releases.find((item) => item.isFeatured) ?? null;
}

export async function getPageReleases(): Promise<ReleaseData[]> {
  const releases = await getReleases();
  return releases.filter((item) => item.isFeatured || item.hasPage);
}

export async function getCatalogOriginals(): Promise<ReleaseData[]> {
  const releases = await getReleases();
  return releases
    .filter((item) => item.isFeatured || item.showInCatalog)
    .slice()
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      const ao = a.catalogOrder ?? Number.POSITIVE_INFINITY;
      const bo = b.catalogOrder ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      const ad = Date.parse(a.date) || 0;
      const bd = Date.parse(b.date) || 0;
      return bd - ad;
    });
}

export async function getShortAliasReleases(): Promise<ReleaseData[]> {
  const releases = await getPageReleases();
  const seen = new Set<string>();
  return releases.filter((item) => {
    if (!item.shortSlug || RESERVED_SLUGS.has(item.shortSlug) || seen.has(item.shortSlug)) {
      return false;
    }
    seen.add(item.shortSlug);
    return true;
  });
}

export function resolveReleaseAsset(src: string | undefined, base: string): string {
  const val = String(src ?? '').trim();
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

export function resolveOgImageUrl(src: string | undefined, base: string, siteOrigin: URL | string): string {
  const resolved = resolveReleaseAsset(src || '/img/og/release.jpg', base);
  return new URL(resolved, siteOrigin).href;
}

export function toClientOriginalItem(release: ReleaseData, base: string) {
  const listenUrl =
    release.listenUrl ||
    release.platforms[0]?.url ||
    (release.isFeatured ? '' : release.presave || '');
  const parsedDate = Date.parse(release.date);
  const autoDateLabel =
    !release.dateLabel && Number.isFinite(parsedDate) && release.date >= '2026-07-01'
      ? new Intl.DateTimeFormat('ru-RU', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'Europe/Moscow',
        })
          .format(parsedDate)
          .replace(/\s*г\.?$/u, '')
      : '';
  const hasDetailPage = Boolean(release.isFeatured || release.hasPage);
  return {
    slug: release.slug,
    title: release.title,
    pageUrl: `${base}/originals/${release.slug}/`,
    isFeatured: release.isFeatured,
    date: release.date,
    dateLabel: release.dateLabel || autoDateLabel,
    datetime: release.date ? release.date.slice(0, 10) : '',
    cover: resolveReleaseAsset(release.cover, base),
    description: release.catalogDescription || '',
    listenUrl,
    presave: release.presave || '',
    videoUrl: release.videoUrl || '',
    availableForOrder: release.availableForOrder,
    hasDetailPage,
  };
}

export function toClientReleaseConfig(release: ReleaseData, base: string) {
  return {
    slug: release.slug,
    pageUrl: `${base}/originals/${release.slug}/`,
    title: release.title,
    description: release.description,
    releasedDescription: release.releasedDescription,
    date: release.date,
    cover: resolveReleaseAsset(release.cover, base),
    presave: release.presave || '',
    listenUrl: release.listenUrl || '',
    boostyPrerelease: release.boostyPrerelease || '',
    snippets: {
      youtubeNew: release.snippets.youtubeNew || '',
      vkNew: release.snippets.vkNew || '',
      tiktokNew: release.snippets.tiktokNew || '',
      vk: release.snippets.vk || '',
      youtube: release.snippets.youtube || '',
      tiktok: release.snippets.tiktok || '',
    },
    story: release.story || '',
    teaser: release.teaser || '',
    tiktokSound: release.tiktokSound || '',
    youtubeSound: release.youtubeSound || '',
    vkSound: release.vkSound || '',
    platforms: release.platforms,
  };
}
