import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export interface OriginalsPageData {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  quickActionLabel: string;
  quickActionHref: string;
  quickActionExternal: boolean;
  listTitle: string;
  platformLabel: string;
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

interface RawOriginalsPageDoc {
  heroEyebrow?: string;
  heroTitle?: string;
  heroDescription?: string;
  quickActionLabel?: string;
  quickActionHref?: string;
  listTitle?: string;
  platformLabel?: string;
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

const QUERY = `*[_type == "originalsPage"] | order(_updatedAt desc)[0] {
  heroEyebrow,
  heroTitle,
  heroDescription,
  quickActionLabel,
  quickActionHref,
  listTitle,
  platformLabel,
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

function getDefaults(base: string): OriginalsPageData {
  return {
    heroEyebrow: 'МОЁ ТВОРЧЕСТВО',
    heroTitle: 'Авторские песни',
    heroDescription:
      'В каждой песне — частичка моей души. Здесь собраны мои собственные композиции, музыкальные видео и любимые песни, которые мы поём вместе на эфирах.',
    quickActionLabel: 'Сниппеты моих песен',
    quickActionHref: `${base}/videos/?type=original`,
    quickActionExternal: false,
    listTitle: 'Мои песни',
    platformLabel: 'Смотреть на:',
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'Авторские песни — Ника Моисеева',
      description:
        'Авторские песни Ники Моисеевой. Смотрите музыкальные сниппеты, слушайте песни и заказывайте любимые композиции на эфире.',
      ogTitle: 'Авторские песни — Ника Моисеева',
      ogDescription: 'Мои собственные композиции и музыкальные видео.',
      ogImage: '/img/og/originals.jpg',
    },
  };
}

export async function getOriginalsPage(base: string): Promise<OriginalsPageData> {
  const defaults = getDefaults(base);

  let doc: RawOriginalsPageDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawOriginalsPageDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity originalsPage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity originalsPage fetch error:', err);
  }

  if (!doc) return defaults;

  const quickAction = doc.quickActionHref?.trim()
    ? resolveHref(doc.quickActionHref, base)
    : { href: defaults.quickActionHref, external: defaults.quickActionExternal };

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    heroEyebrow: doc.heroEyebrow?.trim() ?? defaults.heroEyebrow,
    heroTitle: doc.heroTitle?.trim() || defaults.heroTitle,
    heroDescription: doc.heroDescription?.trim() ?? defaults.heroDescription,
    quickActionLabel: doc.quickActionLabel?.trim() ?? defaults.quickActionLabel,
    quickActionHref: quickAction.href,
    quickActionExternal: quickAction.external,
    listTitle: doc.listTitle?.trim() || defaults.listTitle,
    platformLabel: doc.platformLabel?.trim() ?? defaults.platformLabel,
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
