import { test, expect, type Page } from '@playwright/test';

const CORE_ROUTES = [
  '/',
  '/about/',
  '/originals/',
  '/songs/',
  '/news/',
  '/videos/',
  '/signs/',
  '/support/',
];

async function collectErrors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // Сетевые ошибки локального сервера и Sanity CDN отслеживаются с точным URL в failedRequests
    if (/^Failed to load resource:/i.test(text)) return;
    // Временные сетевые сбои внешнего WebSocket в CI не считаем ошибкой вёрстки/JS страницы
    if (/WebSocket connection to 'wss:\/\/clubnika-admin\./i.test(text)) return;
    consoleErrors.push(text);
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    const status = res.status();
    const url = res.url();
    // Проверяем локальные ассеты и картинки Sanity CDN
    if (
      status >= 400 &&
      (url.startsWith('http://127.0.0.1:4321') ||
        url.startsWith('http://localhost:4321') ||
        url.includes('cdn.sanity.io'))
    ) {
      failedRequests.push(`${status} ${url}`);
    }
  });

  return { consoleErrors, pageErrors, failedRequests };
}

for (const route of CORE_ROUTES) {
  test(`Страница ${route}: загрузка, SEO, картинки, отсутствие скролла`, async ({ page }) => {
    const errors = await collectErrors(page);

    const response = await page.goto(route, { waitUntil: 'load' });
    expect(response?.status(), `Ожидался статус 200 для ${route}`).toBe(200);

    // Базовое SEO и Open Graph из Sanity
    const title = await page.title();
    expect(title.trim().length, `Пустой <title> на ${route}`).toBeGreaterThan(2);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.trim().length ?? 0, `Пустой meta description на ${route}`).toBeGreaterThan(5);

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle?.trim().length ?? 0, `Пустой og:title на ${route}`).toBeGreaterThan(2);

    // Один видимый h1
    await expect(page.locator('h1').first()).toBeVisible();

    // Нет горизонтального переполнения (критично для мобильного Safari)
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx, `Горизонтальный скролл на ${route} (+${overflowPx}px)`).toBeLessThanOrEqual(1);

    // Все загруженные и видимые изображения не должны быть битыми
    // (отложенные loading="lazy" за пределами экрана/карусели имеют complete === false до прокрутки — это норма)
    const brokenImages = await page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => {
          if (img.offsetParent === null) return false;
          if (img.complete) return img.naturalWidth === 0;
          return img.loading !== 'lazy';
        })
        .map((img) => img.src)
    );
    expect(brokenImages, `Битые изображения на ${route}`).toEqual([]);

    expect(errors.consoleErrors, `Ошибки в console на ${route}`).toEqual([]);
    expect(errors.pageErrors, `Непойманные JS-ошибки на ${route}`).toEqual([]);
    expect(errors.failedRequests, `Сетевые ошибки на ${route}`).toEqual([]);
  });
}

test('Отдельные страницы релизов /originals/{slug}/ открываются без ошибок', async ({ page }) => {
  await page.goto('/originals/', { waitUntil: 'load' });

  const releaseLinks = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/originals/"]'))
      .map((a) => new URL(a.href).pathname)
      .filter((path) => path !== '/originals/' && path !== '/originals')
  );

  const uniqueLinks = [...new Set(releaseLinks)];

  for (const href of uniqueLinks) {
    const errors = await collectErrors(page);
    const res = await page.goto(href, { waitUntil: 'load' });
    expect(res?.status(), `Страница релиза ${href} не открылась`).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(errors.pageErrors).toEqual([]);
  }
});

test('Страница 404 корректно отдаётся и содержит ссылку на главную', async ({ page }) => {
  const res = await page.goto('/non-existent-page-check-404/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('a[href="/"], main a[data-home-link]').first()).toBeVisible();
});