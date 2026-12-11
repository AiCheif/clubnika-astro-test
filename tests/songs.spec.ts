import { test, expect, type Page } from '@playwright/test';

type SongItem = {
  title: string;
  artist: string;
  category?: string;
};

async function readCatalog(page: Page): Promise<SongItem[]> {
  const raw = await page.locator('#catalog-data').textContent();
  return JSON.parse(raw || '[]');
}

test.describe('Страница репертуара (/songs/)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/songs/', { waitUntil: 'networkidle' });
  });

  test('каталог загружается из #catalog-data, счётчик и пагинация корректны', async ({ page }) => {
    const catalog = await readCatalog(page);
    expect(catalog.length, 'Каталог #catalog-data пуст').toBeGreaterThan(0);

    await expect(page.locator('#count')).toHaveText(`Найдено: ${catalog.length} из ${catalog.length}`);

    const firstPageExpected = Math.min(20, catalog.length);
    await expect(page.locator('#songs .song')).toHaveCount(firstPageExpected);

    if (catalog.length > 20) {
      const pages = page.locator('#pages');
      await expect(pages.getByRole('button', { name: 'Назад' })).toBeDisabled();
      await expect(pages.locator('button.current')).toHaveAttribute('aria-current', 'page');

      await pages.getByRole('button', { name: 'Далее' }).click();
      await expect(pages.locator('button.current')).toHaveText('2');
      await expect(pages.getByRole('button', { name: 'Назад' })).toBeEnabled();
    }
  });

  test('поиск поддерживает регистр, нормализацию ё→е, очистку и пустое состояние', async ({ page }) => {
    const catalog = await readCatalog(page);
    const search = page.locator('#search');
    const clearBtn = page.locator('#clear');

    await expect(clearBtn).toBeHidden();

    // Ищем песню с «ё» через «е» (если есть в репертуаре), иначе берём первую песню
    const songWithYo = catalog.find((s) => /ё/i.test(s.title));
    const target = songWithYo ?? catalog[0];
    const query = target.title.toUpperCase().replace(/Ё/g, 'Е');

    await search.fill(query);
    await expect(clearBtn).toBeVisible();
    await expect(page.locator('#songs .song .title', { hasText: target.title }).first()).toBeVisible();

    // Пустой результат + сброс через кнопку в .empty
    await search.fill('яяянесуществующаяпесня999');
    await expect(page.locator('#count')).toHaveText(`Найдено: 0 из ${catalog.length}`);
    await expect(page.locator('#songs .empty')).toBeVisible();

    await page.locator('#songs .empty').getByRole('button', { name: 'Сбросить всё' }).click();
    await expect(search).toHaveValue('');
    await expect(clearBtn).toBeHidden();
    await expect(page.locator('#count')).toHaveText(`Найдено: ${catalog.length} из ${catalog.length}`);
  });

  test('панель фильтров: категории, сортировка, чипсы, бейдж и закрытие по Escape', async ({ page }) => {
    const toggle = page.locator('#filters-toggle');
    const panel = page.locator('#catalog-filters');
    const badge = page.locator('#filters-badge');
    const activeFilters = page.locator('#active-filters');

    await expect(panel).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Открываем фильтры
    await toggle.click();
    await expect(panel).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    // Выбираем категорию «Авторские» и сортировку «По названию»
    await panel.locator('[data-category="original"]').click();
    await expect(panel.locator('[data-category="original"]')).toHaveAttribute('aria-pressed', 'true');

    await panel.locator('[data-sort="title"]').click();
    await expect(panel.locator('[data-sort="title"]')).toHaveAttribute('aria-pressed', 'true');

    // Бейдж показывает 2 активных фильтра, чипсы видны
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('2');
    await expect(activeFilters).toBeVisible();
    await expect(activeFilters.locator('.filter-chip')).toHaveCount(2);

    // Если есть авторские песни, у них должен отображаться бейдж «Авторская»
    const originalRows = await page.locator('#songs .song').count();
    if (originalRows > 0) {
      await expect(page.locator('#songs .song .badge').first()).toHaveText('Авторская');
    }

    // Закрытие панели по Escape возвращает фокус на #filters-toggle
    await panel.locator('[data-category="original"]').focus();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    // Сброс всех фильтров через чипс «Сбросить всё»
    await activeFilters.locator('.filter-chip-clear').click();
    await expect(badge).toBeHidden();
    await expect(activeFilters).toBeHidden();
  });

  test('фильтр по исполнителю и автозакрытие панели на мобильном', async ({ page, isMobile }) => {
    await page.locator('#filters-toggle').click();

    const firstArtistBtn = page.locator('#artist-list button').first();
    await expect(firstArtistBtn).toBeVisible();
    const artistName = (await firstArtistBtn.locator('span').first().textContent())?.trim() || '';

    // Поиск внутри списка исполнителей
    await page.locator('#artist-search').fill(artistName);
    await expect(page.locator('#artist-search-clear')).toBeVisible();
    await expect(page.locator('#artist-list button').first()).toContainText(artistName);

    // Несуществующий исполнитель
    await page.locator('#artist-search').fill('яяянеттакогоартиста999');
    await expect(page.locator('#artist-list .artist-empty')).toHaveText('Исполнители не найдены');

    // Очистка поиска и выбор исполнителя
    await page.locator('#artist-search-clear').click();
    await page.locator('#artist-list button', { hasText: artistName }).first().click();

    await expect(page.locator('#active-filters .filter-chip', { hasText: artistName })).toBeVisible();
    await expect(page.locator('#songs .song .artist').first()).toHaveText(artistName);

    // На мобильных (<= 740px) панель фильтров должна закрыться автоматически
    if (isMobile) {
      await expect(page.locator('#catalog-filters')).toBeHidden();
    } else {
      await expect(page.locator('#catalog-filters')).toBeVisible();
    }
  });

  test('модалка заказа: данные песни, копирование, переход ко всем песням артиста и закрытие', async ({
    page,
    context,
    browserName,
  }) => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    }

    const catalog = await readCatalog(page);

    // Находим артиста, у которого > 1 песни, чтобы проверить кнопку #orderArtistAll
    const counts = new Map<string, number>();
    for (const s of catalog) counts.set(s.artist, (counts.get(s.artist) || 0) + 1);
    const multiSong = catalog.find((s) => (counts.get(s.artist) || 0) > 1) ?? catalog[0];

    await page.locator('#search').fill(multiSong.title);
    const targetRow = page.locator('#songs .song', { hasText: multiSong.title }).first();
    await targetRow.locator('.orderbtn').click();

    const dialog = page.locator('dialog#order');
    await expect(dialog).toBeVisible();
    await expect(dialog).not.toHaveClass(/random-choice/);
    await expect(page.locator('#orderTitle')).toHaveText(multiSong.title);
    await expect(page.locator('#orderArtist')).toHaveText(multiSong.artist);
    await expect(page.locator('#message')).toHaveValue(`${multiSong.artist} — ${multiSong.title}`);

    // Кнопка копирования обновляет #notice
    await page.locator('#copy').click();
    if (browserName === 'chromium') {
      await expect(page.locator('#notice')).toHaveText('✓ Сообщение скопировано');
    } else {
      await expect(page.locator('#notice')).not.toHaveText('');
    }

    // Проверка ссылок на донат-сервисы (если настроены в Sanity)
    const payLinks = dialog.locator('a.pay');
    const payCount = await payLinks.count();
    for (let i = 0; i < payCount; i++) {
      const href = await payLinks.nth(i).getAttribute('href');
      expect(href).toMatch(/^https?:\/\//);
    }

    // Переход ко всем песням артиста (если у артиста > 1 песни)
    const artistAllBtn = page.locator('#orderArtistAll');
    if ((counts.get(multiSong.artist) || 0) > 1) {
      await expect(artistAllBtn).toBeVisible();
      await artistAllBtn.click();
      await expect(dialog).toBeHidden();
      await expect(page.locator('#active-filters .filter-chip', { hasText: multiSong.artist })).toBeVisible();
      await expect(page.locator('#songs .song .artist').first()).toHaveText(multiSong.artist);

      // Открываем модалку снова, чтобы проверить закрытие
      await page.locator('#songs .song .orderbtn').first().click();
      await expect(dialog).toBeVisible();
    }

    // Закрытие модалки по Escape
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});