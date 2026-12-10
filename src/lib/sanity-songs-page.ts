import {
  PAGE_BLOCKS_GROQ,
  resolvePageBlocks,
  type PageBlocksConfig,
  type RawPageBlocks,
} from './page-blocks';

export interface SongsPriceTier {
  amount: string;
  title: string;
  description: string;
  modalDescription: string;
  isPriority: boolean;
}

export interface SongsDonateService {
  label: string;
  actionLabel: string;
  url: string;
  styleClass: 'da' | 'dp' | 'ds' | 'custom';
}

export interface SongsPageData {
  catalogTitle: string;
  catalogIntro: string;
  showPrices: boolean;
  pricesSummary: string;
  priceTiers: SongsPriceTier[];
  signExplainerTitle: string;
  signExplainerText: string;
  signButtonLabel: string;
  signButtonHref: string;
  signButtonExternal: boolean;
  orderNote: string;
  modalEyebrow: string;
  modalHelp: string;
  modalPricesTitle: string;
  modalOrderNote: string;
  donateServices: SongsDonateService[];
  blocks: PageBlocksConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}

interface RawSongsPageDoc {
  catalogTitle?: string;
  catalogIntro?: string;
  showPrices?: boolean;
  pricesSummary?: string;
  priceTiers?: Array<{
    amount?: string;
    title?: string;
    description?: string;
    modalDescription?: string;
    isPriority?: boolean;
  }>;
  signExplainerTitle?: string;
  signExplainerText?: string;
  signButtonLabel?: string;
  signButtonHref?: string;
  orderNote?: string;
  modalEyebrow?: string;
  modalHelp?: string;
  modalPricesTitle?: string;
  modalOrderNote?: string;
  donateServices?: Array<{
    label?: string;
    actionLabel?: string;
    url?: string;
    styleClass?: string;
    enabled?: boolean;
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
  showLiveCountdown: true,
  showPlatformLinks: false,
};

const QUERY = `*[_type == "songsPage"] | order(_updatedAt desc)[0] {
  catalogTitle,
  catalogIntro,
  showPrices,
  pricesSummary,
  priceTiers[] {
    amount,
    title,
    description,
    modalDescription,
    isPriority
  },
  signExplainerTitle,
  signExplainerText,
  signButtonLabel,
  signButtonHref,
  orderNote,
  modalEyebrow,
  modalHelp,
  modalPricesTitle,
  modalOrderNote,
  donateServices[] {
    label,
    actionLabel,
    url,
    styleClass,
    enabled
  },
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

function normalizeStyleClass(raw?: string): 'da' | 'dp' | 'ds' | 'custom' {
  if (raw === 'da' || raw === 'dp' || raw === 'ds') return raw;
  return 'custom';
}

function getDefaults(base: string): SongsPageData {
  return {
    catalogTitle: 'Найдите свою песню',
    catalogIntro: 'Выберите любимую композицию из репертуара и закажите её на эфире.',
    showPrices: true,
    pricesSummary: 'Условия заказа песен',
    priceTiers: [
      {
        amount: 'от 250 ₽',
        title: '🎵 Заказ песни',
        description: 'В порядке очереди',
        modalDescription: 'Песня в порядке очереди',
        isPriority: false,
      },
      {
        amount: 'от 700 ₽',
        title: '💌 Песня с сигной',
        description: 'В порядке очереди + персональная сигна',
        modalDescription: 'Песня в очереди + персональная сигна',
        isPriority: false,
      },
      {
        amount: 'от 1 000 ₽',
        title: '⭐ Песня вне очереди',
        description: 'Приоритет + персональная сигна',
        modalDescription: 'Песня вне очереди + персональная сигна',
        isPriority: true,
      },
    ],
    signExplainerTitle: 'Что такое сигна?',
    signExplainerText:
      'Это персональная фотография или короткое видео-приветствие от Ники специально для вас.',
    signButtonLabel: '🍓 Посмотреть примеры',
    signButtonHref: `${base}/signs/`,
    signButtonExternal: false,
    orderNote:
      'Если не успею исполнить вашу песню в текущем эфире, заказ может быть перенесён на следующую трансляцию. Особенно это касается песен в порядке очереди. Спасибо за понимание! 🍓',
    modalEyebrow: 'ВАШ МУЗЫКАЛЬНЫЙ ЗАКАЗ',
    modalHelp:
      'Скопируйте сообщение и вставьте его в форму доната. Сумму выберите на странице сервиса.',
    modalPricesTitle: 'Условия заказа',
    modalOrderNote:
      'Если песня не прозвучит в текущем эфире, заказ может быть перенесён на следующую трансляцию (особенно при обычной очереди).',
    donateServices: [
      {
        label: 'DonationAlerts',
        actionLabel: 'Оплатить',
        url: 'https://www.donationalerts.com/r/nikaclub',
        styleClass: 'da',
      },
      {
        label: 'DonatePay',
        actionLabel: 'Оплатить',
        url: 'https://new.donatepay.ru/@nikamoiseeva',
        styleClass: 'dp',
      },
      {
        label: 'Destream',
        actionLabel: 'Оплатить',
        url: 'https://destream.net/live/nikaclub/donate',
        styleClass: 'ds',
      },
    ],
    blocks: { ...DEFAULT_BLOCKS },
    seo: {
      title: 'Репертуар и заказ песен — Ника Моисеева',
      description:
        'Репертуар Ники Моисеевой. Найдите любимую композицию в каталоге и закажите её на музыкальном эфире.',
      ogTitle: 'Репертуар и заказ песен — Ника Моисеева',
      ogDescription:
        'Репертуар Ники Моисеевой. Найдите любимую композицию в каталоге и закажите её на музыкальном эфире.',
      ogImage: '/img/og/songs.jpg',
    },
  };
}

export async function getSongsPage(base: string): Promise<SongsPageData> {
  const defaults = getDefaults(base);

  let doc: RawSongsPageDoc | null = null;
  try {
    const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as { result?: RawSongsPageDoc | null };
      doc = json.result ?? null;
    } else {
      console.error('Sanity songsPage HTTP error:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Sanity songsPage fetch error:', err);
  }

  if (!doc) return defaults;

  const priceTiers: SongsPriceTier[] = Array.isArray(doc.priceTiers)
    ? doc.priceTiers
        .filter((t) => t?.amount?.trim() && (t?.title?.trim() || t?.description?.trim()))
        .map((t) => {
          const title = t.title?.trim() || '';
          const description = t.description?.trim() || '';
          return {
            amount: t.amount!.trim(),
            title,
            description,
            modalDescription: t.modalDescription?.trim() || description || title,
            isPriority: Boolean(t.isPriority),
          };
        })
    : [];

  const donateServices: SongsDonateService[] = Array.isArray(doc.donateServices)
    ? doc.donateServices
        .filter((s) => s?.enabled !== false && s?.label?.trim() && s?.url?.trim())
        .map((s) => ({
          label: s.label!.trim(),
          actionLabel: s.actionLabel?.trim() || 'Оплатить',
          url: s.url!.trim(),
          styleClass: normalizeStyleClass(s.styleClass),
        }))
    : [];

  const signHref = doc.signButtonHref?.trim()
    ? resolveHref(doc.signButtonHref, base)
    : { href: defaults.signButtonHref, external: defaults.signButtonExternal };

  const orderNote = doc.orderNote?.trim() ?? defaults.orderNote;
  const modalOrderNote = doc.modalOrderNote?.trim() || orderNote || defaults.modalOrderNote;

  const seoTitle = doc.seoTitle?.trim() || defaults.seo.title;
  const seoDescription = doc.seoDescription?.trim() || defaults.seo.description;

  return {
    catalogTitle: doc.catalogTitle?.trim() || defaults.catalogTitle,
    catalogIntro: doc.catalogIntro?.trim() ?? defaults.catalogIntro,
    showPrices: doc.showPrices ?? defaults.showPrices,
    pricesSummary: doc.pricesSummary?.trim() || defaults.pricesSummary,
    priceTiers: doc.priceTiers ? priceTiers : defaults.priceTiers,
    signExplainerTitle: doc.signExplainerTitle?.trim() ?? defaults.signExplainerTitle,
    signExplainerText: doc.signExplainerText?.trim() ?? defaults.signExplainerText,
    signButtonLabel: doc.signButtonLabel?.trim() ?? defaults.signButtonLabel,
    signButtonHref: signHref.href,
    signButtonExternal: signHref.external,
    orderNote,
    modalEyebrow: doc.modalEyebrow?.trim() ?? defaults.modalEyebrow,
    modalHelp: doc.modalHelp?.trim() ?? defaults.modalHelp,
    modalPricesTitle: doc.modalPricesTitle?.trim() || defaults.modalPricesTitle,
    modalOrderNote,
    donateServices: doc.donateServices ? donateServices : defaults.donateServices,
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
