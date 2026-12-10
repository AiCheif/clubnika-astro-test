import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export type NewsChannelPlatform = 'telegram' | 'boosty' | 'vk' | 'youtube' | 'custom';
export type NewsPostSource = 'vk' | 'youtube' | 'telegram' | 'site';

export interface NewsChannelLink {
  platform: NewsChannelPlatform;
  title: string;
  description: string;
  actionLabel: string;
  url: string;
}

export interface NewsFeedConfig {
  showLegacyYoutubePosts: boolean;
  showDailyStats: boolean;
  showSignAlbums: boolean;
}

export interface NewsPageData {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  channelLinks: NewsChannelLink[];
  moreButtonLabel: string;
  feedConfig: NewsFeedConfig;
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

export interface SanityNewsPost {
  type: 'sanity';
  id: string;
  source: NewsPostSource;
  date: string;
  title: string;
  paragraphs: string[];
  image: string;
  url: string;
  actionLabel: string;
  vkEmbed: string;
}

interface RawNewsPageDoc {
  heroEyebrow?: string;
  heroTitle?: string;
  heroDescription?: string;
  channelLinks?: Array<{
    platform?: string;
    title?: string;
    description?: string;
    actionLabel?: string;
    url?: string;
    enabled?: boolean;
  }>;
  moreButtonLabel?: string;
  showLegacyYoutubePosts?: boolean;
  showDailyStats?: boolean;
  showSignAlbums?: boolean;
  blocks?: RawPageBlocks;
  seoTitle?: string;
  seoDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImageUrl?: string;
}

interface RawNewsDoc {
  _id?: string;
  source?: string;
  date?: string;
  title?: string;
  text?: string;
  url?: string;
  actionLabel?: string;
  vkEmbed?: string;
  imageUrl?: string;
}

const PROJECT_ID = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'xee3vn34';
const DATASET = import.meta.env.PUBLIC_SANITY_DATASET || 'production';
const API_VERSION = '2024-01-01';

const DEFAULT_BLOCKS: PageBlocksConfig = {
  showPremiere: true,
  showLiveCountdown: true,
  showPlatformLinks: true,
};

const PAGE_QUERY = `*[_type == "newsPage"] | order(_updatedAt desc)[0] {
  heroEyebrow,
  heroTitle,
  heroDescription,
  channelLinks[] {
    platform,
    title,
    description,
    actionLabel,
    url,
    enabled
  },
  moreButtonLabel,
  showLegacyYoutubePosts,
  showDailyStats,
  showSignAlbums,
  ${PAGE_BLOCKS_GROQ},
  seoTitle,
  seoDescription,
  ogTitle,
  ogDescription,
  "ogImageUrl": ogImage.asset->url
}`;

const POSTS_QUERY = `*[_type == "news"] | order(date desc, _createdAt desc) {
  _id,
  source,
  date,
  title,
  text,
  url,
  actionLabel,
  vkEmbed,
  "imageUrl": image.asset->url
}`;

function normalizePlatform(raw?: string): NewsChannelPlatform {
  if (raw === 'telegram' || raw === 'boosty' || raw === 'vk' || raw === 'youtube') return raw;
  return 'custom';
}

function normalizeSource(raw?: string, url?: string): NewsPostSource {
  if (raw === 'vk' || raw === 'youtube' || raw === 'telegram' || raw === 'site') return raw;
  const cleanUrl = (url || '').trim();
  if (/vk\.(?:com|ru)|vkvideo\.ru/i.test(cleanUrl)) return 'vk';
  if (/youtube\.com|youtu\.be/i.test(cleanUrl)) return 'youtube';
  if (/t\.me|telegram\.me/i.test(cleanUrl)) return 'telegram';
  return 'site';
}

function getDefaults(): NewsPageData {
  return {
    heroEyebrow: 'ЛЕНТА И АНОНСЫ',
    heroTitle: 'Новости канала',
    heroDescription: 'Свежие анонсы стримов, закулисье и записи с YouTube-канала.',
    channelLinks: [
      {
        platform: 'telegram',
        title: 'Telegram',
        description: 'Свежие новости, анонсы эфиров и общение',
        actionLabel: 'Перейти в канал ↗',
        url: 'https://t.me/nikamoiseeva',
      },
      {
        platform: 'boosty',
        title: 'Boosty',
        description: 'Эксклюзивные материалы и песни до премьеры',
        actionLabel: 'Заглянуть на Boosty ↗',
        url: 'https://boosty.to/clubnika',
      },
    ],
    moreButtonLabel: 'Показать ещё записи',
    feedConfig: {
      showLegacyYoutubePosts: true,
      showDailyStats: true,
      showSignAlbums: true,
    },
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'Новости — Ника Моисеева',
      description: 'Новости, анонсы эфиров и записи с YouTube-канала Ники Моисеевой.',
      ogTitle: 'Новости и анонсы — Ника Моисеева',
      ogDescription:
        'Свежие новости, анонсы прямых эфиров, релизы и записи с YouTube-канала Ники Моисеевой.',
      ogImage: '/img/og/news.jpg',
    },
  };
}

export async function getNewsPage(): Promise<NewsPageData> {
  const defaults = getDefaults();

  let doc: RawNewsPageDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(PAGE_QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawNewsPageDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity newsPage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity newsPage fetch error:', err);
  }

  if (!doc) return defaults;

  const channelLinks: NewsChannelLink[] = Array.isArray(doc.channelLinks)
    ? doc.channelLinks
        .filter((c) => c?.enabled !== false && c?.title?.trim() && c?.url?.trim())
        .map((c) => ({
          platform: normalizePlatform(c.platform),
          title: c.title!.trim(),
          description: c.description?.trim() || '',
          actionLabel: c.actionLabel?.trim() || 'Перейти ↗',
          url: c.url!.trim(),
        }))
    : [];

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    heroEyebrow: doc.heroEyebrow?.trim() ?? defaults.heroEyebrow,
    heroTitle: doc.heroTitle?.trim() || defaults.heroTitle,
    heroDescription: doc.heroDescription?.trim() ?? defaults.heroDescription,
    channelLinks: doc.channelLinks ? channelLinks : defaults.channelLinks,
    moreButtonLabel: doc.moreButtonLabel?.trim() || defaults.moreButtonLabel,
    feedConfig: {
      showLegacyYoutubePosts: doc.showLegacyYoutubePosts ?? defaults.feedConfig.showLegacyYoutubePosts,
      showDailyStats: doc.showDailyStats ?? defaults.feedConfig.showDailyStats,
      showSignAlbums: doc.showSignAlbums ?? defaults.feedConfig.showSignAlbums,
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

export async function getSanityNewsPosts(): Promise<SanityNewsPost[]> {
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(POSTS_QUERY)}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.error('Sanity news HTTP error:', res.status, await res.text());
      return [];
    }
    const json = (await res.json()) as { result?: RawNewsDoc[] };
    const docs = Array.isArray(json.result) ? json.result : [];

    return docs
      .map((doc, idx): SanityNewsPost | null => {
        const title = doc.title?.trim() || '';
        const paragraphs = typeof doc.text === 'string'
          ? doc.text
              .split(/\r?\n\s*\r?\n|\r?\n/)
              .map((p) => p.trim())
              .filter(Boolean)
          : [];
        const image = doc.imageUrl ? `${doc.imageUrl}?w=1200&auto=format` : '';
        const vkEmbed = doc.vkEmbed?.trim() || '';
        const postUrl = doc.url?.trim() || '';
        const date = doc.date?.trim() || '';

        if (!title && paragraphs.length === 0 && !image && !vkEmbed) return null;

        return {
          type: 'sanity',
          id: doc._id || `sanity_news_${idx}`,
          source: normalizeSource(doc.source, postUrl),
          date,
          title,
          paragraphs,
          image,
          url: postUrl,
          actionLabel: doc.actionLabel?.trim() || '',
          vkEmbed,
        };
      })
      .filter((item): item is SanityNewsPost => item !== null);
  } catch (err) {
    console.error('Sanity news fetch error:', err);
    return [];
  }
}
