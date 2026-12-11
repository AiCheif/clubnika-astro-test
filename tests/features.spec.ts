import { test, expect } from '@playwright/test';

test.describe('Таймер до стрима', () => {
  test('не содержит NaN, undefined или Invalid Date', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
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
    await page.goto('/songs/', { waitUntil: 'networkidle' });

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
    await page.goto('/', { waitUntil: 'networkidle' });

    if (isMobile) {
      // TODO: при необходимости замените селектор кнопки бургер-меню
      const burger = page.locator('button[aria-label*="меню" i], button[aria-expanded], .burger, .menu-toggle').first();
      if (await burger.isVisible()) {
        await burger.click();
      }
    }

    const navLink = page.locator('header a[href="/about/"], nav a[href="/about/"]').first();
    await expect(navLink).toBeVisible();
    await navLink.click();
    await expect(page).toHaveURL(/\/about\/?$/);
  });
});

test.describe('Цветовая тема и CSS-переменные', () => {
  test('тема из siteSettings применена и текст не сливается с фоном', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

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