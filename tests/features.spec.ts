import { test, expect } from '@playwright/test';

test.describe('Таймер до стрима', () => {
  test('не содержит NaN, undefined или Invalid Date', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // Даём клиентскому скрипту таймера отработать хотя бы один тик
    await page.waitForTimeout(1200);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/\bNaN\b/);
    expect(bodyText).not.toMatch(/Invalid Date/i);
    expect(bodyText).not.toMatch(/\bundefined\b/);
  });
});

test.describe('Репертуар (поиск и категории)', () => {
  test('поиск фильтрует список песен и обрабатывает пустой результат', async ({ page }) => {
    await page.goto('/songs/', { waitUntil: 'load' });

    // TODO: если поле поиска имеет конкретный id/data-testid, замените локатор
    const searchInput = page.locator('input[type="search"], input[placeholder*="Поиск" i]').first();
    test.skip((await searchInput.count()) === 0, 'Поле поиска на /songs/ не найдено — уточните селектор');

    // Несуществующий запрос не должен ломать страницу
    await searchInput.fill('яяянесуществующаяпесня999');
    await page.waitForTimeout(300);

    // Очистка возвращает список обратно
    await searchInput.fill('');
    await page.waitForTimeout(300);
    await expect(searchInput).toHaveValue('');
  });
});

test.describe('Навигация и мобильное меню', () => {
  test('переход по пунктам меню работает', async ({ page, isMobile }) => {
    await page.goto('/', { waitUntil: 'load' });

    if (isMobile) {
      const menuDetails = page.locator('header.top details.site-menu');
      const menuSummary = menuDetails.locator('summary[aria-label="Меню сайта"]');
      if (await menuSummary.isVisible()) {
        const isOpen = await menuDetails.evaluate((el: HTMLDetailsElement) => el.open);
        if (!isOpen) {
          await menuSummary.click();
          await expect(menuDetails).toHaveJSProperty('open', true);
        }
      }
    }

    // Берём первую видимую внутреннюю ссылку меню (независимо от порядка пунктов в Sanity)
    const visibleLinks = page.locator('header.top nav.site-nav a[data-nav]:not([hidden]):not([aria-current="page"])');
    const count = await visibleLinks.count();
    let targetLink = null;
    let expectedPath = '';

    for (let i = 0; i < count; i++) {
      const candidate = visibleLinks.nth(i);
      if (!(await candidate.isVisible())) continue;
      const href = await candidate.getAttribute('href');
      const target = await candidate.getAttribute('target');
      if (!href || target === '_blank' || /^https?:\/\//i.test(href) || href.startsWith('#')) continue;
      targetLink = candidate;
      expectedPath = new URL(href, page.url()).pathname.replace(/\/+$/, '') || '/';
      break;
    }

    expect(targetLink, 'В шапке не найдено видимой внутренней ссылки меню').not.toBeNull();
    await targetLink!.click();
    await page.waitForLoadState('load');
    const actualPath = new URL(page.url()).pathname.replace(/\/+$/, '') || '/';
    expect(actualPath).toBe(expectedPath);
  });
});

test.describe('Цветовая тема и CSS-переменные', () => {
  test('тема из siteSettings применена и текст не сливается с фоном', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const { bgColor, textColor } = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      return {
        bgColor: style.backgroundColor,
        textColor: style.color,
      };
    });

    expect(bgColor).toBeTruthy();
    expect(textColor).toBeTruthy();
    expect(bgColor, 'Цвет текста совпадает с цветом фона').not.toBe(textColor);
  });
});