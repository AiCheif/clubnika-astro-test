import { test, expect, type Page } from '@playwright/test';

async function dismissCookieBanner(page: Page) {
  const cookieNo = page.locator('.cookie-consent button[data-choice="no"]');
  if (await cookieNo.isVisible().catch(() => false)) {
    await cookieNo.click();
  }
}

test.describe('Страница «Мои видео» (/videos/)', () => {
  test('каталог Shorts загружается, счётчики и карточки отображаются', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/videos/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#video-tab-shorts')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#translations')).toBeVisible();
    await expect(page.locator('#performances')).toBeHidden();

    // Ждём инициализации shorts.js
    await expect(page.locator('#shorts-count')).not.toHaveText('');
    await expect(page.locator('#shorts-total-number')).not.toHaveText('…');

    const cardsCount = await page.locator('#shorts-grid .short-card').count();
    expect(cardsCount, 'В #shorts-grid нет карточек').toBeGreaterThan(0);
    expect(jsErrors).toEqual([]);
  });

  test('поиск, фильтры категорий и сортировка в Shorts работают без ошибок', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/videos/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#shorts-count')).not.toHaveText('');

    const search = page.locator('#shorts-search');
    const cards = page.locator('#shorts-grid .short-card');

    // Берём слово из заголовка первой карточки для живого поиска
    const firstTitle = (await cards.first().locator('strong').textContent())?.trim() || '';
    const queryWord = firstTitle.split(/\s+/).find((w) => w.length >= 3) || firstTitle;
    if (queryWord) {
      await search.fill(queryWord);
      await expect(cards.first()).toBeVisible();
    }

    // Пустой результат поиска
    await search.fill('яяянесуществующийролик999');
    await expect(cards).toHaveCount(0);

    // Очистка поиска возвращает карточки
    await search.fill('');
    expect(await cards.count()).toBeGreaterThan(0);

    // Фильтры категорий
    const translationBtn = page.locator('#shorts-filters button[data-filter="translation"]');
    const allBtn = page.locator('#shorts-filters button[data-filter="all"]');

    await translationBtn.click();
    await expect(translationBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(allBtn).toHaveAttribute('aria-pressed', 'false');

    await allBtn.click();
    await expect(allBtn).toHaveAttribute('aria-pressed', 'true');

    // Сортировка
    const sort = page.locator('#shorts-sort');
    await sort.selectOption('views');
    await expect(sort).toHaveValue('views');
    await sort.selectOption('title');
    await expect(sort).toHaveValue('title');

    expect(jsErrors).toEqual([]);
  });

  test('переключатель платформы YouTube ↔ VK Видео обновляет состояние кнопок', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/videos/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#shorts-count')).not.toHaveText('');

    const ytBtn = page.locator('button[data-catalog-platform="youtube"]');
    const vkBtn = page.locator('button[data-catalog-platform="vk"]');

    await vkBtn.click();
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'false');

    await ytBtn.click();
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'false');

    expect(jsErrors).toEqual([]);
  });

  test('вкладка «Песни из эфиров»: загрузка архива, поиск, сортировка и «Показать ещё»', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/videos/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    const perfTab = page.locator('#video-tab-performances');
    const perfSection = page.locator('#performances');

    await perfTab.click();
    await expect(perfTab).toHaveAttribute('aria-selected', 'true');
    await expect(perfSection).toBeVisible();
    await expect(page.locator('#translations')).toBeHidden();

    // Ждём завершения загрузки архива в performances.js
    await expect(page.locator('#performances-count')).not.toHaveText('Загрузка архива…', {
      timeout: 15_000,
    });

    const listItems = page.locator('#performances-list > *');
    const initialCount = await listItems.count();
    expect(initialCount, 'Список #performances-list пуст').toBeGreaterThan(0);

    // Если есть кнопка «Показать ещё» — проверяем подгрузку
    const moreBtn = page.locator('#performances-more');
    if (await moreBtn.isVisible()) {
      await moreBtn.click();
      await expect.poll(async () => listItems.count()).toBeGreaterThan(initialCount);
    }

    // Поиск несуществующей песни и сброс
    const perfSearch = page.locator('#performances-search');
    await perfSearch.fill('яяянесуществующаяпесня999');
    await expect(listItems).toHaveCount(0);

    await perfSearch.fill('');
    await expect.poll(async () => listItems.count()).toBeGreaterThan(0);

    // Сортировка
    const perfSort = page.locator('#performances-sort');
    await perfSort.selectOption('newest');
    await expect(perfSort).toHaveValue('newest');
    await perfSort.selectOption('count');
    await expect(perfSort).toHaveValue('count');

    expect(jsErrors).toEqual([]);
  });

  test('хэш /videos/#moments перенаправляет на /about/#moments', async ({ page }) => {
    await page.goto('/videos/#moments', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/about\/#moments$/);
  });
});