/* Live draft preview bridge for Sanity Studio iframe (?sanity-preview=1). */
(() => {
  if (!location.search.includes('sanity-preview=')) return;
  if (window.self === window.top) return;

  const currentScript = document.currentScript;
  const base = currentScript
    ? new URL('..', currentScript.src).pathname.replace(/\/$/, '')
    : '';

  const SANITY_PROJECT_ID = 'xee3vn34';
  const SANITY_DATASET = 'production';

  const ALLOWED_ORIGIN_RE =
    /^https:\/\/([a-z0-9-]+\.sanity\.studio|(?:www\.)?sanity\.io)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

  let premiereLoaded = false;
  let liveLoaded = false;
  let customPhotoState = null;

  function sanityImageUrl(imageField, width) {
    if (!imageField) return '';
    if (typeof imageField === 'string') return imageField;
    const directUrl = imageField.asset && imageField.asset.url;
    if (typeof directUrl === 'string' && directUrl.trim()) {
      return width ? `${directUrl}?w=${width}&auto=format` : `${directUrl}?auto=format`;
    }
    const ref = imageField.asset && imageField.asset._ref;
    if (typeof ref !== 'string') return '';
    const match = ref.match(/^image-([a-zA-Z0-9]+)-(\d+x\d+)-([a-zA-Z0-9]+)$/);
    if (!match) return '';
    const [, id, dims, ext] = match;
    const url = `https://cdn.sanity.io/images/${SANITY_PROJECT_ID}/${SANITY_DATASET}/${id}-${dims}.${ext}`;
    return width ? `${url}?w=${width}&auto=format` : `${url}?auto=format`;
  }

  function resolveHref(rawHref) {
    const clean = String(rawHref || '').trim();
    if (!clean) return { href: '', external: false };
    if (/^https?:\/\//i.test(clean)) return { href: clean, external: true };
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    return { href: `${base}${normalized}`, external: false };
  }

  function resolveLocalAsset(rawPath) {
    const clean = String(rawPath || '').trim();
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean)) return clean;
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    return `${base}${normalized}`;
  }

  function extractYouTubeId(rawUrl) {
    const match = String(rawUrl || '').match(
      /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : '';
  }

  function ensureStylesheet(hrefSuffix) {
    const target = `${base}${hrefSuffix}`;
    const exists = [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) =>
      (l.getAttribute('href') || '').includes(hrefSuffix.split('?')[0])
    );
    if (!exists) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = target;
      document.head.append(link);
    }
  }

  function findDirectPremiereEls(main) {
    return [...main.children].filter((el) => {
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return false;
      if (el.matches('.hero, .originals-hero, .original-list, #catalog, #gallery, #about-shorts, .about-feature-pair, .home-feature-pair, .site-platforms-hub')) {
        return false;
      }
      const cls = String(el.className || '');
      const id = String(el.id || '');
      return /premiere/i.test(cls) || /premiere/i.test(id) || el.hasAttribute('data-premiere');
    });
  }

  function findDirectLiveEls(main) {
    return [...main.children].filter((el) => {
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return false;
      if (el.matches('.hero, .originals-hero, .original-list, #catalog, #gallery, #about-shorts, .about-feature-pair, .home-feature-pair, .site-platforms-hub')) {
        return false;
      }
      const cls = String(el.className || '');
      const id = String(el.id || '');
      return /live-panel|live-strip|live-card/i.test(cls) || /live-panel|live-card/i.test(id);
    });
  }

  function applyBlocks(blocks, defaults) {
    const main = document.querySelector('main');
    if (!main) return;
    const cfg = {
      showPremiere: typeof blocks?.showPremiere === 'boolean' ? blocks.showPremiere : defaults.showPremiere,
      showLiveCountdown: typeof blocks?.showLiveCountdown === 'boolean' ? blocks.showLiveCountdown : defaults.showLiveCountdown,
      showPlatformLinks: typeof blocks?.showPlatformLinks === 'boolean' ? blocks.showPlatformLinks : defaults.showPlatformLinks,
    };

    // 1. Premiere banner
    const premiereEls = findDirectPremiereEls(main);
    if (premiereEls.length > 0) {
      premiereLoaded = true;
      for (const el of premiereEls) {
        el.hidden = !cfg.showPremiere;
        el.style.display = cfg.showPremiere ? '' : 'none';
      }
    } else if (cfg.showPremiere && !premiereLoaded) {
      premiereLoaded = true;
      ensureStylesheet('/css/site-premiere.css?v=16');
      const s = document.createElement('script');
      s.src = `${base}/js/site-premiere.js?v=11`;
      main.prepend(s);
    }

    // 2. Live countdown panel
    const liveEls = findDirectLiveEls(main);
    if (liveEls.length > 0) {
      liveLoaded = true;
      for (const el of liveEls) {
        el.hidden = !cfg.showLiveCountdown;
        el.style.display = cfg.showLiveCountdown ? '' : 'none';
      }
    } else if (cfg.showLiveCountdown && !liveLoaded) {
      liveLoaded = true;
      ensureStylesheet('/css/site-live-panel.css?v=12');
      const s = document.createElement('script');
      s.src = `${base}/js/site-live-panel.js?v=14`;
      const headerScript = document.querySelector('script[data-page]');
      if (headerScript?.getAttribute('data-page') !== 'songs') {
        s.setAttribute('data-show-order', '');
      }
      const firstSection = main.querySelector(':scope > section');
      if (firstSection) {
        main.insertBefore(s, firstSection);
      } else {
        main.prepend(s);
      }
    }

    // 3. Platform links hub before footer
    let hub = main.querySelector('.site-platforms-hub');
    if (!hub && cfg.showPlatformLinks && window.NikaSiteConfig?.platforms) {
      const titleOverrides = {
        'stream-platforms': 'Прямые эфиры',
        listen: 'Музыка',
        social: 'Соцсети',
      };
      const rows = window.NikaSiteConfig.platforms
        .map((section) => {
          const title = titleOverrides[section.id] || section.title;
          const schedule =
            section.id === 'stream-platforms'
              ? '<p class="platform-schedule"><strong>Расписание:</strong> вт и сб в 19:30 (МСК)</p>'
              : '';
          return `<div class="platform-row" id="${section.id}"><div class="platform-row-head"><h2>${title}</h2>${schedule}</div><div class="platform-grid">${section.links.map((link) => `<a class="platform-link" href="${link.href}" ${link.attrs}>${link.html}</a>`).join('')}</div></div>`;
        })
        .join('');
      main.insertAdjacentHTML(
        'beforeend',
        `<section class="feature-section site-platforms-hub" aria-label="Площадки и соцсети">${rows}</section>`
      );
      hub = main.querySelector('.site-platforms-hub');
    }
    if (hub) {
      hub.hidden = !cfg.showPlatformLinks;
      hub.style.display = cfg.showPlatformLinks ? '' : 'none';
    }
  }

  function applyAboutPage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: false, showPlatformLinks: true });

    // Hero copy
    const heroCopy = document.querySelector('.hero .about-copy');
    if (heroCopy) {
      let eyebrowEl = heroCopy.querySelector('.eyebrow');
      const eyebrowText = typeof doc.heroEyebrow === 'string' ? doc.heroEyebrow.trim() : '';
      if (eyebrowText) {
        if (!eyebrowEl) {
          eyebrowEl = document.createElement('div');
          eyebrowEl.className = 'eyebrow';
          heroCopy.prepend(eyebrowEl);
        }
        eyebrowEl.textContent = eyebrowText;
        eyebrowEl.hidden = false;
      } else if (eyebrowEl) {
        eyebrowEl.hidden = true;
      }

      const h1 = heroCopy.querySelector('h1');
      if (h1 && typeof doc.heroTitle === 'string' && doc.heroTitle.trim()) {
        h1.textContent = doc.heroTitle.trim();
      }

      const paragraphs = Array.isArray(doc.heroParagraphs)
        ? doc.heroParagraphs.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
        : [];
      if (paragraphs.length > 0 && h1) {
        heroCopy.querySelectorAll(':scope > p').forEach((p) => p.remove());
        let anchor = h1;
        for (const text of paragraphs) {
          const p = document.createElement('p');
          p.textContent = text;
          anchor.insertAdjacentElement('afterend', p);
          anchor = p;
        }
      }

      const actions = Array.isArray(doc.heroActions)
        ? doc.heroActions.filter((a) => a && a.label && String(a.label).trim() && a.href && String(a.href).trim())
        : [];
      let actionsBox = heroCopy.querySelector('.about-actions');
      if (actions.length > 0) {
        if (!actionsBox) {
          actionsBox = document.createElement('div');
          actionsBox.className = 'about-actions';
          heroCopy.append(actionsBox);
        }
        const frag = document.createDocumentFragment();
        for (const action of actions) {
          const a = document.createElement('a');
          const resolved = resolveHref(action.href);
          a.className = action.variant === 'outline' ? 'outline' : 'primary';
          a.href = resolved.href;
          a.textContent = String(action.label).trim();
          if (resolved.external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          frag.append(a);
        }
        actionsBox.replaceChildren(frag);
        actionsBox.hidden = false;
      } else if (actionsBox) {
        actionsBox.hidden = true;
      }
    }

    // Shorts block
    const shortsItems = Array.isArray(doc.shorts)
      ? doc.shorts.filter((s) => s && s.title && String(s.title).trim() && s.url && String(s.url).trim())
      : [];
    const showShorts = doc.showShorts !== false && shortsItems.length > 0;
    let shortsSection = document.getElementById('about-shorts');
    if (!shortsSection && showShorts) {
      const pair = document.querySelector('.about-feature-pair');
      if (pair) {
        shortsSection = document.createElement('section');
        shortsSection.className = 'feature-section';
        shortsSection.id = 'about-shorts';
        shortsSection.innerHTML =
          '<div class="sectionhead"><div><div class="eyebrow"></div><h2></h2><p></p></div></div><div class="about-shorts"></div>';
        pair.prepend(shortsSection);
      }
    }
    if (shortsSection) {
      shortsSection.hidden = !showShorts;
      shortsSection.style.display = showShorts ? '' : 'none';
      if (showShorts) {
        const headBox = shortsSection.querySelector('.sectionhead > div') || shortsSection.querySelector('.sectionhead');
        if (headBox) {
          let eb = headBox.querySelector('.eyebrow');
          const ebText = typeof doc.shortsEyebrow === 'string' ? doc.shortsEyebrow.trim() : '';
          if (ebText) {
            if (!eb) {
              eb = document.createElement('div');
              eb.className = 'eyebrow';
              headBox.prepend(eb);
            }
            eb.textContent = ebText;
            eb.hidden = false;
          } else if (eb) {
            eb.hidden = true;
          }

          const h2 = headBox.querySelector('h2');
          if (h2 && typeof doc.shortsTitle === 'string' && doc.shortsTitle.trim()) {
            h2.textContent = doc.shortsTitle.trim();
          }

          let sub = headBox.querySelector('p');
          const subText = typeof doc.shortsSubtitle === 'string' ? doc.shortsSubtitle.trim() : '';
          if (subText) {
            if (!sub) {
              sub = document.createElement('p');
              headBox.append(sub);
            }
            sub.textContent = subText;
            sub.hidden = false;
          } else if (sub) {
            sub.hidden = true;
          }
        }

        const list = shortsSection.querySelector('.about-shorts');
        if (list) {
          const frag = document.createDocumentFragment();
          for (const item of shortsItems) {
            const url = String(item.url).trim();
            const ytId = extractYouTubeId(url);
            const fallback = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
            const previewSrc =
              sanityImageUrl(item.previewImage, 420) ||
              (typeof item.previewUrl === 'string' && item.previewUrl.trim()) ||
              (ytId ? `https://i.ytimg.com/vi/${ytId}/oardefault.jpg` : '');

            const a = document.createElement('a');
            a.className = 'about-short';
            a.setAttribute('data-spotlight', '');
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';

            const preview = document.createElement('span');
            preview.className = 'about-short-preview';
            const img = document.createElement('img');
            img.src = previewSrc;
            img.alt = '';
            img.loading = 'lazy';
            if (fallback) {
              img.onerror = function () {
                this.onerror = null;
                this.src = fallback;
              };
            }
            const play = document.createElement('span');
            play.className = 'tv-play';
            play.setAttribute('aria-hidden', 'true');
            play.textContent = '▶';
            preview.append(img, play);

            const strong = document.createElement('strong');
            strong.textContent = String(item.title).trim();
            const small = document.createElement('small');
            small.textContent = (typeof item.subtitle === 'string' && item.subtitle.trim()) || 'YouTube Shorts';

            a.append(preview, strong, small);
            frag.append(a);
          }
          list.replaceChildren(frag);
          list.classList.add('is-revealed', 'is-settled');
        }
      }
    }

    // Gallery block
    const photos = Array.isArray(doc.photos)
      ? doc.photos
          .map((p) => {
            if (!p) return null;
            const sanityThumb = sanityImageUrl(p.image, 900);
            const sanityFull = sanityImageUrl(p.image, 1800);
            if (sanityThumb) {
              return { caption: String(p.caption || '').trim(), thumbSrc: sanityThumb, fullSrc: sanityFull || sanityThumb };
            }
            if (typeof p.localPath === 'string' && p.localPath.trim()) {
              const local = resolveLocalAsset(p.localPath);
              return { caption: String(p.caption || '').trim(), thumbSrc: local, fullSrc: local };
            }
            return null;
          })
          .filter(Boolean)
      : [];

    const showGallery = doc.showGallery !== false && photos.length > 0;
    let gallerySection = document.getElementById('gallery');
    if (!gallerySection && showGallery) {
      const main = document.querySelector('main');
      if (main) {
        gallerySection = document.createElement('section');
        gallerySection.className = 'feature-section';
        gallerySection.id = 'gallery';
        gallerySection.innerHTML = '<div class="sectionhead"><h2></h2></div><div class="about-gallery"></div>';
        const hub = main.querySelector('.site-platforms-hub');
        if (hub) main.insertBefore(gallerySection, hub);
        else main.append(gallerySection);
      }
    }
    if (gallerySection) {
      gallerySection.hidden = !showGallery;
      gallerySection.style.display = showGallery ? '' : 'none';
      if (showGallery) {
        const h2 = gallerySection.querySelector('.sectionhead h2');
        if (h2 && typeof doc.galleryTitle === 'string' && doc.galleryTitle.trim()) {
          h2.textContent = doc.galleryTitle.trim();
        }
        const grid = gallerySection.querySelector('.about-gallery');
        if (grid) {
          const frag = document.createDocumentFragment();
          for (const photo of photos) {
            const a = document.createElement('a');
            a.setAttribute('data-spotlight', '');
            a.href = photo.fullSrc;
            a.target = '_blank';
            a.rel = 'noopener';
            const img = document.createElement('img');
            img.src = photo.thumbSrc;
            img.alt = photo.caption;
            img.loading = 'lazy';
            a.append(img);
            if (photo.caption) {
              const span = document.createElement('span');
              span.textContent = photo.caption;
              a.append(span);
            }
            frag.append(a);
          }
          grid.replaceChildren(frag);
          grid.classList.add('is-revealed', 'is-settled');
        }
      }
    }
  }

  function applyHomePage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: true, showPlatformLinks: true });

    const h1 = document.querySelector('.hero h1.hero-heading');
    if (h1 && typeof doc.heroEyebrow === 'string' && doc.heroEyebrow.trim()) {
      h1.textContent = doc.heroEyebrow.trim();
    }

    const intro = document.querySelector('.hero p.hero-intro');
    if (intro && typeof doc.heroIntro === 'string' && doc.heroIntro.trim()) {
      intro.textContent = doc.heroIntro.trim();
    }

    const aboutCta = document.querySelector('.hero .about-cta');
    if (aboutCta) {
      if (typeof doc.aboutButtonLabel === 'string' && doc.aboutButtonLabel.trim()) {
        aboutCta.textContent = doc.aboutButtonLabel.trim();
      }
      if (typeof doc.aboutButtonHref === 'string' && doc.aboutButtonHref.trim()) {
        aboutCta.href = resolveHref(doc.aboutButtonHref).href;
      }
    }

    // Hero photos
    const photos = Array.isArray(doc.photos)
      ? doc.photos
          .map((p) => {
            if (!p) return null;
            const src = sanityImageUrl(p.image, 1536) || resolveLocalAsset(p.localPath);
            if (!src) return null;
            return { src, alt: (typeof p.alt === 'string' && p.alt.trim()) || 'Ника Моисеева' };
          })
          .filter(Boolean)
      : [];

    if (photos.length > 0) {
      const signature = JSON.stringify(photos);
      if (customPhotoState !== signature) {
        customPhotoState = signature;
        const img = document.getElementById('hero-photo');
        const controls = document.getElementById('photo-controls');
        if (img) {
          img.src = photos[0].src;
          img.alt = photos[0].alt;
        }
        if (controls) {
          const frag = document.createDocumentFragment();
          photos.forEach((photo, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', `Фото ${idx + 1}`);
            btn.setAttribute('aria-current', String(idx === 0));
            btn.addEventListener('click', () => {
              if (img) {
                img.src = photo.src;
                img.alt = photo.alt;
              }
              controls.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', String(j === idx)));
            });
            frag.append(btn);
          });
          controls.replaceChildren(frag);
          controls.hidden = photos.length < 2;
        }
      }
    }

    // Translations / Shorts section
    const translations = document.getElementById('translations');
    if (translations) {
      const head = translations.querySelector('.sectionhead > div') || translations.querySelector('.sectionhead');
      if (head) {
        let eb = head.querySelector('.eyebrow');
        const ebText = typeof doc.shortsEyebrow === 'string' ? doc.shortsEyebrow.trim() : '';
        if (ebText) {
          if (!eb) {
            eb = document.createElement('div');
            eb.className = 'eyebrow';
            head.prepend(eb);
          }
          eb.textContent = ebText;
          eb.hidden = false;
        } else if (eb) {
          eb.hidden = true;
        }

        const h2 = head.querySelector('h2');
        if (h2 && typeof doc.shortsTitle === 'string' && doc.shortsTitle.trim()) {
          h2.textContent = doc.shortsTitle.trim();
        }

        let desc = head.querySelector('p');
        const descText = typeof doc.shortsDescription === 'string' ? doc.shortsDescription.trim() : '';
        if (descText) {
          if (!desc) {
            desc = document.createElement('p');
            h2?.insertAdjacentElement('afterend', desc);
          }
          desc.textContent = descText;
          desc.hidden = false;
        } else if (desc) {
          desc.hidden = true;
        }

        const platformLabel = head.querySelector('.platform-switch-label');
        if (platformLabel && typeof doc.shortsPlatformLabel === 'string') {
          platformLabel.textContent = doc.shortsPlatformLabel.trim();
        }
      }

      const updated = document.getElementById('shorts-updated');
      if (updated && typeof doc.shortsUpdatedLabel === 'string' && doc.shortsUpdatedLabel.trim()) {
        updated.textContent = doc.shortsUpdatedLabel.trim();
      }

      const actionLink = translations.querySelector('.shorts-footer a.home-card-action');
      if (actionLink) {
        const span = actionLink.querySelector('span') || actionLink;
        if (typeof doc.shortsActionLabel === 'string' && doc.shortsActionLabel.trim()) {
          span.textContent = doc.shortsActionLabel.trim();
        }
        if (typeof doc.shortsActionHref === 'string' && doc.shortsActionHref.trim()) {
          actionLink.href = resolveHref(doc.shortsActionHref).href;
        }
      }
    }
  }

  function applyOriginalsPage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: false, showPlatformLinks: true });

    const hero = document.querySelector('.originals-hero');
    if (hero) {
      let eb = hero.querySelector('.eyebrow');
      const ebText = typeof doc.heroEyebrow === 'string' ? doc.heroEyebrow.trim() : '';
      if (ebText) {
        if (!eb) {
          eb = document.createElement('div');
          eb.className = 'eyebrow';
          hero.prepend(eb);
        }
        eb.textContent = ebText;
        eb.hidden = false;
      } else if (eb) {
        eb.hidden = true;
      }

      const h1 = hero.querySelector('h1');
      if (h1 && typeof doc.heroTitle === 'string' && doc.heroTitle.trim()) {
        h1.textContent = doc.heroTitle.trim();
      }

      let desc = hero.querySelector(':scope > p');
      const descText = typeof doc.heroDescription === 'string' ? doc.heroDescription.trim() : '';
      if (descText) {
        if (!desc) {
          desc = document.createElement('p');
          h1?.insertAdjacentElement('afterend', desc);
        }
        desc.textContent = descText;
        desc.hidden = false;
      } else if (desc) {
        desc.hidden = true;
      }

      const btnLabel = typeof doc.quickActionLabel === 'string' ? doc.quickActionLabel.trim() : '';
      const btnHrefRaw = typeof doc.quickActionHref === 'string' ? doc.quickActionHref.trim() : '';
      let quickBox = hero.querySelector('.originals-quick');
      if (btnLabel && btnHrefRaw) {
        if (!quickBox) {
          quickBox = document.createElement('div');
          quickBox.className = 'originals-quick';
          const a = document.createElement('a');
          a.className = 'original-button';
          quickBox.append(a);
          hero.append(quickBox);
        }
        const a = quickBox.querySelector('a');
        if (a) {
          const resolved = resolveHref(btnHrefRaw);
          a.textContent = btnLabel;
          a.href = resolved.href;
          if (resolved.external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          } else {
            a.removeAttribute('target');
            a.removeAttribute('rel');
          }
        }
        quickBox.hidden = false;
      } else if (quickBox) {
        quickBox.hidden = true;
      }
    }

    const listSection = document.querySelector('.original-list');
    if (listSection) {
      const h2 = listSection.querySelector('h2');
      if (h2 && typeof doc.listTitle === 'string' && doc.listTitle.trim()) {
        h2.textContent = doc.listTitle.trim();
      }
      const platformLabel = listSection.querySelector('.platform-switch-label');
      if (platformLabel && typeof doc.platformLabel === 'string') {
        platformLabel.textContent = doc.platformLabel.trim();
      }
    }
  }

  function applySongsPage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: true, showPlatformLinks: false });

    const headBox = document.querySelector('#catalog .sectionhead > div');
    if (headBox) {
      const heading = headBox.querySelector('h1, h2');
      if (heading && typeof doc.catalogTitle === 'string' && doc.catalogTitle.trim()) {
        heading.textContent = doc.catalogTitle.trim();
      }
      let intro = headBox.querySelector('.catalog-intro');
      const introText = typeof doc.catalogIntro === 'string' ? doc.catalogIntro.trim() : '';
      if (introText) {
        if (!intro) {
          intro = document.createElement('p');
          intro.className = 'catalog-intro';
          headBox.append(intro);
        }
        intro.textContent = introText;
        intro.hidden = false;
      } else if (intro) {
        intro.hidden = true;
      }
    }

    const tiers = Array.isArray(doc.priceTiers)
      ? doc.priceTiers.filter((t) => t && t.amount && String(t.amount).trim() && (t.title || t.description))
      : [];

    const pricesDetails = document.querySelector('details.order-prices');
    if (pricesDetails) {
      const showPrices = doc.showPrices !== false;
      pricesDetails.hidden = !showPrices;
      pricesDetails.style.display = showPrices ? '' : 'none';
      if (showPrices) {
        const summary = pricesDetails.querySelector('.order-prices-summary');
        if (summary && typeof doc.pricesSummary === 'string' && doc.pricesSummary.trim()) {
          summary.textContent = doc.pricesSummary.trim();
        }
        const grid = pricesDetails.querySelector('.price-grid');
        if (grid && tiers.length > 0) {
          const frag = document.createDocumentFragment();
          for (const tier of tiers) {
            const card = document.createElement('article');
            card.className = tier.isPriority ? 'price-card priority' : 'price-card';
            card.setAttribute('data-spotlight', '');
            const strong = document.createElement('strong');
            strong.textContent = String(tier.amount).trim();
            card.append(strong);
            if (tier.title && String(tier.title).trim()) {
              const b = document.createElement('b');
              b.textContent = String(tier.title).trim();
              card.append(b);
            }
            if (tier.description && String(tier.description).trim()) {
              const small = document.createElement('small');
              small.textContent = String(tier.description).trim();
              card.append(small);
            }
            frag.append(card);
          }
          grid.replaceChildren(frag);
        }

        const signBox = pricesDetails.querySelector('.sign-explainer');
        if (signBox) {
          const sTitle = typeof doc.signExplainerTitle === 'string' ? doc.signExplainerTitle.trim() : '';
          const sText = typeof doc.signExplainerText === 'string' ? doc.signExplainerText.trim() : '';
          const sBtn = typeof doc.signButtonLabel === 'string' ? doc.signButtonLabel.trim() : '';
          const sHref = typeof doc.signButtonHref === 'string' ? doc.signButtonHref.trim() : '';
          const showSign = Boolean(sTitle || sText || (sBtn && sHref));
          signBox.hidden = !showSign;
          signBox.style.display = showSign ? '' : 'none';
          if (showSign) {
            let p = signBox.querySelector('p');
            if (sTitle || sText) {
              if (!p) {
                p = document.createElement('p');
                signBox.prepend(p);
              }
              p.replaceChildren();
              if (sTitle) {
                const st = document.createElement('strong');
                st.textContent = sTitle;
                p.append(st);
                if (sText) p.append(document.createTextNode(' '));
              }
              if (sText) p.append(document.createTextNode(sText));
              p.hidden = false;
            } else if (p) {
              p.hidden = true;
            }
            let a = signBox.querySelector('a');
            if (sBtn && sHref) {
              if (!a) {
                a = document.createElement('a');
                a.className = 'outline';
                signBox.append(a);
              }
              const resolved = resolveHref(sHref);
              a.textContent = sBtn;
              a.href = resolved.href;
              a.hidden = false;
            } else if (a) {
              a.hidden = true;
            }
          }
        }

        const noteEl = pricesDetails.querySelector('.order-note');
        if (noteEl && typeof doc.orderNote === 'string') {
          const noteText = doc.orderNote.trim();
          noteEl.textContent = noteText;
          noteEl.hidden = !noteText;
        }
      }
    }

    const dlg = document.getElementById('order');
    if (dlg) {
      const eb = dlg.querySelector('.eyebrow');
      if (eb && typeof doc.modalEyebrow === 'string') {
        const ebText = doc.modalEyebrow.trim();
        eb.textContent = ebText;
        eb.hidden = !ebText;
      }
      const help = dlg.querySelector('p.help');
      if (help && typeof doc.modalHelp === 'string') {
        const helpText = doc.modalHelp.trim();
        help.textContent = helpText;
        help.hidden = !helpText;
      }

      if (Array.isArray(doc.donateServices)) {
        const activeServices = doc.donateServices.filter(
          (s) => s && s.enabled !== false && s.label && String(s.label).trim() && s.url && String(s.url).trim()
        );
        dlg.querySelectorAll('a.pay').forEach((a) => a.remove());
        const modalPrices = dlg.querySelector('.modal-prices') || document.getElementById('notice');
        const frag = document.createDocumentFragment();
        for (const service of activeServices) {
          const a = document.createElement('a');
          const styleCls =
            service.styleClass === 'da' || service.styleClass === 'dp' || service.styleClass === 'ds'
              ? `pay ${service.styleClass}`
              : 'pay';
          a.className = styleCls;
          a.href = String(service.url).trim();
          a.target = '_blank';
          a.rel = 'noopener';
          a.append(document.createTextNode(`${String(service.label).trim()} `));
          const span = document.createElement('span');
          span.textContent = (typeof service.actionLabel === 'string' && service.actionLabel.trim()) || 'Оплатить';
          a.append(span);
          frag.append(a);
        }
        if (modalPrices) dlg.insertBefore(frag, modalPrices);
        else dlg.append(frag);
      }

      const modalPricesSec = dlg.querySelector('.modal-prices');
      if (modalPricesSec) {
        modalPricesSec.hidden = tiers.length === 0;
        const mTitle = modalPricesSec.querySelector('h3');
        if (mTitle && typeof doc.modalPricesTitle === 'string' && doc.modalPricesTitle.trim()) {
          mTitle.textContent = doc.modalPricesTitle.trim();
        }
        const dl = modalPricesSec.querySelector('dl');
        if (dl && tiers.length > 0) {
          const frag = document.createDocumentFragment();
          for (const tier of tiers) {
            const dt = document.createElement('dt');
            dt.textContent = String(tier.amount).trim();
            const dd = document.createElement('dd');
            dd.textContent = String(tier.modalDescription || tier.description || tier.title || '').trim();
            frag.append(dt, dd);
          }
          dl.replaceChildren(frag);
        }
        const mNote = modalPricesSec.querySelector('.order-note');
        if (mNote) {
          const mNoteText =
            (typeof doc.modalOrderNote === 'string' && doc.modalOrderNote.trim()) ||
            (typeof doc.orderNote === 'string' && doc.orderNote.trim()) ||
            '';
          mNote.textContent = mNoteText;
          mNote.hidden = !mNoteText;
        }
      }
    }
  }

  const NEWS_CHANNEL_ICONS = {
    telegram: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="12" fill="#229ed9"/><path fill="#fff" d="m5 11.6 13-5.1c.6-.2 1 .2.8.9l-2.2 10.1c-.2.7-.6.8-1.1.5l-3.3-2.5-1.6 1.6c-.2.2-.3.3-.6.3l.2-3.4 6.1-5.5c.3-.2-.1-.4-.4-.2l-7.5 4.7-3.2-1c-.7-.2-.7-.5-.2-.4Z"/></svg>',
    boosty: '<svg viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="6" fill="#f15f2c"/><path fill="#fff" d="M10 3.5h3l-2.9 6.8 2.7-1.6c3.5-.9 6.1 1.6 5.2 5.4-.8 3.7-3.6 6.4-7.1 6.4-3.4 0-5.4-2.3-4.1-6.1L10 3.5Zm1 10.3-1.1 3.2 3.7-2.2-1.2 3.1c2.4-1.3 3.4-3.5 2.6-4.9-.6-1-2.1-.6-4 .8Z"/></svg>',
    vk: '<svg viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="6" fill="#0077ff"/><path fill="#fff" d="M12.8 16.7c-4.7 0-7.4-3.2-7.5-8.6h2.4c.1 4 1.8 5.7 3.2 6V8.1h2.2v3.4c1.4-.2 2.8-1.7 3.3-3.4h2.2c-.4 2.1-1.9 3.7-3 4.3 1.1.5 2.8 1.9 3.4 4.3h-2.5c-.5-1.6-1.8-2.9-3.5-3.1v3.1h-.2Z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="1" y="4" width="22" height="16" rx="5" fill="#ff0033"/><path d="m10 8 6 4-6 4z" fill="#fff"/></svg>',
    custom: '<svg viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="6" fill="#d4a353"/><text x="12" y="16.5" text-anchor="middle" font-size="13" fill="#15080a">♫</text></svg>',
  };

  function applyNewsPage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: true, showPlatformLinks: true });

    const section = document.querySelector('.news-section');
    if (section) {
      const head = section.querySelector('.sectionhead > div') || section.querySelector('.sectionhead');
      if (head) {
        let eb = head.querySelector('.eyebrow');
        const ebText = typeof doc.heroEyebrow === 'string' ? doc.heroEyebrow.trim() : '';
        if (ebText) {
          if (!eb) {
            eb = document.createElement('div');
            eb.className = 'eyebrow';
            head.prepend(eb);
          }
          eb.textContent = ebText;
          eb.hidden = false;
        } else if (eb) {
          eb.hidden = true;
        }

        const h1 = document.getElementById('news-heading') || head.querySelector('h1');
        if (h1 && typeof doc.heroTitle === 'string' && doc.heroTitle.trim()) {
          h1.textContent = doc.heroTitle.trim();
        }

        let desc = head.querySelector('p');
        const descText = typeof doc.heroDescription === 'string' ? doc.heroDescription.trim() : '';
        if (descText) {
          if (!desc) {
            desc = document.createElement('p');
            head.append(desc);
          }
          desc.textContent = descText;
          desc.hidden = false;
        } else if (desc) {
          desc.hidden = true;
        }
      }

      if (Array.isArray(doc.channelLinks)) {
        const activeChannels = doc.channelLinks.filter(
          (c) => c && c.enabled !== false && c.title && String(c.title).trim() && c.url && String(c.url).trim()
        );
        let box = section.querySelector('.news-channel-links');
        if (!box && activeChannels.length > 0) {
          box = document.createElement('div');
          box.className = 'news-channel-links';
          box.setAttribute('aria-label', 'Другие каналы Ники');
          const headEl = section.querySelector('.sectionhead');
          if (headEl) headEl.insertAdjacentElement('afterend', box);
          else section.prepend(box);
        }
        if (box) {
          box.hidden = activeChannels.length === 0;
          box.style.display = activeChannels.length === 0 ? 'none' : '';
          const frag = document.createDocumentFragment();
          for (const ch of activeChannels) {
            const platform = ['telegram', 'boosty', 'vk', 'youtube'].includes(ch.platform) ? ch.platform : 'custom';
            const a = document.createElement('a');
            a.className = 'news-channel-card';
            a.href = String(ch.url).trim();
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.dataset.newsChannel = platform;

            const iconSpan = document.createElement('span');
            iconSpan.className = 'news-channel-icon';
            iconSpan.setAttribute('aria-hidden', 'true');
            iconSpan.innerHTML = NEWS_CHANNEL_ICONS[platform] || NEWS_CHANNEL_ICONS.custom;

            const copySpan = document.createElement('span');
            copySpan.className = 'news-channel-copy';
            const strong = document.createElement('strong');
            strong.textContent = String(ch.title).trim();
            copySpan.append(strong);
            if (ch.description && String(ch.description).trim()) {
              const descSpan = document.createElement('span');
              descSpan.textContent = String(ch.description).trim();
              copySpan.append(descSpan);
            }
            const actSpan = document.createElement('span');
            actSpan.className = 'news-channel-action';
            actSpan.textContent = (typeof ch.actionLabel === 'string' && ch.actionLabel.trim()) || 'Перейти ↗';
            copySpan.append(actSpan);

            a.append(iconSpan, copySpan);
            frag.append(a);
          }
          box.replaceChildren(frag);
        }
      }

      const moreBtn = document.getElementById('news-more-btn');
      if (moreBtn && typeof doc.moreButtonLabel === 'string' && doc.moreButtonLabel.trim()) {
        moreBtn.textContent = doc.moreButtonLabel.trim();
      }
    }
  }

  function setTabButtonLabel(buttonId, label) {
    const btn = document.getElementById(buttonId);
    if (!btn || typeof label !== 'string' || !label.trim()) return;
    const countSpan = btn.querySelector('.video-tab-count');
    const textNode = [...btn.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (textNode) {
      textNode.nodeValue = `${label.trim()} `;
    } else if (countSpan) {
      btn.insertBefore(document.createTextNode(`${label.trim()} `), countSpan);
    } else {
      btn.textContent = label.trim();
    }
  }

  function updateSectionHead(sectionId, eyebrow, title, description, totalLabel) {
    const sec = document.getElementById(sectionId);
    if (!sec) return;
    const head = sec.querySelector('.sectionhead > div');
    if (head) {
      let eb = head.querySelector('.eyebrow');
      const ebText = typeof eyebrow === 'string' ? eyebrow.trim() : '';
      if (ebText) {
        if (!eb) {
          eb = document.createElement('div');
          eb.className = 'eyebrow';
          head.prepend(eb);
        }
        eb.textContent = ebText;
        eb.hidden = false;
      } else if (eb) {
        eb.hidden = true;
      }

      const h = head.querySelector('h1, h2');
      if (h && typeof title === 'string' && title.trim()) {
        h.textContent = title.trim();
      }

      let desc = head.querySelector('p');
      const descText = typeof description === 'string' ? description.trim() : '';
      if (descText) {
        if (!desc) {
          desc = document.createElement('p');
          head.append(desc);
        }
        desc.textContent = descText;
        desc.hidden = false;
      } else if (desc) {
        desc.hidden = true;
      }
    }

    const totalSpan = sec.querySelector('.shorts-total > span');
    if (totalSpan && typeof totalLabel === 'string' && totalLabel.trim()) {
      totalSpan.textContent = totalLabel.trim();
    }
  }

  function applyVideosPage(doc) {
    applyBlocks(doc.blocks, { showPremiere: true, showLiveCountdown: false, showPlatformLinks: true });

    const catP = document.querySelector('.videos-catalog-link') || document.querySelector('main > p');
    if (catP) {
      const label = typeof doc.catalogLinkLabel === 'string' ? doc.catalogLinkLabel.trim() : '';
      const hrefRaw = typeof doc.catalogLinkHref === 'string' ? doc.catalogLinkHref.trim() : '';
      const a = catP.querySelector('a');
      if (label && hrefRaw && a) {
        const resolved = resolveHref(hrefRaw);
        a.textContent = label;
        a.href = resolved.href;
        catP.hidden = false;
        catP.style.display = '';
      } else if (typeof doc.catalogLinkLabel === 'string') {
        catP.hidden = true;
        catP.style.display = 'none';
      }
    }

    const platformLabel = document.querySelector('.video-platform-controls .platform-switch-label');
    if (platformLabel && typeof doc.platformLabel === 'string') {
      platformLabel.textContent = doc.platformLabel.trim();
    }

    const vkNotice = document.getElementById('video-platform-notice');
    if (vkNotice && typeof doc.vkNotice === 'string' && doc.vkNotice.trim()) {
      vkNotice.textContent = doc.vkNotice.trim();
    }

    setTabButtonLabel('video-tab-shorts', doc.tabShortsLabel);
    setTabButtonLabel('video-tab-performances', doc.tabPerformancesLabel);
    setTabButtonLabel('video-tab-moments', doc.tabMomentsLabel);

    updateSectionHead('translations', doc.shortsEyebrow, doc.shortsTitle, doc.shortsDescription, doc.shortsTotalLabel);
    const channelLink = document.getElementById('shorts-channel-link');
    if (channelLink) {
      if (typeof doc.shortsChannelLabel === 'string' && doc.shortsChannelLabel.trim()) {
        channelLink.textContent = doc.shortsChannelLabel.trim();
      }
      if (typeof doc.shortsChannelUrl === 'string' && doc.shortsChannelUrl.trim()) {
        channelLink.href = doc.shortsChannelUrl.trim();
      }
    }

    updateSectionHead(
      'performances',
      doc.performancesEyebrow,
      doc.performancesTitle,
      doc.performancesDescription,
      doc.performancesTotalLabel
    );
    const playerBtn = document.getElementById('videos-player-link') || document.querySelector('#performances .shorts-controls > a.primary');
    if (playerBtn) {
      const pLabel = typeof doc.playerButtonLabel === 'string' ? doc.playerButtonLabel.trim() : '';
      const pHref = typeof doc.playerButtonHref === 'string' ? doc.playerButtonHref.trim() : '';
      if (pLabel && pHref) {
        playerBtn.textContent = pLabel;
        playerBtn.href = resolveHref(pHref).href;
        playerBtn.hidden = false;
        playerBtn.style.display = '';
      } else if (typeof doc.playerButtonLabel === 'string') {
        playerBtn.hidden = true;
        playerBtn.style.display = 'none';
      }
    }

    updateSectionHead('moments', doc.momentsEyebrow, doc.momentsTitle, doc.momentsDescription, doc.momentsTotalLabel);
  }

  function applySiteSettings(doc) {
    // 1. Live panel schedule and texts
    const timeMatch = String(doc.scheduleTimeMsk || '').trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    const days = Array.isArray(doc.scheduleDays)
      ? doc.scheduleDays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
      : [2, 6];

    window.NikaSiteConfig = window.NikaSiteConfig || {};
    window.NikaSiteConfig.livePanel = Object.assign({}, window.NikaSiteConfig.livePanel || {}, {
      scheduleDays: days.length ? days : [2, 6],
      scheduleHourMsk: timeMatch ? Number(timeMatch[1]) : 19,
      scheduleMinuteMsk: timeMatch ? Number(timeMatch[2]) : 30,
      scheduleLabel: typeof doc.scheduleLabel === 'string' ? doc.scheduleLabel.trim() : '',
      titleDefault: typeof doc.liveTitleDefault === 'string' ? doc.liveTitleDefault.trim() : '',
      titleToday: typeof doc.liveTitleToday === 'string' ? doc.liveTitleToday.trim() : '',
      titleOnline: typeof doc.liveTitleOnline === 'string' ? doc.liveTitleOnline.trim() : '',
      onlineSubtitle: typeof doc.liveOnlineSubtitle === 'string' ? doc.liveOnlineSubtitle.trim() : '',
      orderButtonLabel: typeof doc.liveOrderButtonLabel === 'string' ? doc.liveOrderButtonLabel.trim() : '',
      cancelFallback: typeof doc.liveCancelFallback === 'string' ? doc.liveCancelFallback.trim() : '',
    });
    window.__nikaLivePanelRefresh?.();

    // 2. Schedule text in platforms hub before footer
    const schedEl = document.querySelector('.site-platforms-hub .platform-schedule');
    if (schedEl && typeof doc.scheduleLabel === 'string' && doc.scheduleLabel.trim()) {
      schedEl.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = 'Расписание: ';
      schedEl.append(strong, document.createTextNode(doc.scheduleLabel.trim()));
    }

    // 3. Global premiere switch
    const main = document.querySelector('main');
    if (main && typeof doc.showPremiereGlobally === 'boolean') {
      for (const el of findDirectPremiereEls(main)) {
        el.hidden = !doc.showPremiereGlobally;
        el.style.display = doc.showPremiereGlobally ? '' : 'none';
      }
    }

    // 4. Footer caption
    const caption = document.querySelector('footer .footer-desktop-caption');
    if (caption) {
      const strong = caption.querySelector('strong');
      const span = caption.querySelector('span');
      if (strong && typeof doc.footerBrand === 'string' && doc.footerBrand.trim()) {
        strong.textContent = doc.footerBrand.trim();
      }
      if (span && typeof doc.footerTagline === 'string') {
        span.textContent = doc.footerTagline.trim();
      }
    }

    // 5. Header brand & logo
    const brand = document.querySelector('header.top .brand');
    if (brand) {
      const textWrap = brand.querySelector(':scope > span:last-child');
      if (textWrap && (typeof doc.headerBrandFirst === 'string' || typeof doc.headerBrandAccent === 'string' || typeof doc.headerBrandTagline === 'string')) {
        const first = (typeof doc.headerBrandFirst === 'string' && doc.headerBrandFirst.trim()) || 'Ника';
        const accent = typeof doc.headerBrandAccent === 'string' ? doc.headerBrandAccent.trim() : 'Моисеева';
        const tagline = typeof doc.headerBrandTagline === 'string' ? doc.headerBrandTagline.trim() : 'МУЗЫКА ОТ ДУШИ';
        textWrap.replaceChildren(
          document.createTextNode(`${first} `),
          Object.assign(document.createElement('b'), { textContent: accent }),
          (() => {
            const sm = document.createElement('small');
            sm.append(document.createTextNode(`${tagline} `));
            const note = document.createElement('span');
            note.className = 'brand-note';
            note.setAttribute('aria-hidden', 'true');
            note.textContent = '♫';
            sm.append(note);
            return sm;
          })()
        );
      }
      const logoImg = brand.querySelector('.selected-logo');
      const customLogo = sanityImageUrl(doc.headerLogo, 128);
      if (logoImg && customLogo) {
        logoImg.src = customLogo;
      }
    }

    // 6. Live themes preview
    if (Array.isArray(doc.themes) && doc.themes.length > 0) {
      const hexRe = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
      const active = doc.themes.filter((t) => t && t.enabled !== false && t.id && /^[a-z0-9-]+$/.test(String(t.id).trim()));
      const defId = active.some((t) => String(t.id).trim() === String(doc.defaultTheme || '').trim())
        ? String(doc.defaultTheme).trim()
        : (active[0] ? String(active[0].id).trim() : 'scarlet');
      const cssBlocks = [];
      for (const t of active) {
        const id = String(t.id).trim();
        const decls = [`color-scheme:${t.colorScheme === 'light' ? 'light' : 'dark'};`];
        const map = [
          ['--bg', t.bg], ['--panel', t.panel], ['--line', t.line],
          ['--text', t.text], ['--muted', t.muted], ['--pink', t.pink],
          ['--gold', t.gold], ['--accent-ink', t.accentInk],
          ['--hero-start', t.heroStart], ['--hero-end', t.heroEnd], ['--hero-glow', t.heroGlow],
        ];
        for (const [k, v] of map) {
          const s = String(v || '').trim();
          if (hexRe.test(s)) decls.push(`${k}:${s};`);
        }
        const sel = id === defId ? `:root,:root[data-theme="${id}"]` : `:root[data-theme="${id}"]`;
        cssBlocks.push(`${sel}{${decls.join('')}}`);
      }
      let styleEl = document.getElementById('sanity-themes-css');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'sanity-themes-css';
        document.head.append(styleEl);
      }
      styleEl.textContent = cssBlocks.join('\n');
      const picker = document.getElementById('theme-picker');
      if (picker && active.length) {
        const prevVal = picker.value;
        picker.replaceChildren(...active.map((t) => Object.assign(document.createElement('option'), {
          value: String(t.id).trim(),
          textContent: String(t.name || t.id).trim(),
        })));
        picker.value = active.some((t) => String(t.id).trim() === prevVal) ? prevVal : defId;
      }
    }

    // 7. Live appearance & custom CSS preview
    const appRules = [];
    const rootDecls = [];
    if (doc.fontSerif === 'georgia') rootDecls.push('--font-serif:Georgia,"Times New Roman",serif;');
    else if (doc.fontSerif === 'manrope') rootDecls.push('--font-serif:"Manrope",system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;');
    if (doc.fontSans === 'system') rootDecls.push('--font-sans:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;');
    if (rootDecls.length) appRules.push(`:root{${rootDecls.join('')}}`);
    if (typeof doc.fontSizeScale === 'number' && Number.isFinite(doc.fontSizeScale) && doc.fontSizeScale !== 100) {
      appRules.push(`html{font-size:${Math.min(115, Math.max(90, Math.round(doc.fontSizeScale)))}%;}`);
    }
    if (typeof doc.wrapMaxWidth === 'number' && Number.isFinite(doc.wrapMaxWidth) && doc.wrapMaxWidth !== 1120) {
      appRules.push(`.wrap{width:min(${Math.min(1400, Math.max(960, Math.round(doc.wrapMaxWidth)))}px,calc(100% - 40px));}`);
    }
    if (typeof doc.panelRadius === 'number' && Number.isFinite(doc.panelRadius) && doc.panelRadius !== 16) {
      const r = Math.min(28, Math.max(0, Math.round(doc.panelRadius)));
      appRules.push(`body.site-unified-panels main :is(.hero,.home-premiere,.site-tv-card,.shorts-section,.profile-card,.feature-section),main > .site-platforms-hub,main > .site-live-panel{border-radius:${r}px;}`);
    }
    if (typeof doc.buttonRadius === 'number' && Number.isFinite(doc.buttonRadius) && doc.buttonRadius !== 10) {
      const r = Math.min(24, Math.max(0, Math.round(doc.buttonRadius)));
      appRules.push(`.primary,.outline,.site-platforms-hub .platform-link,.site-nav a{border-radius:${r}px;}`);
    }
    if (typeof doc.customCss === 'string' && doc.customCss.trim()) {
      appRules.push(doc.customCss.trim());
    }
    let appStyleEl = document.getElementById('sanity-appearance-css');
    if (!appStyleEl) {
      appStyleEl = document.createElement('style');
      appStyleEl.id = 'sanity-appearance-css';
      document.head.append(appStyleEl);
    }
    appStyleEl.textContent = appRules.join('\n');
  }

  function applyDocument(schemaType, doc) {
    if (!doc || typeof doc !== 'object') return;
    if (typeof doc.seoTitle === 'string' && doc.seoTitle.trim()) {
      document.title = doc.seoTitle.trim();
    }
    if (schemaType === 'aboutPage') applyAboutPage(doc);
    else if (schemaType === 'homePage') applyHomePage(doc);
    else if (schemaType === 'originalsPage') applyOriginalsPage(doc);
    else if (schemaType === 'songsPage') applySongsPage(doc);
    else if (schemaType === 'newsPage') applyNewsPage(doc);
    else if (schemaType === 'videosPage') applyVideosPage(doc);
    else if (schemaType === 'siteSettings') applySiteSettings(doc);
  }

  window.addEventListener('message', (event) => {
    if (!ALLOWED_ORIGIN_RE.test(event.origin)) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'clubnika-preview:update') {
      applyDocument(data.schemaType, data.doc);
    }
  });

  function notifyReady() {
    window.parent.postMessage({ type: 'clubnika-preview:ready', href: location.href }, '*');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyReady, { once: true });
  } else {
    notifyReady();
  }
})();
