import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export interface AboutAction {
  label: string;
  href: string;
  variant: 'primary' | 'outline';
  isExternal: boolean;
}

export interface AboutShortItem {
  title: string;
  subtitle: string;
  url: string;
  previewSrc: string;
  fallbackPreviewSrc: string;
}

export interface AboutPhotoItem {
  caption: string;
  thumbSrc: string;
  fullSrc: string;
}

export interface AboutPageData {
  heroEyebrow: string;
  heroTitle: string;
  heroParagraphs: string[];
  heroActions: AboutAction[];
  showShorts: boolean;
  shortsEyebrow: string;
  shortsTitle: string;
  shortsSubtitle: string;
  shorts: AboutShortItem[];
  showGallery: boolean;
  galleryTitle: string;
  photos: AboutPhotoItem[];
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

interface RawAboutDoc {
  heroEyebrow?: string;
  heroTitle?: string;
  heroParagraphs?: string[];
  heroActions?: Array<{ label?: string; href?: string; variant?: 'primary' | 'outline' }>;
  showShorts?: boolean;
  shortsEyebrow?: string;
  shortsTitle?: string;
  shortsSubtitle?: string;
  shorts?: Array<{
    title?: string;
    subtitle?: string;
    url?: string;
    previewImageUrl?: string;
    previewUrl?: string;
  }>;
  showGallery?: boolean;
  galleryTitle?: string;
  photos?: Array<{
    imageUrl?: string;
    caption?: string;
    localPath?: string;
  }>;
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
  showCommentFloat: true,
};

const QUERY = `*[_type == "aboutPage"] | order(_updatedAt desc)[0] {
  heroEyebrow,
  heroTitle,
  heroParagraphs,
  heroActions[] { label, href, variant },
  showShorts,
  shortsEyebrow,
  shortsTitle,
  shortsSubtitle,
  shorts[] {
    title,
    subtitle,
    url,
    previewUrl,
    "previewImageUrl": previewImage.asset->url
  },
  showGallery,
  galleryTitle,
  photos[] {
    caption,
    localPath,
    "imageUrl": image.asset->url
  },
  ${PAGE_BLOCKS_GROQ},
  seoTitle,
  seoDescription,
  ogTitle,
  ogDescription,
  "ogImageUrl": ogImage.asset->url
}`;

function extractYouTubeId(rawUrl: string): string {
  const match = rawUrl.match(
    /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : '';
}

function resolveHref(href: string, base: string): { href: string; isExternal: boolean } {
  const clean = href.trim();
  if (/^https?:\/\//i.test(clean)) {
    return { href: clean, isExternal: true };
  }
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return { href: `${base}${normalized}`, isExternal: false };
}

function resolveLocalAsset(path: string, base: string): string {
  const clean = path.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${base}${normalized}`;
}

function getDefaults(base: string): AboutPageData {
  return {
    heroEyebrow: 'МОЯ ИСТОРИЯ',
    heroTitle: 'Обо мне',
    heroParagraphs: [
      'Привет! Меня зовут Ника Моисеева. Я певица, записываю каверы и выпускаю собственные песни. На моих музыкальных стримах мы поём любимые композиции и делимся хорошим настроением.',
      'Буду рада видеть вас в нашей клубничной семье! 🍓',
    ],
    heroActions: [
      { label: 'Выбрать песню', href: `${base}/songs/`, variant: 'primary', isExternal: false },
      { label: '♡ Поддержать добрым словом', href: `${base}/support/`, variant: 'outline', isExternal: false },
    ],
    showShorts: true,
    shortsEyebrow: 'ЗНАКОМСТВО С НИКОЙ',
    shortsTitle: 'Давайте узнаем друг друга ближе',
    shortsSubtitle: 'Немного обо мне, музыке и нашей клубничной семье.',
    shorts: [
      {
        title: 'С чего началось наше знакомство?',
        subtitle: 'YouTube Shorts',
        url: 'https://www.youtube.com/shorts/xIjcVzJ--hE',
        previewSrc: 'https://i.ytimg.com/vi/xIjcVzJ--hE/sardefault.jpg?sqp=-oaymwEdCJUDENAFSFWQAgHyq4qpAwwIARUAAIhCcAHAAQY=&rs=AOn4CLAHkE_q4OVQDvwytjgvuAtrBY6LFg',
        fallbackPreviewSrc: 'https://i.ytimg.com/vi/xIjcVzJ--hE/hqdefault.jpg',
      },
      {
        title: 'А как бы вы ответили на эти вопросы?',
        subtitle: 'Мини-интервью · YouTube Shorts',
        url: 'https://www.youtube.com/shorts/XSWhiMWP0Fc',
        previewSrc: 'https://i.ytimg.com/vi/XSWhiMWP0Fc/oardefault.jpg?sqp=-oaymwEdCJUDENAFSFWQAgHyq4qpAwwIARUAAIhCcAHAAQY=&rs=AOn4CLCiTLOom32BSslaZb0OFkqU2SI8RA',
        fallbackPreviewSrc: 'https://i.ytimg.com/vi/XSWhiMWP0Fc/hqdefault.jpg',
      },
      {
        title: 'Ещё немного обо мне',
        subtitle: 'YouTube Shorts',
        url: 'https://www.youtube.com/shorts/CWLd3CSnxoY',
        previewSrc: 'https://i.ytimg.com/vi/CWLd3CSnxoY/oardefault.jpg?sqp=-oaymwEdCJUDENAFSFWQAgHyq4qpAwwIARUAAIhCcAHAAQY=&rs=AOn4CLAHkE_q4OVQDvwytjgvuAtrBY6LFg',
        fallbackPreviewSrc: 'https://i.ytimg.com/vi/CWLd3CSnxoY/hqdefault.jpg',
      },
    ],
    showGallery: true,
    galleryTitle: 'Фотографии',
    photos: [
      {
        caption: 'Ника Моисеева в студии звукозаписи',
        thumbSrc: `${base}/img/photo_2026-11-22_14-20-12.jpg`,
        fullSrc: `${base}/img/photo_2026-11-22_14-20-12.jpg`,
      },
      {
        caption: 'Ника Моисеева — фото с музыкального мероприятия',
        thumbSrc: `${base}/img/photo_2026-11-22_14-26-13.jpg`,
        fullSrc: `${base}/img/photo_2026-11-22_14-26-13.jpg`,
      },
      {
        caption: 'Ника Моисеева — фото с музыкального мероприятия',
        thumbSrc: `${base}/img/photo_2026-11-22_14-26-16.jpg`,
        fullSrc: `${base}/img/photo_2026-11-22_14-26-16.jpg`,
      },
    ],
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'О певице — Ника Моисеева',
      description: 'Знакомство с певицей Никой Моисеевой, её авторскими песнями, каверами и музыкальными эфирами.',
      ogTitle: 'О певице — Ника Моисеева',
      ogDescription: 'Знакомство с певицей Никой Моисеевой, её авторскими песнями, каверами и музыкальными эфирами.',
      ogImage: '/img/og/about.jpg',
    },
  };
}

export async function getAboutPage(base: string): Promise<AboutPageData> {
  const defaults = getDefaults(base);

  let doc: RawAboutDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawAboutDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity aboutPage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity aboutPage fetch error:', err);
  }

  if (!doc) return defaults;

  const paragraphs = Array.isArray(doc.heroParagraphs)
    ? doc.heroParagraphs.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
    : [];

  const actions: AboutAction[] = Array.isArray(doc.heroActions)
    ? doc.heroActions
        .filter((a) => a?.label?.trim() && a?.href?.trim())
        .map((a) => {
          const resolved = resolveHref(a.href!, base);
          return {
            label: a.label!.trim(),
            href: resolved.href,
            variant: a.variant === 'outline' ? 'outline' : 'primary',
            isExternal: resolved.isExternal,
          };
        })
    : [];

  const shorts: AboutShortItem[] = Array.isArray(doc.shorts)
    ? doc.shorts
        .filter((s) => s?.title?.trim() && s?.url?.trim())
        .map((s) => {
          const cleanUrl = s.url!.trim();
          const ytId = extractYouTubeId(cleanUrl);
          const fallbackPreviewSrc = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
          let previewSrc = '';

          if (s.previewImageUrl) {
            previewSrc = `${s.previewImageUrl}?w=420&auto=format`;
          } else if (s.previewUrl?.trim()) {
            previewSrc = s.previewUrl.trim();
          } else if (ytId) {
            previewSrc = `https://i.ytimg.com/vi/${ytId}/oardefault.jpg`;
          }

          return {
            title: s.title!.trim(),
            subtitle: s.subtitle?.trim() || 'YouTube Shorts',
            url: cleanUrl,
            previewSrc,
            fallbackPreviewSrc,
          };
        })
    : [];

  const photos: AboutPhotoItem[] = Array.isArray(doc.photos)
    ? doc.photos
        .filter((p) => p?.imageUrl || p?.localPath?.trim())
        .map((p) => {
          if (p.imageUrl) {
            return {
              caption: p.caption?.trim() || '',
              thumbSrc: `${p.imageUrl}?w=900&auto=format`,
              fullSrc: `${p.imageUrl}?w=1800&auto=format`,
            };
          }
          const resolved = resolveLocalAsset(p.localPath!, base);
          return {
            caption: p.caption?.trim() || '',
            thumbSrc: resolved,
            fullSrc: resolved,
          };
        })
    : [];

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    heroEyebrow: doc.heroEyebrow?.trim() ?? defaults.heroEyebrow,
    heroTitle: doc.heroTitle?.trim() || defaults.heroTitle,
    heroParagraphs: paragraphs.length > 0 ? paragraphs : defaults.heroParagraphs,
    heroActions: actions.length > 0 ? actions : defaults.heroActions,
    showShorts: doc.showShorts ?? defaults.showShorts,
    shortsEyebrow: doc.shortsEyebrow?.trim() ?? defaults.shortsEyebrow,
    shortsTitle: doc.shortsTitle?.trim() || defaults.shortsTitle,
    shortsSubtitle: doc.shortsSubtitle?.trim() ?? defaults.shortsSubtitle,
    shorts: doc.shorts ? shorts : defaults.shorts,
    showGallery: doc.showGallery ?? defaults.showGallery,
    galleryTitle: doc.galleryTitle?.trim() || defaults.galleryTitle,
    photos: doc.photos ? photos : defaults.photos,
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
