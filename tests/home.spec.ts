import { test, expect, type Page } from '@playwright/test';

async function dismissCookieBanner(page: Page) {
  const cookieNo = page.locator('.cookie-consent button[data-choice="no"]');
  if (await cookieNo.isVisible().catch(() => false)) {
    await cookieNo.click();
  }
}

test.describe('Главная страница (/) и редирект /release/', () => {
  test('галерея фото в hero переключает снимки и обновляет aria-current', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const heroPhoto = page.locator('#hero-photo');
    await expect(heroPhoto).toBeVisible();

    const controls = page.locator('#photo-controls');
    const buttons = controls.locator('button');
    const count = await buttons.count();

    if (count >= 2) {
      await expect(controls).toBeVisible();
      await expect(buttons.nth(0)).toHaveAttribute('aria-current', 'true');

      const firstSrc = await heroPhoto.getAttribute('src');
      await buttons.nth(1).click();

      await expect(buttons.nth(1)).toHaveAttribute('aria-current', 'true');
      await expect(buttons.nth(0)).toHaveAttribute('aria-current', 'false');
      await expect(heroPhoto).not.toHaveAttribute('src', firstSrc || '');
    }

    expect(jsErrors).toEqual([]);
  });

  test('переключатель YouTube ↔ VK Видео синхронизирует счётчик в hero и карусель Shorts', async ({ page }) => {
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await dismissCookieBanner(page);

    const ytBtn = page.locator('button[data-home-video-platform="youtube"]');
    const vkBtn = page.locator('button[data-home-video-platform="vk"]');
    const videoStat = page.locator('[data-hero-video-stat]');
    const statLabel = videoStat.locator('[data-stat-label]');

    await expect(ytBtn).toBeVisible();
    await expect(vkBtn).toBeVisible();

    // Ждём первичной инициализации карусели YouTube
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#shorts-carousel')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#shorts-track .short-slide-card').first()).toBeVisible();

    const ytExpectedLabel = await videoStat.getAttribute('data-yt-label');
    const vkExpectedLabel = await videoStat.getAttribute('data-vk-label');

    // Переключаемся на VK Видео
    await vkBtn.click();
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'false');
    if (vkExpectedLabel) {
      await expect(statLabel).toHaveText(vkExpectedLabel);
    }

    // Возвращаемся на YouTube
    await ytBtn.click();
    await expect(ytBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(vkBtn).toHaveAttribute('aria-pressed', 'false');
    if (ytExpectedLabel) {
      await expect(statLabel).toHaveText(ytExpectedLabel);
    }
    await expect(page.locator('#shorts-active-info')).toBeVisible();

    expect(jsErrors).toEqual([]);
  });

  test('хэш /#catalog перенаправляет на /songs/', async ({ page }) => {
    await page.goto('/#catalog', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/songs\/$/);
  });

  test('/release/ отдаёт валидные OG/SEO-метатеги и редиректит в /originals/', async ({ page }) => {
    // 1. Проверяем сырой HTML до клиентского location.replace
    const res = await page.request.get('/release/');
    expect(res.status()).toBe(200);
    const html = await res.text();

    expect(html).toContain('name="robots" content="noindex, follow"');
    expect(html).toMatch(/rel="canonical" href="https:\/\/[^"]+\/originals\//);
    expect(html).toMatch(/property="og:title" content="[^"]+"/);
    expect(html).toMatch(/property="og:image" content="https:\/\/[^"]+"/);

    // 2. Проверяем реальный редирект в браузере (с сохранением query-параметров)
    await page.goto('/release/?utm_source=test', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/originals\/([^/?#]+\/)?\?utm_source=test$/);
    await expect(page.locator('h1').first()).toBeVisible();
  });
});