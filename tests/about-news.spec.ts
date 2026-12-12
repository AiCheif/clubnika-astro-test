import { test, expect, type Page } from '@playwright/test';

async function dismissCookieBanner(page: Page) {
  const cookieNo = page.locator('.cookie-consent button[data-choice="no"]');
  if (await cookieNo.isVisible().catch(() => false)) {
    await cookieNo.click();
  }
}

test.describe('Страница «Обо мне» (/about/) и фотогалерея (/about/gallery/)', () => {
  test('блок «Моменты эфиров»: загрузка, поиск, фильтры и «Показать ещё»', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/about/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    const countEl = page.locator('#moments-count');
    // Ждём завершения загрузки stream-highlights.js
    await expect(countEl).not.toHaveText('Загрузка моментов…', {
      timeout: 15_000,
    });

    const items = page.locator('#moments-grid > *');
    const initialCount = await items.count();
    expect(initialCount, 'Список #moments-grid пуст').toBeGreaterThan(0);

    // Кнопка «Показать ещё» (если моментов больше одной порции)
    const moreBtn = page.locator('#moments-more');
    if (await moreBtn.isVisible()) {
      await moreBtn.click();
      await expect.poll(async () => items.count()).toBeGreaterThan(initialCount);
    }

    // Фильтр категорий
    const funnyBtn = page.locator('#moments-filters button[data-filter="funny"]');
    const allBtn = page.locator('#moments-filters button[data-filter="all"]');

    await funnyBtn.click();
    await expect(funnyBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(allBtn).toHaveAttribute('aria-pressed', 'false');

    await allBtn.click();
    await expect(allBtn).toHaveAttribute('aria-pressed', 'true');

    // Поиск несуществующего момента и сброс (проверяем через #moments-count, т.к. в сетке может быть заглушка)
    const countBeforeSearch = (await countEl.textContent()) || '';
    const search = page.locator('#moments-search');

    await search.fill('яяянесуществующиймомент999');
    await expect(countEl).not.toHaveText(countBeforeSearch);

    await search.fill('');
    await expect(countEl).toHaveText(countBeforeSearch);

    expect(jsErrors).toEqual([]);
  });

  test('хэши /about/#catalog и /about/#gallery перенаправляют на нужные разделы', async ({ page }) => {
    await page.goto('/about/#catalog', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/songs\/$/);

    await page.goto('/about/#gallery', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/about\/gallery\/$/);
  });

  test('фотогалерея /about/gallery/: фото или пустое состояние и возврат в «Обо мне»', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    const res = await page.goto('/about/gallery/', { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);
    await dismissCookieBanner(page);

    await expect(page.locator('.gallery-hero h1')).toBeVisible();

    const galleryLinks = page.locator('#gallery .about-gallery a');
    const emptyState = page.locator('.gallery-empty');

    if ((await galleryLinks.count()) > 0) {
      const firstLink = galleryLinks.first();
      const firstImg = firstLink.locator('img');

      await expect(firstLink).toHaveAttribute('href', /.+/);
      await expect(firstImg).toHaveAttribute('src', /.+/);

      // Прокручиваем к первому фото (учитывая loading="lazy") и проверяем, что оно не битое
      await firstImg.scrollIntoViewIfNeeded();
      await expect
        .poll(async () => firstImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
        .toBe(true);
    } else {
      await expect(emptyState).toBeVisible();
    }

    // Проверка кнопки возврата на /about/
    const backLink = page.locator('.gallery-top-nav a');
    await expect(backLink).toBeVisible();
    await backLink.click();
    await expect(page).toHaveURL(/\/about\/$/);

    expect(jsErrors).toEqual([]);
  });
});

test.describe('Страница «Новости» (/news/)', () => {
  test('лента новостей загружается, отображает карточки и поддерживает «Показать ещё»', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/news/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    // Ждём завершения инициализации news.js
    const grid = page.locator('#news-grid');
    await expect(grid).toBeVisible({ timeout: 15_000 });

    const cards = grid.locator('> *');
    const initialCount = await cards.count();
    expect(initialCount, 'Лента #news-grid пуста').toBeGreaterThan(0);

    const moreBtn = page.locator('#news-more-btn');
    if (await moreBtn.isVisible()) {
      await moreBtn.click();
      await expect.poll(async () => cards.count()).toBeGreaterThan(initialCount);
    }

    expect(jsErrors).toEqual([]);
  });
});