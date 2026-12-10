import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export interface VideosPageData {
  catalogLinkLabel: string;
  catalogLinkHref: string;
  catalogLinkExternal: boolean;
  platformLabel: string;
  vkNotice: string;
  tabShortsLabel: string;
  tabPerformancesLabel: string;
  tabMomentsLabel: string;
  shorts: {
    eyebrow: string;
    title: string;
    description: string;
    totalLabel: string;
    channelLabel: string;
    channelUrl: string;
  };
  performances: {
    eyebrow: string;
    title: string;
    description: string;
    totalLabel: string;
    playerButtonLabel: string;
    playerButtonHref: string;
    playerButtonExternal: boolean;
  };
  moments: {
    eyebrow: string;
    title: string;
    description: string;
    totalLabel: string;
  };
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

interface RawVideosPageDoc {
  catalogLinkLabel?: string;
  catalogLinkHref?: string;
  platformLabel?: string;
  vkNotice?: string;
  tabShortsLabel?: string;
  tabPerformancesLabel?: string;
  tabMomentsLabel?: string;
  shortsEyebrow?: string;
  shortsTitle?: string;
  shortsDescription?: string;
  shortsTotalLabel?: string;
  shortsChannelLabel?: string;
  shortsChannelUrl?: string;
  performancesEyebrow?: string;
  performancesTitle?: string;
  performancesDescription?: string;
  performancesTotalLabel?: string;
  playerButtonLabel?: string;
  playerButtonHref?: string;
  momentsEyebrow?: string;
  momentsTitle?: string;
  momentsDescription?: string;
  momentsTotalLabel?: string;
  blocks?: RawPageBlocks;
  seoTitle?: string;
  seoDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImageUrl?: string;
}

const PROJECT_ID = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'xee3vn34';
const DATASET = import.meta.env.PUBLIC_SANITY_DATASET || 'production';
const API_VERSION = '2024-01-01';

const DEFAULT_BLOCKS: PageBlocksConfig = {
  showPremiere: true,
  showLiveCountdown: false,
  showPlatformLinks: true,
};

const QUERY = `*[_type == "videosPage"] | order(_updatedAt desc)[0] {
  catalogLinkLabel,
  catalogLinkHref,
  platformLabel,
  vkNotice,
  tabShortsLabel,
  tabPerformancesLabel,
  tabMomentsLabel,
  shortsEyebrow,
  shortsTitle,
  shortsDescription,
  shortsTotalLabel,
  shortsChannelLabel,
  shortsChannelUrl,
  performancesEyebrow,
  performancesTitle,
  performancesDescription,
  performancesTotalLabel,
  playerButtonLabel,
  playerButtonHref,
  momentsEyebrow,
  momentsTitle,
  momentsDescription,
  momentsTotalLabel,
  ${PAGE_BLOCKS_GROQ},
  seoTitle,
  seoDescription,
  ogTitle,
  ogDescription,
  "ogImageUrl": ogImage.asset->url
}`;

function resolveHref(href: string, base: string): { href: string; external: boolean } {
  const clean = href.trim();
  if (/^https?:\/\//i.test(clean)) {
    return { href: clean, external: true };
  }
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return { href: `${base}${normalized}`, external: false };
}

function getDefaults(base: string): VideosPageData {
  return {
    catalogLinkLabel: '♫ Музыкальный каталог — песни и их истории →',
    catalogLinkHref: `${base}/music/`,
    catalogLinkExternal: false,
    platformLabel: 'Смотреть на:',
    vkNotice: 'Для этой вкладки каталог VK Видео ещё не подготовлен. Пока доступны записи YouTube.',
    tabShortsLabel: 'Шортсы',
    tabPerformancesLabel: 'Песни из эфиров',
    tabMomentsLabel: 'Моменты эфиров',
    shorts: {
      eyebrow: 'ПЕРЕВОДЫ, КАВЕРЫ И АВТОРСКИЕ ПЕСНИ',
      title: 'Песни без границ',
      description: 'Мировые хиты на русском, любимые песни в новом исполнении и мои авторские композиции.',
      totalLabel: 'просмотров роликов YouTube в коллекции',
      channelLabel: 'Все Shorts на YouTube →',
      channelUrl: 'https://www.youtube.com/@nikamoiseeva/shorts',
    },
    performances: {
      eyebrow: 'МУЗЫКА В ПРЯМОМ ЭФИРЕ',
      title: 'Песни из эфиров',
      description: 'Найдите любимую песню и послушайте её исполнение на записи эфира.',
      totalLabel: 'исполнений в архиве',
      playerButtonLabel: '▶ Видеоплеер',
      playerButtonHref: `${base}/video-player/`,
      playerButtonExternal: false,
    },
    moments: {
      eyebrow: 'КЛУБНИЧНЫЕ ИСТОРИИ',
      title: 'Моменты эфиров',
      description: 'Весёлые курьёзы, неожиданные истории и тёплые мгновения наших музыкальных встреч.',
      totalLabel: 'моментов в коллекции',
    },
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'Переводы песен, каверы и видео — Ника Моисеева',
      description:
        'Песни на русском языке, переводы мировых хитов, каверы, авторские композиции и записи музыкальных эфиров Ники Моисеевой.',
      ogTitle: 'Мои видео — Ника Моисеева',
      ogDescription: 'Музыкальные шортсы, каверы и песни из эфиров Ники Моисеевой.',
      ogImage: '/img/og/videos.jpg',
    },
  };
}

export async function getVideosPage(base: string): Promise<VideosPageData> {
  const defaults = getDefaults(base);

  let doc: RawVideosPageDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawVideosPageDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity videosPage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity videosPage fetch error:', err);
  }

  if (!doc) return defaults;

  const catalogLink = doc.catalogLinkHref?.trim()
    ? resolveHref(doc.catalogLinkHref, base)
    : { href: defaults.catalogLinkHref, external: defaults.catalogLinkExternal };

  const playerButton = doc.playerButtonHref?.trim()
    ? resolveHref(doc.playerButtonHref, base)
    : { href: defaults.performances.playerButtonHref, external: defaults.performances.playerButtonExternal };

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    catalogLinkLabel: doc.catalogLinkLabel?.trim() ?? defaults.catalogLinkLabel,
    catalogLinkHref: catalogLink.href,
    catalogLinkExternal: catalogLink.external,
    platformLabel: doc.platformLabel?.trim() ?? defaults.platformLabel,
    vkNotice: doc.vkNotice?.trim() || defaults.vkNotice,
    tabShortsLabel: doc.tabShortsLabel?.trim() || defaults.tabShortsLabel,
    tabPerformancesLabel: doc.tabPerformancesLabel?.trim() || defaults.tabPerformancesLabel,
    tabMomentsLabel: doc.tabMomentsLabel?.trim() || defaults.tabMomentsLabel,
    shorts: {
      eyebrow: doc.shortsEyebrow?.trim() ?? defaults.shorts.eyebrow,
      title: doc.shortsTitle?.trim() || defaults.shorts.title,
      description: doc.shortsDescription?.trim() ?? defaults.shorts.description,
      totalLabel: doc.shortsTotalLabel?.trim() || defaults.shorts.totalLabel,
      channelLabel: doc.shortsChannelLabel?.trim() || defaults.shorts.channelLabel,
      channelUrl: doc.shortsChannelUrl?.trim() || defaults.shorts.channelUrl,
    },
    performances: {
      eyebrow: doc.performancesEyebrow?.trim() ?? defaults.performances.eyebrow,
      title: doc.performancesTitle?.trim() || defaults.performances.title,
      description: doc.performancesDescription?.trim() ?? defaults.performances.description,
      totalLabel: doc.performancesTotalLabel?.trim() || defaults.performances.totalLabel,
      playerButtonLabel: doc.playerButtonLabel?.trim() ?? defaults.performances.playerButtonLabel,
      playerButtonHref: playerButton.href,
      playerButtonExternal: playerButton.external,
    },
    moments: {
      eyebrow: doc.momentsEyebrow?.trim() ?? defaults.moments.eyebrow,
      title: doc.momentsTitle?.trim() || defaults.moments.title,
      description: doc.momentsDescription?.trim() ?? defaults.moments.description,
      totalLabel: doc.momentsTotalLabel?.trim() || defaults.moments.totalLabel,
    },
    blocks: resolvePageBlocks(doc.blocks, DEFAULT_BLOCKS),
    seo: {
      title: seoTitle,
      description: seoDescription,
      ogTitle: doc.ogTitle?.trim() || seoTitle,
      ogDescription: doc.ogDescription?.trim() || seoDescription,
      ogImage: doc.ogImageUrl
        ? `${doc.ogImageUrl}?w=1200&h=630&fit=crop&auto=format`
        : defaults.seo.ogImage,
    },
  };
}
