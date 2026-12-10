import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export interface HomeHeroPhoto {
  src: string;
  alt: string;
}

export interface HomeStatItem {
  id?: string;
  value: string;
  countAttr: string;
  label: string;
  href: string;
  external: boolean;
  icon: 'songs' | 'originals' | 'youtube' | 'yandex';
  ariaLabel?: string;
}

export interface HomeShortsConfig {
  eyebrow: string;
  title: string;
  description: string;
  platformLabel: string;
  updatedLabel: string;
  actionLabel: string;
  actionHref: string;
}

export interface HomePageData {
  heroEyebrow: string;
  heroIntro: string;
  aboutButtonLabel: string;
  aboutButtonHref: string;
  photos: HomeHeroPhoto[];
  stats: HomeStatItem[];
  shorts: HomeShortsConfig;
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

interface RawHomeDoc {
  heroEyebrow?: string;
  heroIntro?: string;
  aboutButtonLabel?: string;
  aboutButtonHref?: string;
  photos?: Array<{
    imageUrl?: string;
    localPath?: string;
    alt?: string;
  }>;
  shortsEyebrow?: string;
  shortsTitle?: string;
  shortsDescription?: string;
  shortsPlatformLabel?: string;
  shortsUpdatedLabel?: string;
  shortsActionLabel?: string;
  shortsActionHref?: string;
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
  showLiveCountdown: true,
  showPlatformLinks: true,
};

const QUERY = `*[_type == "homePage"] | order(_updatedAt desc)[0] {
  heroEyebrow,
  heroIntro,
  aboutButtonLabel,
  aboutButtonHref,
  photos[] {
    alt,
    localPath,
    "imageUrl": image.asset->url
  },
  shortsEyebrow,
  shortsTitle,
  shortsDescription,
  shortsPlatformLabel,
  shortsUpdatedLabel,
  shortsActionLabel,
  shortsActionHref,
  ${PAGE_BLOCKS_GROQ},
  seoTitle,
  seoDescription,
  ogTitle,
  ogDescription,
  "ogImageUrl": ogImage.asset->url
}`;

function resolveLocalOrUrl(path: string, base: string): string {
  const clean = path.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${base}${normalized}`;
}

function resolveHref(href: string, base: string): { href: string; external: boolean } {
  const clean = href.trim();
  if (/^https?:\/\//i.test(clean)) {
    return { href: clean, external: true };
  }
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return { href: `${base}${normalized}`, external: false };
}

export function getHomeDefaults(
  base: string,
  repertoireCount: number,
  originalsCount: number
): HomePageData {
  return {
    heroEyebrow: 'ПЕСНИ, КОТОРЫЕ МЫ ЛЮБИМ',
    heroIntro:
      'Привет, я Ника! На моих музыкальных эфирах звучат любимые песни, душевные мелодии и мои авторские композиции. Мне нравится открывать знакомую музыку заново и делиться с вами новыми песнями. Здесь можно выбрать композицию для ближайшего эфира, спеть вместе со мной и просто провести вечер в тёплой компании. Буду рада видеть вас в нашей клубничной семье! 🍓',
    aboutButtonLabel: 'Узнать обо мне',
    aboutButtonHref: `${base}/about/`,
    photos: [
      { src: `${base}/img/photo_2026-11-22_14-20-12.jpg`, alt: 'Ника Моисеева в студии звукозаписи' },
      { src: `${base}/img/photo_2026-11-22_14-26-13.jpg`, alt: 'Ника Моисеева — фото с музыкального мероприятия' },
      { src: `${base}/img/photo_2026-11-22_14-26-16.jpg`, alt: 'Ника Моисеева — фото с музыкального мероприятия' },
      { src: `${base}/img/news/yt-post-2026-10-20.webp`, alt: 'Ника Моисеева' },
      { src: `${base}/img/news/yt-post-2026-09-11.webp`, alt: 'Ника Моисеева' },
    ],
    stats: [
      {
        id: 'total',
        value: String(repertoireCount),
        countAttr: String(repertoireCount),
        label: 'Песни в репертуаре',
        href: `${base}/songs/`,
        external: false,
        icon: 'songs',
      },
      {
        value: String(originalsCount),
        countAttr: String(originalsCount),
        label: 'Авторских песен ',
        href: `${base}/originals/`,
        external: false,
        icon: 'originals',
      },
      {
        id: 'hero-views',
        value: '69,3 млн',
        countAttr: 'auto',
        label: 'Просмотров',
        href: `${base}/videos/`,
        external: false,
        icon: 'youtube',
        ariaLabel: 'Просмотры на YouTube',
      },
      {
        value: '21,3 тыс.',
        countAttr: 'auto',
        label: 'Слушателей в месяц',
        href: 'https://music.yandex.ru/artist/21014825',
        external: true,
        icon: 'yandex',
        ariaLabel: '21,3 тыс. слушателей в месяц на Яндекс Музыке (откроется в новой вкладке)',
      },
    ],
    shorts: {
      eyebrow: 'ПЕРЕВОДЫ И КАВЕРЫ',
      title: 'Песни без границ',
      description: 'Мировые хиты на русском и любимые песни в новом исполнении.',
      platformLabel: 'Смотреть на:',
      updatedLabel: 'Просмотры по данным YouTube на 23 ноября 2026 г.',
      actionLabel: 'Все переводы и каверы →',
      actionHref: `${base}/videos/`,
    },
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'Ника Моисеева — песни, каверы и музыкальные эфиры',
      description: 'Сайт певицы Ники Моисеевой: авторские песни, русские версии мировых хитов, каверы, музыкальные эфиры и заказ песен.',
      ogTitle: 'Ника Моисеева — Музыка от души',
      ogDescription: 'Авторские песни, музыкальные стримы и репертуар Ники Моисеевой. Выберите любимую песню и закажите её на эфире!',
      ogImage: '/img/og/home.jpg',
    },
  };
}

export async function getHomePage(
  base: string,
  repertoireCount: number,
  originalsCount: number
): Promise<HomePageData> {
  const defaults = getHomeDefaults(base, repertoireCount, originalsCount);

  let doc: RawHomeDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawHomeDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity homePage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity homePage fetch error:', err);
  }

  if (!doc) return defaults;

  const photos: HomeHeroPhoto[] = Array.isArray(doc.photos)
    ? doc.photos
        .filter((p) => p?.imageUrl || p?.localPath?.trim())
        .map((p) => {
          const src = p.imageUrl
            ? `${p.imageUrl}?w=1536&auto=format`
            : resolveLocalOrUrl(p.localPath!, base);
          return {
            src,
            alt: p.alt?.trim() || 'Ника Моисеева',
          };
        })
    : [];

  const aboutHref = doc.aboutButtonHref?.trim()
    ? resolveHref(doc.aboutButtonHref, base).href
    : defaults.aboutButtonHref;

  const shortsHref = doc.shortsActionHref?.trim()
    ? resolveHref(doc.shortsActionHref, base).href
    : defaults.shorts.actionHref;

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    heroEyebrow: doc.heroEyebrow?.trim() || defaults.heroEyebrow,
    heroIntro: doc.heroIntro?.trim() || defaults.heroIntro,
    aboutButtonLabel: doc.aboutButtonLabel?.trim() || defaults.aboutButtonLabel,
    aboutButtonHref: aboutHref,
    photos: doc.photos ? (photos.length > 0 ? photos : defaults.photos) : defaults.photos,
    stats: defaults.stats,
    shorts: {
      eyebrow: doc.shortsEyebrow?.trim() ?? defaults.shorts.eyebrow,
      title: doc.shortsTitle?.trim() || defaults.shorts.title,
      description: doc.shortsDescription?.trim() ?? defaults.shorts.description,
      platformLabel: doc.shortsPlatformLabel?.trim() ?? defaults.shorts.platformLabel,
      updatedLabel: doc.shortsUpdatedLabel?.trim() || defaults.shorts.updatedLabel,
      actionLabel: doc.shortsActionLabel?.trim() || defaults.shorts.actionLabel,
      actionHref: shortsHref,
    },
    blocks: resolvePageBlocks(doc.blocks, DEFAULT_BLOCKS),
    seo: {
      title: seoTitle,
      description: seoDescription,
      ogTitle: doc.ogTitle?.trim() || seoTitle,
      ogDescription: doc.ogDescription?.trim() || seoDescription,
      ogImage: doc.ogImageUrl ? `${doc.ogImageUrl}?w=1200&h=630&fit=crop&auto=format` : defaults.seo.ogImage,
    },
  };
}
