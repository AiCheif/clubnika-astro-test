import { test, expect, type Page } from '@playwright/test';

async function dismissCookieBanner(page: Page) {
  const cookieNo = page.locator('.cookie-consent button[data-choice="no"]');
  if (await cookieNo.isVisible().catch(() => false)) {
    await cookieNo.click();
  }
}

test.describe('Видеоплеер фрагментов (/video-player/)', () => {
  test('архив загружается, список песен и кнопки управления активируются', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/video-player/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#vfp-status')).not.toHaveText('Загрузка архива…', {
      timeout: 15_000,
    });

    await expect(page.locator('#vfp-play-all')).toBeEnabled();
    await expect(page.locator('#vfp-mix-all')).toBeEnabled();

    const itemsCount = await page.locator('#vfp-list > *').count();
    expect(itemsCount, 'Список #vfp-list пуст').toBeGreaterThan(0);
    expect(jsErrors).toEqual([]);
  });

  test('переключение режимов отображения плеера и площадки YouTube ↔ VK Видео', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/video-player/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    const stage = page.locator('#vfp-stage');
    await expect(stage).toHaveAttribute('data-mode', 'controls');

    // Сначала mini → controls, потом collapsed (в свёрнутом режиме кнопка mini скрыта CSS)
    for (const mode of ['mini', 'controls', 'collapsed'] as const) {
      const btn = page.locator(`button[data-set-mode="${mode}"]`);
      await btn.click();
      await expect(stage).toHaveAttribute('data-mode', mode);
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
    }

    // Разворачиваем обратно из collapsed
    const controlsBtn = page.locator('button[data-set-mode="controls"]');
    if (await controlsBtn.isVisible()) {
      await controlsBtn.click();
    } else {
      await page.locator('button[data-set-mode="collapsed"]').click();
    }
    await expect(stage).not.toHaveAttribute('data-mode', 'collapsed');

    // Переключатель площадки
    const ytBtn = page.locator('button[data-vfp-platform="youtube"]');
    const vkBtn = page.locator('button[data-vfp-platform="vk"]');

    await vkBtn.click();
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'false');

    await ytBtn.click();
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'false');

    expect(jsErrors).toEqual([]);
  });

  test('вкладки «Песни / Эфиры», поиск и сортировка в каталоге', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.goto('/video-player/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#vfp-status')).not.toHaveText('Загрузка архива…', {
      timeout: 15_000,
    });

    const listItems = page.locator('#vfp-list > *');
    const search = page.locator('#vfp-search');
    const sort = page.locator('#vfp-sort');

    // Пустой результат поиска и сброс
    await search.fill('яяянесуществующийтрек999');
    await expect(listItems).toHaveCount(0);

    await search.fill('');
    await expect.poll(async () => listItems.count()).toBeGreaterThan(0);

    // Сортировка
    await sort.selectOption('newest');
    await expect(sort).toHaveValue('newest');
    await sort.selectOption('count');
    await expect(sort).toHaveValue('count');

    // Переключение на вкладку «Эфиры» и обратно
    const streamsTab = page.locator('#vfp-tab-streams');
    const songsTab = page.locator('#vfp-tab-songs');

    await streamsTab.click();
    await expect(streamsTab).toHaveAttribute('aria-pressed', 'true');
    await expect(songsTab).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => listItems.count()).toBeGreaterThan(0);

    await songsTab.click();
    await expect(songsTab).toHaveAttribute('aria-pressed', 'true');

    expect(jsErrors).toEqual([]);
  });

  test('плейлисты: создание, открытие, возврат к списку и удаление', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));
    // Автоматически подтверждаем confirm(), если удаление плейлиста его запрашивает
    page.on('dialog', (dialog) => dialog.accept());

    await page.goto('/video-player/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    await page.locator('#vfp-tab-playlists').click();
    await expect(page.locator('#vfp-playlists-view')).toBeVisible();
    await expect(page.locator('#vfp-catalog-view')).toBeHidden();

    const playlistName = 'Тестовый плейлист';
    await page.locator('#vfp-pl-name').fill(playlistName);
    await page.locator('#vfp-pl-create button[type="submit"]').click();

    const card = page.locator('#vfp-pl-cards', { hasText: playlistName });
    await expect(card).toBeVisible();

    // Открываем созданный плейлист
    await page.locator('#vfp-pl-cards > *', { hasText: playlistName }).first().click();
    await expect(page.locator('#vfp-pl-detail')).toBeVisible();
    await expect(page.locator('#vfp-pl-title')).toHaveText(playlistName);

    // Удаляем плейлист и проверяем возврат к списку
    await page.locator('#vfp-pl-delete').click();
    await expect(page.locator('#vfp-pl-index')).toBeVisible();
    await expect(page.locator('#vfp-pl-cards')).not.toContainText(playlistName);

    expect(jsErrors).toEqual([]);
  });
});