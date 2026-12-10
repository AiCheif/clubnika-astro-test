/* Загрузка и рендеринг записей YouTube (ВКонтакте временно отключён) из data/news-posts.json */
(() => {
  'use strict';

  const rootUrl = document.currentScript?.src ? new URL('../', document.currentScript.src) : new URL('./', location.href);
  const siteUrl = (path = '') => window.nikaUrl ? window.nikaUrl(path) : new URL(String(path).replace(/^\/+/, ''), rootUrl).href;
  const resolveAsset = val => {
    const clean = safeUrl(val);
    if (!clean) return '';
    return /^(?:https?:)?\/\//i.test(clean) ? clean : siteUrl(clean);
  };

  const DATA_URL = siteUrl('data/news-posts.json');
  const STATISTICS_URL = siteUrl('data/daily-news.json');
  const PAGE_SIZE = 6;
  const ENABLE_VK = false; // Временно отключить ВК

  const grid = document.getElementById('news-grid');
  const statusEl = document.getElementById('news-status');
  const moreWrap = document.getElementById('news-more-wrap');
  const moreBtn = document.getElementById('news-more-btn');

  if (!grid || !statusEl) return;

  let allPosts = [];
  let renderedCount = 0;
  let vkApiPromise = null;

  const esc = v =>
    String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));

  function parseTimestamp(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return 0;
    const raw = dateStr.trim();
    const isoDate = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const normalized = isoDate ? `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}` : raw;
    const parsed = Date.parse(normalized.includes('T') ? normalized : `${normalized}T00:00:00Z`);
    if (Number.isFinite(parsed)) return parsed;

    // Поддержка формата ДД.ММ.ГГГГ на случай ручного ввода
    const ruMatch = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (ruMatch) {
      return Date.UTC(Number(ruMatch[3]), Number(ruMatch[2]) - 1, Number(ruMatch[1]));
    }
    return 0;
  }

  function safeUrl(raw) {
    if (typeof raw !== 'string') return '';
    const val = raw.trim();
    if (!val || /^(javascript|data|vbscript):/i.test(val)) return '';
    return val;
  }

  function normalizePost(raw, idx) {
    if (!raw || typeof raw !== 'object') return null;

    const kind = String(raw.type || '').toLowerCase();
    const url = safeUrl(raw.url);
    const timestamp = parseTimestamp(raw.date);

    if (kind === 'sanity') {
      const source = ['vk', 'youtube', 'telegram', 'site'].includes(raw.source) ? raw.source : 'site';
      const title = String(raw.title || '').trim();
      const paragraphs = Array.isArray(raw.paragraphs)
        ? raw.paragraphs.map(p => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
        : [];
      const image = resolveAsset(raw.image);
      const vkEmbed = typeof raw.vkEmbed === 'string' ? raw.vkEmbed.trim() : '';
      const actionLabel = typeof raw.actionLabel === 'string' ? raw.actionLabel.trim() : '';

      if (source === 'vk' && vkEmbed && !image && !paragraphs.length) {
        const m = vkEmbed.match(/VK\.Widgets\.Post\(\s*['"][^'"]+['"]\s*,\s*(-?\d+)\s*,\s*(\d+)\s*,\s*['"]([^'"]+)['"]/);
        if (m) {
          const ownerId = Number(m[1]);
          const postId = Number(m[2]);
          const hash = m[3].trim();
          if (Number.isFinite(ownerId) && Number.isFinite(postId) && hash && !hash.includes('ВСТАВЬТЕ_ХЭШ')) {
            return {
              type: 'vk',
              key: `sanity_vk_${ownerId}_${postId}_${idx}`,
              order: 10000 + idx,
              timestamp,
              ownerId,
              postId,
              hash,
              title,
              url: url || `https://vk.com/wall${ownerId}_${postId}`
            };
          }
        }
      }

      if (!title && !paragraphs.length && !image) return null;

      return {
        type: 'sanity',
        key: String(raw.id || `sanity_${idx}`),
        order: 10000 + idx,
        timestamp,
        date: typeof raw.date === 'string' ? raw.date.trim() : '',
        source,
        title,
        paragraphs,
        image,
        url,
        actionLabel
      };
    }

    if (kind === 'statistics') {
      const title = String(raw.title || '').trim();
      if (!title || !timestamp) return null;
      return {
        type: 'statistics', key: String(raw.id || `stats_${idx}`), order: idx,
        timestamp, title, paragraphs: Array.isArray(raw.paragraphs) ? raw.paragraphs.filter(p => typeof p === 'string') : [],
        url: /^https:\/\//i.test(url) ? url : raw.category === 'release' ? (window.NikaSiteConfig?.release?.pageUrl || siteUrl('release/')) : ''
      };
    }

    // 1. Запись сообщества YouTube
    if (kind === 'youtube' || (!raw.ownerId && !raw.owner_id && !raw.embed && /youtube\.com|youtu\.be/i.test(url))) {
      const image = resolveAsset(raw.image || raw.photo || raw.thumb);
      const postUrl = url || 'https://www.youtube.com/@nikamoiseeva/posts';
      if (!image) return null;

      return {
        type: 'youtube',
        key: `yt_${idx}`,
        order: idx,
        timestamp,
        image,
        url: postUrl
      };
    }

    // 2. Виджет поста ВКонтакте (временно отключён)
    if (kind === 'vk' && /^https:\/\/(?:www\.)?vk\.(?:com|ru)\/wall-?\d+_\d+$/i.test(url) && /^img\/news\/[\w./-]+$/u.test(raw.image || '') && !raw.image.split('/').includes('..')) {
      return { type: 'vk-image', key: `vk_image_${idx}`, order: idx, timestamp, image: siteUrl(raw.image), url };
    }
    if (!ENABLE_VK) return null;

    let ownerId = Number(raw.ownerId ?? raw.owner_id);
    let postId = Number(raw.postId ?? raw.post_id);
    let hash = typeof raw.hash === 'string' ? raw.hash.trim() : '';

    if ((!Number.isFinite(ownerId) || !Number.isFinite(postId) || !hash) && typeof raw.embed === 'string') {
      const m = raw.embed.match(/VK\.Widgets\.Post\(\s*['"][^'"]+['"]\s*,\s*(-?\d+)\s*,\s*(\d+)\s*,\s*['"]([^'"]+)['"]/);
      if (m) {
        ownerId = Number(m[1]);
        postId = Number(m[2]);
        hash = m[3].trim();
      }
    }

    if (!Number.isFinite(ownerId) || !Number.isFinite(postId) || !hash || hash.includes('ВСТАВЬТЕ_ХЭШ')) {
      return null;
    }

    return {
      type: 'vk',
      key: `${ownerId}_${postId}_${idx}`,
      order: idx,
      timestamp,
      ownerId,
      postId,
      hash,
      title: typeof raw.title === 'string' ? raw.title.trim() : '',
      url: `https://vk.com/wall${ownerId}_${postId}`
    };
  }

  function loadVkOpenApi() {
    if (window.VK?.Widgets?.Post) return Promise.resolve(window.VK);
    if (vkApiPromise) return vkApiPromise;

    vkApiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://vk.com/js/api/openapi.js?169';
      script.async = true;
      script.onload = () => {
        if (window.VK?.Widgets?.Post) resolve(window.VK);
        else reject(new Error('VK OpenAPI unavailable'));
      };
      script.onerror = () => reject(new Error('Failed to load VK OpenAPI'));
      document.head.append(script);
    });

    return vkApiPromise;
  }

  function mountWidget(post, containerId, frameEl) {
    if (frameEl.dataset.vkMounted === '1') return;
    frameEl.dataset.vkMounted = '1';

    loadVkOpenApi()
      .then(VK => {
        frameEl.innerHTML = `<div id="${esc(containerId)}"></div>`;
        VK.Widgets.Post(containerId, post.ownerId, post.postId, post.hash, {
          width: Math.max(260, Math.floor(frameEl.clientWidth || 480))
        });
      })
      .catch(() => {
        frameEl.innerHTML = `
          <div class="news-widget-placeholder">
            <span>Не удалось загрузить виджет ВКонтакте.</span>
            <a href="${esc(post.url)}" target="_blank" rel="noopener noreferrer" style="color:#0077ff;font-weight:600;text-decoration:underline;">
              Открыть запись во ВКонтакте ↗
            </a>
          </div>
        `;
      });
  }

  const lazyObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const frame = entry.target;
          const post = frame._vkPost;
          if (post) mountWidget(post, frame.dataset.widgetId, frame);
          lazyObserver.unobserve(frame);
        }
      }, { rootMargin: '250px 0px' })
    : null;

  function renderYoutubeCard(post) {
    const article = document.createElement('article');
    article.className = 'news-card news-card--youtube';
    const altText = 'Запись в сообществе YouTube';

    article.innerHTML = `
      <header class="news-card-head">
        <span class="news-card-source">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="5" fill="#ff0033"/><path d="m10 8 6 4-6 4z" fill="#fff"/></svg>
          <span>YouTube</span>
        </span>
      </header>
      <a class="news-yt-stage" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(altText)}">
        <img class="news-yt-thumb" src="${esc(post.image)}" alt="${esc(altText)}" loading="lazy" decoding="async">
        <span class="news-yt-caption">Нажмите, чтобы открыть запись на YouTube</span>
      </a>
    `;

    return article;
  }

  function renderVkCard(post) {
    if (post.type === 'vk-image') {
      const article = document.createElement('article');
      article.className = 'news-card news-card--vk';
      article.innerHTML = `<header class="news-card-head"><span class="news-card-source">ВКонтакте</span></header><a class="news-yt-stage" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer"><img class="news-yt-thumb" src="${esc(post.image)}" alt="Запись ВКонтакте" loading="lazy" decoding="async"><span class="news-yt-caption">Открыть запись ВКонтакте</span></a>`;
      return article;
    }
    const widgetId = `vk_post_${post.key}`;
    const article = document.createElement('article');
    article.className = 'news-card news-card--vk';

    article.innerHTML = `
      <header class="news-card-head">
        ${post.title ? `<h2 class="news-card-title">${esc(post.title)}</h2>` : `<span class="news-card-source">ВКонтакте</span>`}
      </header>
      <div class="news-widget-frame" data-widget-id="${esc(widgetId)}">
        <div class="news-widget-placeholder">Загрузка записи ВКонтакте…</div>
      </div>
    `;

    const frameEl = article.querySelector('.news-widget-frame');
    frameEl._vkPost = post;

    if (lazyObserver) {
      lazyObserver.observe(frameEl);
    } else {
      mountWidget(post, widgetId, frameEl);
    }

    return article;
  }

  function renderStatisticsCard(post) {
    const article = document.createElement('article');
    article.className = 'news-card news-card--statistics';
    article.innerHTML = `
      <header class="news-card-head">
        <span class="news-card-source">🍓 Наши достижения</span>
        <time datetime="${new Date(post.timestamp).toISOString().slice(0, 10)}">${new Date(post.timestamp).toLocaleDateString('ru-RU', { timeZone: 'UTC' })}</time>
      </header>
      <h2 class="news-card-title">${esc(post.title)}</h2>
      ${post.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
      ${post.url ? `<a class="news-stat-link" href="${esc(post.url)}">Подробнее ↗</a>` : ''}
    `;
    return article;
  }

  function getSignPosts() {
    const albums = Array.isArray(window.SIGN_ALBUMS) ? window.SIGN_ALBUMS : [];
    const posts = new Map();
    for (const album of albums) {
      if (!album || !/^\d{4}-\d{2}-\d{2}$/.test(album.date) || !Array.isArray(album.items) || !album.items.length) continue;
      const timestamp = parseTimestamp(album.date);
      if (!timestamp) continue;
      const photos = album.items.filter(item => item.type === 'photo').length;
      const videos = album.items.filter(item => item.type === 'video').length;
      posts.set(album.date, {
        type: 'signs', key: `signs_${album.date}`, order: 0, timestamp,
        date: album.date, image: resolveAsset(album.cover), photos, videos,
        url: siteUrl(`signs/#album-${album.date}`)
      });
    }
    return [...posts.values()];
  }

  function renderSignCard(post) {
    const article = document.createElement('article');
    article.className = 'news-card news-card--signs';
    const date = new Date(post.timestamp).toLocaleDateString('ru-RU', { timeZone: 'UTC' });
    article.innerHTML = `
      <header class="news-card-head">
        <span class="news-card-source">🍓 Сигны</span>
        <time datetime="${esc(post.date)}">${esc(date)}</time>
      </header>
      <h2 class="news-card-title">Сигны от ${esc(date)}</h2>
      <a class="news-sign-stage" href="${esc(post.url)}">
        ${post.image ? `<img src="${esc(post.image)}" alt="Обложка альбома сигн от ${esc(date)}" loading="lazy" decoding="async">` : ''}
        <span>Фото: ${post.photos} · Видео: ${post.videos}</span>
        <strong>Открыть альбом ↗</strong>
      </a>
    `;
    return article;
  }

  const SOURCE_BADGES = {
    vk: {
      label: 'ВКонтакте',
      cta: 'Открыть запись ВКонтакте ↗',
      caption: 'Открыть запись ВКонтакте',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#0077ff"/><path fill="#fff" d="M12.8 16.7c-4.7 0-7.4-3.2-7.5-8.6h2.4c.1 4 1.8 5.7 3.2 6V8.1h2.2v3.4c1.4-.2 2.8-1.7 3.3-3.4h2.2c-.4 2.1-1.9 3.7-3 4.3 1.1.5 2.8 1.9 3.4 4.3h-2.5c-.5-1.6-1.8-2.9-3.5-3.1v3.1h-.2Z"/></svg>'
    },
    youtube: {
      label: 'YouTube',
      cta: 'Открыть запись на YouTube ↗',
      caption: 'Нажмите, чтобы открыть запись на YouTube',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="5" fill="#ff0033"/><path d="m10 8 6 4-6 4z" fill="#fff"/></svg>'
    },
    telegram: {
      label: 'Telegram',
      cta: 'Открыть в Telegram ↗',
      caption: 'Открыть запись в Telegram',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#229ed9"/><path fill="#fff" d="m5 11.6 13-5.1c.6-.2 1 .2.8.9l-2.2 10.1c-.2.7-.6.8-1.1.5l-3.3-2.5-1.6 1.6c-.2.2-.3.3-.6.3l.2-3.4 6.1-5.5c.3-.2-.1-.4-.4-.2l-7.5 4.7-3.2-1c-.7-.2-.7-.5-.2-.4Z"/></svg>'
    },
    site: {
      label: '🍓 Новость',
      cta: 'Подробнее ↗',
      caption: 'Открыть подробнее',
      icon: ''
    }
  };

  function renderSanityCard(post) {
    const meta = SOURCE_BADGES[post.source] || SOURCE_BADGES.site;
    const dateHtml = post.timestamp
      ? `<time datetime="${new Date(post.timestamp).toISOString().slice(0, 10)}">${new Date(post.timestamp).toLocaleDateString('ru-RU', { timeZone: 'UTC' })}</time>`
      : '';
    const sourceHtml = `<span class="news-card-source">${meta.icon}<span>${esc(meta.label)}</span></span>`;

    // Пост-скриншот (картинка без текста) из ВК / YouTube / Telegram
    if (post.image && !post.paragraphs.length && post.source !== 'site') {
      const article = document.createElement('article');
      article.className = `news-card news-card--${post.source} news-card--sanity`;
      const altText = post.title || `Запись (${meta.label})`;
      const caption = post.actionLabel || meta.caption;
      const stage = post.url
        ? `<a class="news-yt-stage" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(altText)}"><img class="news-yt-thumb" src="${esc(post.image)}" alt="${esc(altText)}" loading="lazy" decoding="async"><span class="news-yt-caption">${esc(caption)}</span></a>`
        : `<div class="news-yt-stage"><img class="news-yt-thumb" src="${esc(post.image)}" alt="${esc(altText)}" loading="lazy" decoding="async"></div>`;
      article.innerHTML = `
        <header class="news-card-head">${sourceHtml}${dateHtml}</header>
        ${post.title ? `<h2 class="news-card-title">${esc(post.title)}</h2>` : ''}
        ${stage}
      `;
      return article;
    }

    const article = document.createElement('article');
    article.className = `news-card news-card--sanity news-card--source-${post.source}`;
    const altText = post.title || `Изображение к новости (${meta.label})`;
    const mediaHtml = post.image
      ? (post.url
          ? `<a class="news-card-media" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(post.image)}" alt="${esc(altText)}" loading="lazy" decoding="async"></a>`
          : `<div class="news-card-media"><img src="${esc(post.image)}" alt="${esc(altText)}" loading="lazy" decoding="async"></div>`)
      : '';
    const linkHtml = post.url
      ? `<a class="news-stat-link" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer">${esc(post.actionLabel || meta.cta)}</a>`
      : '';

    article.innerHTML = `
      <header class="news-card-head">${sourceHtml}${dateHtml}</header>
      ${post.title ? `<h2 class="news-card-title">${esc(post.title)}</h2>` : ''}
      ${mediaHtml}
      ${post.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
      ${linkHtml}
    `;
    return article;
  }

  function renderBatch() {
    const slice = allPosts.slice(renderedCount, renderedCount + PAGE_SIZE);
    if (!slice.length) return;

    const fragment = document.createDocumentFragment();
    for (const post of slice) {
      fragment.append(
        post.type === 'sanity'
          ? renderSanityCard(post)
          : post.type === 'signs'
            ? renderSignCard(post)
            : post.type === 'statistics'
              ? renderStatisticsCard(post)
              : post.type === 'youtube'
                ? renderYoutubeCard(post)
                : renderVkCard(post)
      );
    }

    grid.append(fragment);
    renderedCount += slice.length;

    if (moreWrap) {
      moreWrap.hidden = renderedCount >= allPosts.length;
    }

    window.ClubnikaAnim?.refresh?.();
  }

  moreBtn?.addEventListener('click', renderBatch);

  function readJsonScript(id, fallback) {
    try {
      const el = document.getElementById(id);
      return el?.textContent ? JSON.parse(el.textContent) : fallback;
    } catch {
      return fallback;
    }
  }

  const feedConfig = Object.assign(
    { showLegacyYoutubePosts: true, showDailyStats: true, showSignAlbums: true },
    readJsonScript('news-feed-config', {})
  );
  const sanityPostsRaw = readJsonScript('sanity-news-data', []);

  const loadPosts = url => fetch(url, { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(data => Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : []);
  Promise.all([
    feedConfig.showLegacyYoutubePosts ? loadPosts(DATA_URL).catch(() => []) : Promise.resolve([]),
    feedConfig.showDailyStats ? loadPosts(STATISTICS_URL).catch(() => []) : Promise.resolve([])
  ])
    .then(([socialPosts, statisticsPosts]) => {
      const rawList = [
        ...(Array.isArray(sanityPostsRaw) ? sanityPostsRaw : []),
        ...socialPosts,
        ...statisticsPosts
      ];

      allPosts = rawList
        .map(normalizePost)
        .filter(Boolean)
        .concat(feedConfig.showSignAlbums ? getSignPosts() : [])
        .sort((a, b) => (b.timestamp - a.timestamp) || (b.order - a.order));

      if (!allPosts.length) {
        statusEl.innerHTML = 'Пока здесь нет опубликованных записей. Все свежие новости доступны на <a href="https://www.youtube.com/@nikamoiseeva/posts" target="_blank" rel="noopener noreferrer" style="color:var(--gold);text-decoration:underline;">канале YouTube ↗</a>.';
        statusEl.hidden = false;
        grid.hidden = true;
        return;
      }

      statusEl.hidden = true;
      grid.hidden = false;
      renderBatch();
    })
    .catch(() => {
      statusEl.textContent = 'Не удалось загрузить список новостей. Попробуйте обновить страницу.';
      statusEl.hidden = false;
    });
})();
