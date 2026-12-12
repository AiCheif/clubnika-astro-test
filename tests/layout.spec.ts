import { test, expect } from '@playwright/test';

test.describe('Глобальный Layout: шапка, конфиги, темы, футер и SEO', () => {
  test('шапка, логотип и пункты навигации из Sanity корректны', async ({ page, isMobile }) => {
    const failedAssets: string[] = [];
    page.on('response', (res) => {
      const url = res.url();
      if (res.status() >= 400 && (url.includes('127.0.0.1:4321') || url.includes('cdn.sanity.io'))) {
        failedAssets.push(`${res.status()} ${url}`);
      }
    });

    await page.goto('./', { waitUntil: 'load' });

    // Логотип в шапке видим и картинка реально загрузилась
    const logoImg = page.locator('header.top a.brand img.selected-logo');
    await expect(logoImg).toBeVisible();
    const logoLoaded = await logoImg.evaluate(
      (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
    );
    expect(logoLoaded, 'Логотип .selected-logo не загрузился').toBe(true);

    // Мобильное меню на <details class="site-menu">
    const menuDetails = page.locator('header.top details.site-menu');
    const menuSummary = menuDetails.locator('summary[aria-label="Меню сайта"]');
    if (isMobile) {
      await expect(menuSummary).toBeVisible();
      const isOpenInitially = await menuDetails.evaluate((el: HTMLDetailsElement) => el.open);
      if (!isOpenInitially) {
        await menuSummary.click();
        await expect(menuDetails).toHaveJSProperty('open', true);
      }
    }

    // Проверяем все видимые ссылки меню
    const navLinks = page.locator('nav.site-nav a[data-nav]:not([hidden])');
    const linkCount = await navLinks.count();
    expect(linkCount, 'В nav.site-nav нет видимых пунктов меню').toBeGreaterThan(0);

    for (let i = 0; i < linkCount; i++) {
      const link = navLinks.nth(i);
      const href = await link.getAttribute('href');
      const target = await link.getAttribute('target');
      const rel = await link.getAttribute('rel');

      expect(href, `Пустой href у пункта меню #${i}`).toBeTruthy();

      if (target === '_blank') {
        expect(rel || '', `У внешней ссылки ${href} нет rel="noopener"`).toContain('noopener');
      } else if (href && !href.startsWith('#')) {
        // Внутренние маршруты должны отдавать 200
        const res = await page.request.get(new URL(href, page.url()).toString());
        expect(res.status(), `Внутренняя ссылка меню ${href} вернула ${res.status()}`).toBe(200);
      }
    }

    // Шрифты, CSS, JS и картинки с локального превью / Sanity CDN без 4xx/5xx
    expect(failedAssets, 'Битые ресурсы на главной').toEqual([]);
  });

  test('window.NikaSiteConfig и window.NikaSiteThemes заполнены данными из Sanity', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const data = await page.evaluate(() => {
      const w = window as any;
      return {
        themes: w.NikaSiteThemes,
        config: w.NikaSiteConfig,
        hasThemesCss: Boolean(document.getElementById('sanity-themes-css')),
      };
    });

    expect(data.themes?.defaultTheme).toBeTruthy();
    expect(Array.isArray(data.themes?.list)).toBe(true);

    expect(data.config).toBeTruthy();
    expect(data.config?.footerBrand).toBeTruthy();
    expect(Array.isArray(data.config?.platforms)).toBe(true);
    expect(data.config.platforms.length).toBeGreaterThan(0);

    // Если есть активная премьера, ссылка на неё в меню должна совпадать со slug
    if (data.config?.featuredRelease?.slug) {
      const premiereNav = page.locator('header a[data-nav="release"], header a.site-nav-premiere').first();
      if ((await premiereNav.count()) > 0 && (await premiereNav.isVisible())) {
        const href = await premiereNav.getAttribute('href');
        expect(href).toContain(data.config.featuredRelease.slug);
      }
    }
  });

  test('все цветовые темы из NikaSiteThemes применяются без слияния текста с фоном', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const themeIds = await page.evaluate(() => {
      const list = (window as any).NikaSiteThemes?.list || [];
      return list
        .map((item: any) => (typeof item === 'string' ? item : item?.id || item?.key || item?.slug || item?.value))
        .filter(Boolean) as string[];
    });

    const toCheck = themeIds.length > 0 ? themeIds : ['scarlet'];

    for (const themeId of toCheck) {
      const styles = await page.evaluate((id) => {
        document.documentElement.dataset.theme = id;
        const bodyStyle = getComputedStyle(document.body);
        const headerStyle = getComputedStyle(document.querySelector('header.top') || document.body);
        return {
          bg: bodyStyle.backgroundColor,
          color: bodyStyle.color,
          headerBg: headerStyle.backgroundColor,
        };
      }, themeId);

      expect(styles.bg, `Пустой background в теме "${themeId}"`).toBeTruthy();
      expect(styles.color, `Пустой color в теме "${themeId}"`).toBeTruthy();
      expect(styles.bg, `В теме "${themeId}" текст сливается с фоном`).not.toBe(styles.color);
    }
  });

  test('таймер до стрима и баннер премьеры работают без NaN и JS-ошибок', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('./', { waitUntil: 'domcontentloaded' });
    // Даём клиентскому скрипту site-live-panel.js сделать минимум один тик
    await page.waitForTimeout(1200);

    const mainText = await page.locator('main').innerText();
    expect(mainText).not.toMatch(/\bNaN\b/);
    expect(mainText).not.toMatch(/Invalid Date/i);
    expect(mainText).not.toMatch(/\bundefined\b/);
    expect(jsErrors).toEqual([]);
  });

  test('на странице /songs/ в site-live-panel.js отключён data-show-order', async ({ page }) => {
    await page.goto('songs/', { waitUntil: 'domcontentloaded' });

    const liveScript = page.locator('main script[src*="site-live-panel.js"]');
    if ((await liveScript.count()) > 0) {
      await expect(liveScript).not.toHaveAttribute('data-show-order', '');
    }
  });

  test('футер: подпись из Sanity, кнопки «Обратная связь» и «Поделиться»', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const footer = page.locator('footer.wrap');
    await expect(footer).toBeVisible();

    const feedbackBtn = footer.locator('#footer-feedback-btn');
    const shareBtn = footer.locator('#footer-share-btn');
    await expect(feedbackBtn).toBeVisible();
    await expect(shareBtn).toBeVisible();

    // Закрываем баннер cookie, если он перекрывает футер в чистом профиле браузера
    const cookieDismiss = page.locator('.cookie-consent button[data-choice="no"]');
    if (await cookieDismiss.isVisible()) {
      await cookieDismiss.click();
      await expect(page.locator('.cookie-consent')).toBeHidden();
    }

    // Кнопка обратной связи имеет aria-haspopup="dialog" — проверяем открытие диалога
    await feedbackBtn.click();
    const openDialog = page.locator('dialog.site-feedback[open], dialog[open]').first();
    await expect(openDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(openDialog).toBeHidden();

    expect(jsErrors).toEqual([]);
  });

  test('SEO-теги, canonical, PWA-манифест и иконки валидны', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toMatch(/^https:\/\//);

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toMatch(/^https:\/\//);

    // Если OG-картинка лежит на Sanity CDN — проверяем, что она реально отдаётся (200)
    if (ogImage?.includes('cdn.sanity.io')) {
      const ogRes = await page.request.get(ogImage);
      expect(ogRes.status(), `OG-картинка недоступна: ${ogImage}`).toBe(200);
    }

    // Проверка manifest.webmanifest
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const manifestRes = await page.request.get(new URL(manifestHref!, page.url()).toString());
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name || manifestJson.short_name).toBeTruthy();
  });

  test('site-sanity-preview.js загружается только при параметре ?sanity-preview=', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('script[src*="site-sanity-preview.js"]')).toHaveCount(0);

    await page.goto('./?sanity-preview=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('script[src*="site-sanity-preview.js"]')).toHaveCount(1);
  });
});