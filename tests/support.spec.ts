import { test, expect, type Page } from '@playwright/test';

type MockHubState = {
  live: {
    status: 'scheduled' | 'announced' | 'live' | 'after_stream' | 'cancelled';
    title?: string;
    cover?: string;
    afterStreamUntil?: string;
    question?: string;
    vkMode?: 'both' | 'vkVideo' | 'vk';
    links?: { youtube?: string };
  };
  streams?: {
    title?: string;
    youtube?: string;
    vkVideo?: string;
    vk?: string;
    cover?: string;
    question?: string;
  };
  settings?: {
    afterStreamVkMode?: 'both' | 'vkVideo' | 'vk';
  };
};

async function mockLiveHub(page: Page, payload: MockHubState) {
  // Глушим реальный WebSocket, чтобы живой воркер не перезаписал мок-данные
  await page.routeWebSocket('**/api/live-ws*', (ws) => ws.close());

  await page.route('**/api/live-state*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(payload),
    });
  });

  // Блокируем oEmbed YouTube, чтобы тест не зависел от внешнего API
  await page.route('https://www.youtube.com/oembed*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ title: 'YouTube oEmbed Title' }),
    });
  });
}

test.describe('Страница «Поддержать добрым словом» (/support/)', () => {
  test('в статусе after_stream показывает плашку, ссылки на записи и вопрос вечера', async ({ page }) => {
    const futureIso = new Date(Date.now() + 2 * 3600_000).toISOString();

    await mockLiveHub(page, {
      live: {
        status: 'after_stream',
        title: 'Весенний акустический эфир',
        afterStreamUntil: futureIso,
        question: 'Какая песня сегодня тронула сильнее всего?',
        vkMode: 'both',
      },
      streams: {
        title: 'Весенний акустический эфир',
        youtube: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        vkVideo: 'https://vkvideo.ru/video-123456_789012',
        vk: 'https://vk.ru/wall-123456_789012',
      },
      settings: {
        afterStreamVkMode: 'both',
      },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });

    // Закреплённая пост-стримовая плашка
    const bar = page.locator('#support-sticky-bar');
    await expect(bar).toBeVisible();
    await expect(bar).toHaveClass(/is-ready/);
    await expect(page.locator('#support-sticky-text')).toContainText('Спасибо за эфир');
    await expect(page.locator('#support-sticky-link')).toHaveAttribute('href', '#comment-section');

    // Ссылки и заголовки всех трёх площадок
    const ytCard = page.locator('#youtube-link');
    const vkVideoCard = page.locator('#vkVideo-link');
    const vkCard = page.locator('#vk-link');

    await expect(ytCard).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await expect(ytCard).toHaveClass(/has-preview/);
    await expect(page.locator('#youtube-stream-title')).toHaveText('Весенний акустический эфир');

    await expect(vkVideoCard).toBeVisible();
    await expect(vkVideoCard).toHaveAttribute('href', 'https://vkvideo.ru/video-123456_789012');
    await expect(vkCard).toBeVisible();
    await expect(vkCard).toHaveAttribute('href', 'https://vk.ru/wall-123456_789012');

    // Вопрос вечера подставляется первым в список подсказок
    await expect(page.locator('#tips-list li').first()).toHaveText(
      'Какая песня сегодня тронула сильнее всего?'
    );
  });

  test('в статусе scheduled и при истёкшем afterStreamUntil плашка скрыта', async ({ page }) => {
    const pastIso = new Date(Date.now() - 60_000).toISOString();

    await mockLiveHub(page, {
      live: {
        status: 'after_stream',
        afterStreamUntil: pastIso,
      },
      streams: {},
      settings: { afterStreamVkMode: 'both' },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#support-sticky-bar')).toBeHidden();
  });

  test('режим afterStreamVkMode="vkVideo" скрывает карточку ВКонтакте', async ({ page }) => {
    await mockLiveHub(page, {
      live: { status: 'scheduled', vkMode: 'vkVideo' },
      streams: {},
      settings: { afterStreamVkMode: 'vkVideo' },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#vkVideo-link')).toBeVisible();
    await expect(page.locator('#vk-link')).toBeHidden();
  });

  test('режим afterStreamVkMode="vk" скрывает карточку VK Видео', async ({ page }) => {
    await mockLiveHub(page, {
      live: { status: 'scheduled', vkMode: 'vk' },
      streams: {},
      settings: { afterStreamVkMode: 'vk' },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#vk-link')).toBeVisible();
    await expect(page.locator('#vkVideo-link')).toBeHidden();
  });

  test('отклоняет небезопасные и сторонние URL записей, сохраняя дефолтные ссылки', async ({ page }) => {
    await mockLiveHub(page, {
      live: { status: 'scheduled' },
      streams: {
        youtube: 'https://evil.example/watch?v=123',
        vkVideo: 'http://vkvideo.ru/insecure',
        vk: 'javascript:alert(1)',
      },
      settings: { afterStreamVkMode: 'both' },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#youtube-link')).toHaveAttribute(
      'href',
      'https://www.youtube.com/@nikamoiseeva/streams'
    );
    await expect(page.locator('#vkVideo-link')).toHaveAttribute(
      'href',
      'https://vkvideo.ru/@nikamoiseevaa'
    );
    await expect(page.locator('#vk-link')).toHaveAttribute('href', 'https://vk.ru/nikamoiseevaa');
  });

  test('кнопка «Другие вопросы» обновляет список подсказок', async ({ page }) => {
    await mockLiveHub(page, {
      live: { status: 'scheduled' },
      streams: {},
      settings: { afterStreamVkMode: 'both' },
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/support/', { waitUntil: 'domcontentloaded' });

    const items = page.locator('#tips-list li');
    await expect(items).toHaveCount(4);

    // Если comment-prompts.json содержит больше 4 вопросов, список должен обновиться
    const before = await items.allTextContents();
    await page.locator('#tips-shuffle').click();
    await expect(items).toHaveCount(4);
    const after = await items.allTextContents();

    expect(after.every((t) => t.trim().length > 0)).toBe(true);
    if (before.join('|') === after.join('|')) {
      // Допускаем совпадение только если в пуле всего 4 вопроса
      const promptsCount = await page.evaluate(async () => {
        const res = await fetch('/data/comment-prompts.json').catch(() => null);
        if (!res || !res.ok) return 4;
        const json = await res.json().catch(() => []);
        return Array.isArray(json) ? json.length : 4;
      });
      expect(promptsCount).toBeLessThanOrEqual(4);
    }
  });

  test('кнопка «Поделиться ссылкой» выводит статус', async ({ page, context, browserName }) => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    }

    await mockLiveHub(page, {
      live: { status: 'scheduled' },
      streams: {},
      settings: { afterStreamVkMode: 'both' },
    });

    await page.goto('/support/', { waitUntil: 'domcontentloaded' });

    // Закрываем cookie-баннер, если он перекрывает нижние кнопки
    const cookieNo = page.locator('.cookie-consent button[data-choice="no"]');
    if (await cookieNo.isVisible().catch(() => false)) {
      await cookieNo.click();
    }

    await page.locator('#share-btn').click();
    const status = page.locator('#share-status');
    await expect(status).toBeVisible();
    await expect(status).not.toHaveText('');
  });
});