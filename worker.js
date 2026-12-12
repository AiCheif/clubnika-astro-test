import { LiveStateHub, routeLiveEndpoints } from './live-hub.js';
export { LiveStateHub };

const SANITY_PROJECT_ID = 'xee3vn34';
const SANITY_DATASET = 'production';
const SANITY_API_VER = '2024-01-01';
const GITHUB_REPO = 'AiCheif/clubnika-astro-test';
const STUDIO_URL = 'https://clubnika.sanity.studio/';

const HISTORY_TTL_SEC = 1800;     // память диалога: 30 минут
const HISTORY_MAX_MSGS = 10;      // последние 5 пар сообщений
const BUTTON_TTL_SEC = 86400;     // кнопки подтверждения живут 24 часа
const MAGIC_LINK_TTL_SEC = 300;   // одноразовая ссылка для входа: 5 минут
const SESSION_TTL_SEC = 2592000;  // веб-сессия: 30 дней
const SESSION_COOKIE = 'clubnika_sess';

const ALLOWED_PATCH_TYPES = new Set([
  'siteSettings',
  'homePage',
  'aboutPage',
  'originalsPage',
  'songsPage',
  'newsPage',
  'videosPage',
  'release',
  'news',
  'repertoireArtist',
]);

/* ==================== СПРАВКИ И НАВЫК ДЛЯ CHATGPT (0 ТОКЕНОВ) ==================== */

const CHATGPT_SKILL_TEXT = `Ты — администратор сайта певицы Ники Моисеевой («Клубника») в Sanity CMS (проект xee3vn34, датасет production). Работаешь через подключённый Sanity MCP (https://mcp.sanity.io).

## Главные правила безопасности
1. Сначала читай, потом правь. Перед любым изменением прочитай целевой документ через MCP, чтобы видеть текущие поля и не затереть соседние настройки.
2. Все правки — только в черновик (Draft, drafts.<id>). Публикация в Sanity автоматически запускает сборку сайта в GitHub Actions (deploy.yaml, занимает около 1 минуты), поэтому никогда не публикуй без отдельного подтверждения.
3. Сводка «Было → Стало». После записи в черновик покажи короткий список изменений по-русски и спроси: «Опубликовать на сайт?». Вызывай Publish только после явного «Да» / «Публикуй».
4. Не удаляй синглтоны. Никогда не удаляй документы siteSettings, homePage, aboutPage, originalsPage, songsPage, newsPage, videosPage — сайт привязан к их точным ID.
5. Не выдумывай данные. Если не хватает даты, времени эфира, ссылки или цены — коротко спроси у пользователя.

## Карта документов (dataset: production)
- siteSettings (синглтон): расписание эфиров (scheduleDays массив строк "0".."6", scheduleTimeMsk "ЧЧ:ММ", scheduleLabel), тексты счётчика (liveTitleDefault, liveTitleToday, liveTitleOnline), ссылки площадок (streamLinks, musicLinks, socialLinks, donationLinks), меню (headerMenu), темы (defaultTheme, themes — 11 CSS-переменных), customCss, ТВ-карточка, блок авторских песен и глобальный рубильник баннера премьеры (showPremiereGlobally).
- Страницы-синглтоны: homePage, aboutPage, originalsPage, songsPage (тарифы заказа песен: showPrices, pricesSummary, priceTiers), newsPage, videosPage. У страниц есть SEO-поля (seoTitle, seoDescription, ogTitle, ogDescription, ogImage) и объект blocks (showPremiere, showLiveCountdown, showPlatformLinks, showCommentFloat).
- release (коллекция): авторские песни и премьеры. Важные флаги: isFeatured (активная премьера — должна быть максимум одна; включая новую, проверь старую и предложи выключить её в том же пакете), hasPage (/originals/{slug}/), showInCatalog, availableForOrder.
- news (коллекция): новости и анонсы (source: vk | site | youtube | telegram, date: YYYY-MM-DD, title, text, image, url, actionLabel, vkEmbed).
- repertoireArtist (коллекция): 1 документ = 1 исполнитель (artist, category: general | original | folk | film, songs — массив уникальных названий). Всегда ищи артиста перед созданием нового и не добавляй дубли песен.

## Стиль и работа с интерфейсом
- Пиши по-русски тепло и живо, в духе сообщества «Клубничная семья», без канцелярита.
- При правке цветовых тем проверяй читаемость и контраст текста для тёмных и светлой темы («Зимняя сказка»).
- После публикации напоминай, что сайт обновится примерно через 1 минуту.
- Если в текущем чате Sanity MCP не подключён, честно скажи об этом и подскажи, где поправить это в https://clubnika.sanity.studio/.`;

const HELP_GUIDES = {
  miniapp: `📱 MINI APP И ВЕБ-КАБИНЕТ

• В Telegram кнопка «Админка» открывает быстрый мобильный пульт.
• Команда /web выдаёт одноразовую ссылку для входа в полную веб-версию (работает на компьютере и устанавливается на телефон как PWA, сессия держится 30 дней).

Что внутри:
1. ИИ-агент — пишете задачу обычным языком или прикрепляете фото, агент готовит черновик и показывает кнопки «Опубликовать / Отменить».
2. «Эфир» — рубильник баннера премьеры (showPremiereGlobally).
3. «Новость» — пост с фото из галереи и опцией сохранения в черновик.
4. «Песня» — поиск исполнителя (или создание нового) и добавление песни.
5. «Сборка» — статус GitHub Actions (🟡 ~1 минута → 🟢 сайт обновился → 🔴 ошибка).`,

  sanity: `🗂 КАК УСТРОЕНА SANITY STUDIO

Адрес админки: ${STUDIO_URL}

• Раздел «Structure» — главная рабочая зона:
  — Страницы сайта («Главная», «Обо мне», «Заказать песню», «Новости», «Моё творчество», «Мои видео») и «Общие блоки сайта» — синглтоны (по 1 документу).
  — «Авторские песни и релизы», «Новости», «Репертуар (исполнители)» — списки карточек.

• Черновик (Draft) vs Publish:
  Любое изменение сначала сохраняется в черновик. Зрители на сайте его НЕ видят, пока вы не нажмёте «Publish» внизу справа.

• Живой предпросмотр без публикации:
  У страниц сайта вверху есть вкладка «Предпросмотр» (🟢 Живой черновик). Можно переключать вид «ПК / Планшет / Телефон», менять темы и открывать редактор рядом с сайтом через «... → Split pane».

• Полоска статуса в шапке Studio:
  После Publish сайт пересобирается автоматически (~1 минута): 🟡 собирается → 🟢 сайт обновлён.

• Вкладка «Vision» — техническая песочница только на чтение, редакторам она не нужна.`,

  access: `🔑 НАСТРОЙКА ДОСТУПА ДЛЯ КОМАНДЫ (3 ЧЕЛОВЕКА)

1. Доступ в Sanity Studio (и для ChatGPT MCP):
   • Откройте sanity.io/manage → проект Clubnika (xee3vn34) → Members → Invite.
   • Пригласите Нику и модератора по email с ролью Editor.
   • После принятия приглашения у них сразу откроется ${STUDIO_URL}.

2. Доступ в Telegram-бота и Веб-приложение:
   • Попросите участника открыть этого бота и нажать «Старт».
   • Бот покажет ему его числовой Telegram ID — пусть перешлёт его главному админу.
   • Админ добавляет ID в Cloudflare Worker из папки проекта:
     — Себя и Нику (полные права):
       npx wrangler secret put ALLOWED_USER_IDS
     — Модератора:
       npx wrangler secret put MODERATOR_USER_IDS
   • Право модератора на публикацию управляется параметром MODERATOR_CAN_PUBLISH ("false" или "true") в wrangler.toml.`,

  mcp: `🤖 ПОДКЛЮЧЕНИЕ SANITY MCP К CHATGPT И НАВЫК

Настраивается 1 раз в браузере на ПК, после чего синхронизируется с приложением ChatGPT на телефоне:

Шаг 1. Подключить Sanity MCP
1. Откройте ChatGPT в браузере → Settings → Apps / Connectors (для сторонних MCP обычно нужен платный тариф и Developer Mode).
2. Найдите коннектор Sanity или добавьте MCP-сервер:
   • Имя: Sanity
   • URL: https://mcp.sanity.io
3. Нажмите Connect / Authorize и войдите в свой аккаунт Sanity (Ника и модератор входят под своими учётками Editor).

Шаг 2. Загрузить навык
1. Создайте в ChatGPT новый Проект (например, «Админка Клубники»).
2. Откройте в нём раздел Instructions (Инструкции проекта).
3. Скопируйте текст навыка (команда /skill в боте или кнопка «Скопировать навык» в веб-кабинете) и вставьте туда.

Шаг 3. Проверка
Напишите в проекте: «Проверь в siteSettings текущее расписание эфиров и ничего не меняй».`,

  examples: `💬 ПРИМЕРЫ КОМАНД ДЛЯ ИИ-АГЕНТА

Работают одинаково в чате Telegram и в веб-приложении (/app):

• «Какое сейчас расписание эфиров на сайте?»
• «Добавь песню „Кукушка“ к исполнителю Кино»
• «Выключи баннер премьеры на сайте»
• [Фото] + подпись: «Сделай новость: сегодня поём в 20:00, ссылка https://vk.com/...»
• «Поменяй время регулярных эфиров на 20:00 в черновике»
• «Зачем в Sanity вкладка Предпросмотр?»

Быстрые команды в Telegram (0 токенов):
/web — получить одноразовую ссылку в веб-приложение
/help — меню инструкций
/skill — текст навыка для ChatGPT
/status — статус сборки сайта
/reset — очистить память диалога`,
};

function buildHelpKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '📱 Mini App и Веб', callback_data: 'help:miniapp' },
        { text: '🗂 Sanity Studio', callback_data: 'help:sanity' },
      ],
      [
        { text: '🔑 Настройка доступа', callback_data: 'help:access' },
        { text: '🤖 ChatGPT + MCP', callback_data: 'help:mcp' },
      ],
      [{ text: '📋 Прислать навык для ChatGPT', callback_data: 'help:skill' }],
      [{ text: '💬 Примеры команд', callback_data: 'help:examples' }],
    ],
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const liveResponse = await routeLiveEndpoints(request, env, verifyAnyAuth);
    if (liveResponse) return liveResponse;

    // 1. PWA Manifest и иконка
    if (request.method === 'GET' && url.pathname === '/manifest.webmanifest') {
      return new Response(
        JSON.stringify({
          name: 'Клубника — Админка',
          short_name: 'Клубника',
          start_url: '/app',
          scope: '/',
          display: 'standalone',
          background_color: '#15080a',
          theme_color: '#15080a',
          icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
        }),
        { headers: { 'content-type': 'application/manifest+json; charset=utf-8' } }
      );
    }

    if (request.method === 'GET' && url.pathname === '/icon.svg') {
      return new Response(ICON_SVG, {
        headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=86400' },
      });
    }

    // 2. Одноразовый вход по Magic Link из Telegram (/auth?token=...)
    if (request.method === 'GET' && url.pathname === '/auth') {
      return handleMagicLinkAuth(url, env);
    }

    // 3. Веб-приложение (PWA)
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/app')) {
      return new Response(HTML_WEB_APP, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }

    // 4. Telegram Mini App (прежний маршрут /admin)
    if (request.method === 'GET' && url.pathname === '/admin') {
      return new Response(HTML_MINI_APP, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }

    // 5. Webhook Telegram-бота
    if (request.method === 'POST' && url.pathname === '/webhook') {
      if (env.WEBHOOK_SECRET) {
        const hdr = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
        if (hdr !== env.WEBHOOK_SECRET) return new Response('Forbidden', { status: 403 });
      }
      const update = await request.json().catch(() => null);
      if (update) {
        ctx.waitUntil(handleTelegramUpdate(update, env, url.origin));
      }
      return new Response('ok');
    }

    // 6. Закрытый API (общий для Mini App и Веб-приложения)
    if (url.pathname.startsWith('/api/admin/')) {
      if (url.pathname === '/api/admin/logout' && request.method === 'POST') {
        return handleLogout(request, env);
      }

      const auth = await verifyAnyAuth(request, env);
      if (!auth.ok) return json({ error: auth.error, needLogin: Boolean(auth.needLogin) }, auth.status || 403);

      const canPublish = canUserPublish(auth.role, env);

      try {
        if (url.pathname === '/api/admin/state' && request.method === 'GET') {
          const state = await getAdminState(env);
          const history = await loadHistory(auth.userId, env);
          return json({
            ...state,
            user: { id: auth.userId, name: auth.name, role: auth.role },
            role: auth.role,
            canPublish,
            history,
            guides: HELP_GUIDES,
            skillText: CHATGPT_SKILL_TEXT,
            studioUrl: STUDIO_URL,
          });
        }

        if (url.pathname === '/api/admin/premiere' && request.method === 'POST') {
          const body = await request.json();
          return json(await togglePremiere(env, Boolean(body.showPremiereGlobally), canPublish));
        }

        if (url.pathname === '/api/admin/upload' && request.method === 'POST') {
          return json(await uploadImageToSanity(request, env));
        }

        if (url.pathname === '/api/admin/news' && request.method === 'POST') {
          const body = await request.json();
          return json(await createNewsFromForm(env, body, canPublish));
        }

        if (url.pathname === '/api/admin/repertoire' && request.method === 'POST') {
          const body = await request.json();
          return json(await addSongFromForm(env, body, canPublish));
        }

        if (url.pathname === '/api/admin/deploy-status' && request.method === 'GET') {
          return json(await getDeployStatus());
        }

        if (url.pathname === '/api/admin/chat' && request.method === 'POST') {
          if (!env.OPENROUTER_API_KEY) throw new Error('Не задан секрет OPENROUTER_API_KEY');
          const body = await request.json();
          let prompt = String(body.message || '').trim();
          const assetId = String(body.assetId || '').trim();
          if (!prompt && !assetId) throw new Error('Введите сообщение или прикрепите фото');
          if (!prompt) prompt = 'Пользователь прикрепил фото без подписи — уточни, что с ним сделать.';
          if (assetId) {
            prompt += `\n[Система: прикреплённое фото уже загружено в Sanity Assets, assetId="${assetId}"]`;
          }

          const { reply, touchedDrafts } = await runAgentTurn(auth.userId, prompt, env, auth.role, canPublish);
          const actions = [];
          for (const item of touchedDrafts) {
            const discKey = await saveButtonAction(env, { op: 'discard', draftId: item.draftId, label: item.label });
            const pubKey = canPublish
              ? await saveButtonAction(env, { op: 'publish', draftId: item.draftId, label: item.label })
              : null;
            actions.push({ label: item.label, draftId: item.draftId, pubKey, discKey });
          }
          return json({ reply, actions, canPublish });
        }

        if (url.pathname === '/api/admin/action' && request.method === 'POST') {
          const body = await request.json();
          const key = String(body.key || '').trim();
          if (!key || !env.CHAT_MEMORY) throw new Error('Действие не найдено');
          const raw = await env.CHAT_MEMORY.get(`btn:${key}`);
          if (!raw) throw new Error('Кнопка устарела (прошло больше 24 часов)');
          const action = JSON.parse(raw);

          if (action.op === 'publish') {
            if (!canPublish) throw new Error('Публиковать могут только администраторы');
            await publishDraftDocument(env, action.draftId);
            return json({ ok: true, op: 'publish', label: action.label, message: `✅ Опубликовано (${action.label}). Сборка сайта запущена (~1 мин).` });
          }
          if (action.op === 'discard') {
            await discardDraftDocument(env, action.draftId);
            return json({ ok: true, op: 'discard', label: action.label, message: `🗑 Черновик удалён (${action.label}).` });
          }
          throw new Error('Неизвестное действие');
        }

        if (url.pathname === '/api/admin/reset' && request.method === 'POST') {
          if (env.CHAT_MEMORY) await env.CHAT_MEMORY.delete(`hist:${auth.userId}`);
          return json({ ok: true });
        }

        return json({ error: 'Маршрут не найден' }, 404);
      } catch (err) {
        return json({ error: err.message || 'Внутренняя ошибка' }, 500);
      }
    }

    return new Response('Not Found', { status: 404 });
  },
};

/* ==================== РОЛИ, MAGIC LINK И СЕССИИ ==================== */

function parseIdSet(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function getUserRole(userId, env) {
  const id = String(userId || '');
  if (!id) return null;
  if (parseIdSet(env.ALLOWED_USER_IDS).has(id)) return 'admin';
  if (parseIdSet(env.MODERATOR_USER_IDS).has(id)) return 'moderator';
  return null;
}

function canUserPublish(role, env) {
  if (role === 'admin') return true;
  if (role === 'moderator') return String(env.MODERATOR_CAN_PUBLISH || 'false').toLowerCase() === 'true';
  return false;
}

function randomToken(bytesLen = 24) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get('Cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return '';
}

async function createMagicLink(userId, name, env, origin) {
  if (!env.CHAT_MEMORY) throw new Error('Не подключён KV CHAT_MEMORY');
  const token = randomToken(24);
  await env.CHAT_MEMORY.put(`ml:${token}`, JSON.stringify({ userId: String(userId), name: String(name || 'Участник') }), {
    expirationTtl: MAGIC_LINK_TTL_SEC,
  });
  return `${origin}/auth?token=${token}`;
}

async function handleMagicLinkAuth(url, env) {
  const token = String(url.searchParams.get('token') || '').trim();
  if (!token || !env.CHAT_MEMORY) {
    return new Response(renderAuthError('Неверная или пустая ссылка для входа.'), {
      status: 400,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }

  const raw = await env.CHAT_MEMORY.get(`ml:${token}`);
  if (!raw) {
    return new Response(
      renderAuthError('Ссылка уже использована или истекла (она действует 5 минут). Запросите новую командой /web в Telegram-боте.'),
      { status: 400, headers: { 'content-type': 'text/html; charset=utf-8' } }
    );
  }

  // Одноразовая ссылка: удаляем сразу
  await env.CHAT_MEMORY.delete(`ml:${token}`);

  const payload = JSON.parse(raw);
  const role = getUserRole(payload.userId, env);
  if (!role) {
    return new Response(renderAuthError('Доступ для этого аккаунта был отозван администратором.'), {
      status: 403,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }

  const sessionId = randomToken(28);
  await env.CHAT_MEMORY.put(
    `sess:${sessionId}`,
    JSON.stringify({ userId: String(payload.userId), name: payload.name || 'Участник' }),
    { expirationTtl: SESSION_TTL_SEC }
  );

  return new Response(null, {
    status: 302,
    headers: {
      Location: '/app',
      'Set-Cookie': `${SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}`,
    },
  });
}

async function handleLogout(request, env) {
  const sessId = getCookie(request, SESSION_COOKIE);
  if (sessId && env.CHAT_MEMORY) {
    await env.CHAT_MEMORY.delete(`sess:${sessId}`);
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
    },
  });
}

async function verifyAnyAuth(request, env) {
  const initData = request.headers.get('X-Telegram-Init-Data') || '';
  if (initData) {
    return verifyTelegramAuth(initData, env);
  }

  const sessId = getCookie(request, SESSION_COOKIE);
  if (!sessId || !env.CHAT_MEMORY) {
    return { ok: false, status: 401, needLogin: true, error: 'Требуется вход через команду /web в Telegram-боте' };
  }

  const raw = await env.CHAT_MEMORY.get(`sess:${sessId}`);
  if (!raw) {
    return { ok: false, status: 401, needLogin: true, error: 'Сессия истекла — получите новую ссылку командой /web в боте' };
  }

  const sess = JSON.parse(raw);
  const role = getUserRole(sess.userId, env);
  if (!role) {
    return { ok: false, status: 403, needLogin: false, error: 'Доступ отозван администратором' };
  }

  return { ok: true, userId: String(sess.userId), name: sess.name || 'Участник', role };
}

async function verifyTelegramAuth(initData, env) {
  if (!env.BOT_TOKEN) return { ok: false, status: 500, error: 'Не задан секрет BOT_TOKEN' };

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return { ok: false, status: 403, error: 'Нет подписи Telegram' };
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const enc = new TextEncoder();
  const webAppKey = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const secretKeyBytes = await crypto.subtle.sign('HMAC', webAppKey, enc.encode(env.BOT_TOKEN));
  const secretKey = await crypto.subtle.importKey('raw', secretKeyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBytes = await crypto.subtle.sign('HMAC', secretKey, enc.encode(dataCheckString));
  const computedHash = [...new Uint8Array(sigBytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

  if (computedHash !== hash) return { ok: false, status: 403, error: 'Неверная подпись Telegram' };

  let user;
  try {
    user = JSON.parse(params.get('user') || '{}');
  } catch {
    return { ok: false, status: 403, error: 'Некорректные данные пользователя' };
  }

  const role = getUserRole(user.id, env);
  if (!role) return { ok: false, status: 403, error: `Нет доступа (ваш ID: ${user.id})` };
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || 'Участник';
  return { ok: true, userId: String(user.id), name, role };
}

function renderAuthError(msg) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Вход — Клубника</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#15080a;color:#fff6e7;font-family:system-ui,-apple-system,sans-serif}.card{max-width:420px;background:#291013;border:1px solid #70432b;border-radius:18px;padding:26px;text-align:center}h1{margin:0 0 10px;font-size:22px;color:#ffdb89}p{margin:0 0 18px;color:#e0bcae;line-height:1.5}a{display:inline-block;padding:11px 18px;border-radius:10px;background:#f6c86b;color:#351006;font-weight:700;text-decoration:none}</style></head><body><div class="card"><h1>🍓 Вход не выполнен</h1><p>${msg}</p><a href="/app">На страницу входа</a></div></body></html>`;
}

/* ==================== TELEGRAM API И WEBHOOK ==================== */

async function tgCall(env, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => ({}));
}

async function sendText(env, chatId, text, extra = {}) {
  const safeText = String(text || 'Готово.').slice(0, 3950);
  return tgCall(env, 'sendMessage', { chat_id: chatId, text: safeText, ...extra });
}

async function handleTelegramUpdate(update, env, origin) {
  try {
    if (update.callback_query) {
      await handleCallbackQuery(update.callback_query, env, origin);
      return;
    }

    const msg = update.message;
    if (!msg || !msg.chat || !msg.from) return;

    const chatId = msg.chat.id;
    const userId = String(msg.from.id);
    const userName = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ') || msg.from.username || 'Участник';
    const role = getUserRole(userId, env);

    if (!role) {
      await sendText(
        env,
        chatId,
        `⛔ У вас пока нет доступа к админке.\n\nВаш числовой Telegram ID: ${userId}\n\nПерешлите это число администратору, чтобы он добавил вас в ALLOWED_USER_IDS или MODERATOR_USER_IDS.`
      );
      return;
    }

    const canPublish = canUserPublish(role, env);
    const rawText = String(msg.text || msg.caption || '').trim();

    if (rawText === '/start') {
      const roleBadge =
        role === 'admin'
          ? 'Роль: Администратор (полный доступ)'
          : canPublish
            ? 'Роль: Модератор (с правом публикации)'
            : 'Роль: Модератор (режим черновиков на проверку)';

      await sendText(
        env,
        chatId,
        `🍓 Привет! Я помощник по управлению сайтом «Клубника».\n${roleBadge}\n\n` +
          '• «Открыть Mini App» — быстрый пульт внутри Telegram.\n' +
          '• «🌐 Войти в Веб-приложение» (или команда /web) — одноразовая ссылка для браузера на ПК и телефоне (сессия на 30 дней).\n' +
          '• Пишите задачи прямо сюда — я подготовлю черновик в Sanity.',
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🍓 Открыть Mini App', web_app: { url: `${origin}/admin` } }],
              [{ text: '🌐 Войти в Веб-приложение', callback_data: 'web:link' }],
              [
                { text: '📚 Помощь и инструкции', callback_data: 'help:menu' },
                { text: '📋 Навык ChatGPT', callback_data: 'help:skill' },
              ],
            ],
          },
        }
      );
      return;
    }

    if (rawText === '/web') {
      await sendMagicLinkMessage(env, chatId, userId, userName, origin);
      return;
    }

    if (rawText === '/help') {
      await sendText(env, chatId, '📚 Выберите раздел справки (ответы мгновенные и не тратят токены):', {
        reply_markup: buildHelpKeyboard(),
      });
      return;
    }

    if (rawText === '/skill') {
      await sendText(env, chatId, '📋 Скопируйте сообщение ниже целиком и вставьте в ChatGPT → Проект → Instructions:');
      await sendText(env, chatId, CHATGPT_SKILL_TEXT);
      return;
    }

    if (rawText === '/reset') {
      if (env.CHAT_MEMORY) await env.CHAT_MEMORY.delete(`hist:${userId}`);
      await sendText(env, chatId, '🧹 Память диалога очищена (в Telegram и веб-кабинете).');
      return;
    }

    if (rawText === '/status') {
      const d = await getDeployStatus();
      if (d.status === 'none') {
        await sendText(env, chatId, 'Запусков сборки пока нет.');
      } else {
        const icon = d.status !== 'completed' ? '🟡' : d.conclusion === 'success' ? '🟢' : '🔴';
        const time = new Date(d.updatedAt).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
        await sendText(
          env,
          chatId,
          `${icon} ${d.name}\nСтатус: ${d.status}${d.conclusion ? ` (${d.conclusion})` : ''}\nОбновлено (МСК): ${time}\n${d.url}`
        );
      }
      return;
    }

    let uploadedAssetId = null;
    if (Array.isArray(msg.photo) && msg.photo.length > 0) {
      await tgCall(env, 'sendChatAction', { chat_id: chatId, action: 'upload_photo' });
      const best = msg.photo[msg.photo.length - 1];
      uploadedAssetId = await transferTelegramPhotoToSanity(best.file_id, env);
    }

    if (!rawText && !uploadedAssetId) {
      await sendText(env, chatId, 'Пришлите текстовую задачу, вопрос по админке или фото с подписью.');
      return;
    }

    if (!env.OPENROUTER_API_KEY) {
      await sendText(env, chatId, '⚠️ Не задан секрет OPENROUTER_API_KEY в Cloudflare Worker.');
      return;
    }

    await tgCall(env, 'sendChatAction', { chat_id: chatId, action: 'typing' });

    let userPrompt = rawText || 'Пользователь прислал фото без подписи — уточни, что с ним сделать.';
    if (uploadedAssetId) {
      userPrompt += `\n[Система: прикреплённое фото уже загружено в Sanity Assets, assetId="${uploadedAssetId}"]`;
    }

    const { reply, touchedDrafts } = await runAgentTurn(userId, userPrompt, env, role, canPublish);

    const replyExtra = {};
    if (touchedDrafts.length > 0) {
      const keyboard = [];
      for (const item of touchedDrafts) {
        const discKey = await saveButtonAction(env, { op: 'discard', draftId: item.draftId, label: item.label });
        if (canPublish) {
          const pubKey = await saveButtonAction(env, { op: 'publish', draftId: item.draftId, label: item.label });
          keyboard.push([
            { text: `✅ Опубликовать: ${item.label.slice(0, 20)}`, callback_data: `act:${pubKey}` },
            { text: '🗑 Отменить', callback_data: `act:${discKey}` },
          ]);
        } else {
          keyboard.push([
            { text: `📝 Черновик сохранён (${item.label.slice(0, 18)})`, callback_data: 'noop' },
            { text: '🗑 Удалить черновик', callback_data: `act:${discKey}` },
          ]);
        }
      }
      replyExtra.reply_markup = { inline_keyboard: keyboard };
    }

    await sendText(env, chatId, reply, replyExtra);
  } catch (err) {
    const chatId = update?.message?.chat?.id || update?.callback_query?.message?.chat?.id;
    if (chatId) await sendText(env, chatId, `❌ Ошибка: ${err.message || 'сбой обработки'}`);
  }
}

async function sendMagicLinkMessage(env, chatId, userId, userName, origin) {
  const link = await createMagicLink(userId, userName, env, origin);
  await sendText(
    env,
    chatId,
    '🔐 Одноразовая ссылка для входа в веб-приложение готова!\n\n' +
      '• Действует 5 минут и срабатывает 1 раз.\n' +
      '• После перехода браузер запомнит вас на 30 дней.\n' +
      '• Не пересылайте эту ссылку посторонним.\n\n' +
      `Ссылка (если нужно открыть на компьютере):\n${link}`,
    {
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [[{ text: '🌐 Открыть веб-приложение', url: link }]],
      },
    }
  );
}

async function handleCallbackQuery(cq, env, origin) {
  const userId = String(cq.from?.id || '');
  const userName = [cq.from?.first_name, cq.from?.last_name].filter(Boolean).join(' ') || cq.from?.username || 'Участник';
  const chatId = cq.message?.chat?.id;
  const msgId = cq.message?.message_id;
  const role = getUserRole(userId, env);

  if (!role) {
    await tgCall(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Нет доступа', show_alert: true });
    return;
  }

  const data = String(cq.data || '');

  if (data === 'web:link') {
    await tgCall(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Создаю ссылку...' });
    await sendMagicLinkMessage(env, chatId, userId, userName, origin);
    return;
  }

  if (data.startsWith('help:')) {
    const topic = data.slice(5);
    await tgCall(env, 'answerCallbackQuery', { callback_query_id: cq.id });

    if (topic === 'menu') {
      await sendText(env, chatId, '📚 Выберите раздел справки:', { reply_markup: buildHelpKeyboard() });
      return;
    }
    if (topic === 'skill') {
      await sendText(env, chatId, '📋 Скопируйте сообщение ниже целиком и вставьте в ChatGPT → Проект → Instructions:');
      await sendText(env, chatId, CHATGPT_SKILL_TEXT);
      return;
    }
    if (HELP_GUIDES[topic]) {
      const extraButtons =
        topic === 'mcp'
          ? [
              [{ text: '📋 Прислать навык для ChatGPT', callback_data: 'help:skill' }],
              [{ text: '⬅️ Все разделы помощи', callback_data: 'help:menu' }],
            ]
          : [[{ text: '⬅️ Все разделы помощи', callback_data: 'help:menu' }]];

      await sendText(env, chatId, HELP_GUIDES[topic], {
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: extraButtons },
      });
      return;
    }
    return;
  }

  if (!data.startsWith('act:')) {
    await tgCall(env, 'answerCallbackQuery', { callback_query_id: cq.id });
    return;
  }

  const key = data.slice(4);
  const raw = env.CHAT_MEMORY ? await env.CHAT_MEMORY.get(`btn:${key}`) : null;
  if (!raw) {
    await tgCall(env, 'answerCallbackQuery', {
      callback_query_id: cq.id,
      text: 'Кнопка устарела (прошло больше 24 часов).',
      show_alert: true,
    });
    return;
  }

  const action = JSON.parse(raw);
  try {
    if (action.op === 'publish') {
      if (!canUserPublish(role, env)) {
        await tgCall(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Публиковать могут только администраторы. Черновик уже ждёт проверки в Studio!',
          show_alert: true,
        });
        return;
      }
      await publishDraftDocument(env, action.draftId);
      await tgCall(env, 'answerCallbackQuery', {
        callback_query_id: cq.id,
        text: 'Опубликовано! Запущена сборка сайта (~1 мин).',
      });
      await tgCall(env, 'editMessageReplyMarkup', {
        chat_id: chatId,
        message_id: msgId,
        reply_markup: { inline_keyboard: [[{ text: `✅ Опубликовано (${action.label})`, callback_data: 'noop' }]] },
      });
    } else if (action.op === 'discard') {
      await discardDraftDocument(env, action.draftId);
      await tgCall(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Черновик удалён.' });
      await tgCall(env, 'editMessageReplyMarkup', {
        chat_id: chatId,
        message_id: msgId,
        reply_markup: { inline_keyboard: [[{ text: `🗑 Отменено (${action.label})`, callback_data: 'noop' }]] },
      });
    }
  } catch (err) {
    await tgCall(env, 'answerCallbackQuery', {
      callback_query_id: cq.id,
      text: `Ошибка: ${String(err.message).slice(0, 160)}`,
      show_alert: true,
    });
  }
}

async function saveButtonAction(env, payload) {
  const key = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  if (env.CHAT_MEMORY) {
    await env.CHAT_MEMORY.put(`btn:${key}`, JSON.stringify(payload), { expirationTtl: BUTTON_TTL_SEC });
  }
  return key;
}

async function transferTelegramPhotoToSanity(fileId, env) {
  const info = await tgCall(env, 'getFile', { file_id: fileId });
  const filePath = info?.result?.file_path;
  if (!filePath) throw new Error('Не удалось получить файл от Telegram');

  const tgRes = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${filePath}`);
  if (!tgRes.ok) throw new Error('Не удалось скачать фото из Telegram');
  const bytes = await tgRes.arrayBuffer();

  const ext = filePath.split('.').pop()?.toLowerCase();
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const sanityUrl = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VER}/assets/images/${SANITY_DATASET}`;
  const upRes = await fetch(sanityUrl, {
    method: 'POST',
    headers: { 'content-type': mime, Authorization: `Bearer ${env.SANITY_TOKEN}` },
    body: bytes,
  });
  if (!upRes.ok) throw new Error(`Ошибка загрузки фото в Sanity (${upRes.status})`);
  const data = await upRes.json();
  return data.document?._id;
}

/* ==================== ИИ-АГЕНТ (OPENROUTER + KV ПАМЯТЬ) ==================== */

const SYSTEM_PROMPT = `Ты — админ-помощник и наставник по сайту певицы Ники Моисеевой («Клубника»).
Работаешь с Sanity CMS (проект xee3vn34, датасет production) и помогаешь команде из 3 человек (главный админ, Ника, модератор).
Отвечай на русском, коротко, понятно и дружелюбно.

ЧТО ТЫ УМЕЕШЬ ОБЪЯСНЯТЬ (без вызова инструментов, если пользователь просто спрашивает):
1. Mini App и Веб-кабинет: в Telegram кнопка «Админка» открывает Mini App, команда /web даёт одноразовую ссылку в веб-приложение (/app) с сессией на 30 дней и установкой как PWA.
2. Sanity Studio (${STUDIO_URL}): Structure — рабочее меню; правки сначала сохраняются в черновик и попадают на сайт после Publish (~1 мин сборки GitHub Actions, статус виден в шапке); у страниц есть живой «Предпросмотр» и «... → Split pane»; вкладка Vision только на чтение и редакторам не нужна.
3. Доступ: в Sanity приглашают через sanity.io/manage → Members → Invite (роль Editor); в бота/веб добавляют Telegram ID через ALLOWED_USER_IDS (админы) и MODERATOR_USER_IDS (модератор).
4. ChatGPT + Sanity MCP: настраивается 1 раз в браузере (Settings → Apps/Connectors → URL https://mcp.sanity.io → вход под Editor), затем синхронизируется с телефоном; текст навыка можно взять командой /skill или кнопкой в разделе «Инструкции» веб-кабинета.

СХЕМА ДОКУМЕНТОВ SANITY:
- Синглтоны (get_document): siteSettings, homePage, aboutPage, originalsPage, songsPage, newsPage, videosPage.
- Коллекции (search_documents): news (source, date, title, text, image, url, actionLabel, vkEmbed), repertoireArtist (artist, category, songs), release (title, isFeatured, date, ссылки и т.д.).

ПРАВИЛА БЕЗОПАСНОСТИ:
1. Все правки сохраняются ТОЛЬКО в черновики (drafts.*). Никогда не говори, что правка уже на сайте — сообщай, что черновик готов (для админа — нужно нажать «Опубликовать» ниже; для модератора без права публикации — черновик сохранён на проверку).
2. Перед правкой сначала прочитай документ и покажи краткую сводку «Было → Стало».
3. Не выдумывай ссылки, даты или цены — коротко уточни, если данных не хватает.
4. Для новостей пиши тепло и живо, в духе сообщества «Клубничная семья», без канцелярита.`;

const AGENT_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_document',
      description: 'Прочитать документ Sanity по ID (siteSettings, songsPage, homePage, aboutPage, newsPage, originalsPage, videosPage или _id релиза/новости/артиста).',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Базовый ID без drafts.' } },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_documents',
      description: 'Точечный поиск в repertoireArtist, release или news (до 10 результатов).',
      parameters: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['repertoireArtist', 'release', 'news'] },
          query: { type: 'string' },
          limit: { type: 'number' },
        },
        required: ['type'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_news_draft',
      description: 'Создать черновик новости в Sanity (drafts.news-*).',
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', enum: ['vk', 'site', 'youtube', 'telegram'] },
          date: { type: 'string', description: 'YYYY-MM-DD' },
          title: { type: 'string' },
          text: { type: 'string' },
          url: { type: 'string' },
          actionLabel: { type: 'string' },
          assetId: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_song_to_repertoire_draft',
      description: 'Добавить песню существующему исполнителю (artistId) или создать нового в черновике repertoireArtist.',
      parameters: {
        type: 'object',
        properties: {
          artistId: { type: 'string' },
          artistName: { type: 'string' },
          category: { type: 'string', enum: ['general', 'original', 'folk', 'film'] },
          song: { type: 'string' },
        },
        required: ['song'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'patch_draft',
      description: 'Точечно обновить поля документа в черновике.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Базовый ID без drafts.' },
          set: { type: 'object' },
          unset: { type: 'array', items: { type: 'string' } },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_deploy_status',
      description: 'Узнать статус последней сборки сайта в GitHub Actions.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_live_state',
      description: 'Узнать текущий живой статус эфира на сайте (scheduled, announced, live, after_stream, cancelled), тему, ссылки и число открытых вкладок.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_live_state',
      description: 'Мгновенно обновить живой статус эфира на сайте через Cloudflare Durable Object (без пересборки сайта).',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['scheduled', 'announced', 'live', 'after_stream', 'cancelled'] },
          title: { type: 'string', description: 'Тема или название эфира' },
          nextStart: { type: 'string', description: 'Дата и время старта ISO с +03:00, если не по расписанию' },
          cover: { type: 'string', description: 'HTTPS URL обложки' },
          telegramReminder: { type: 'string', description: 'Текст причины отмены (для cancelled)' },
          question: { type: 'string', description: 'Вопрос вечера для карусели отзывов' },
          youtube: { type: 'string', description: 'Ссылка на эфир или запись YouTube' },
          vkVideo: { type: 'string', description: 'Ссылка на запись в VK Видео (vkvideo.ru)' },
          vk: { type: 'string', description: 'Ссылка на пост/запись ВКонтакте (vk.ru)' },
        },
        required: ['status'],
      },
    },
  },
];

async function loadHistory(userId, env) {
  if (!env.CHAT_MEMORY) return [];
  try {
    const raw = await env.CHAT_MEMORY.get(`hist:${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(-HISTORY_MAX_MSGS) : [];
  } catch {
    return [];
  }
}

async function saveHistory(userId, history, env) {
  if (!env.CHAT_MEMORY) return;
  await env.CHAT_MEMORY.put(`hist:${userId}`, JSON.stringify(history.slice(-HISTORY_MAX_MSGS)), {
    expirationTtl: HISTORY_TTL_SEC,
  });
}

async function runAgentTurn(userId, userPrompt, env, role, canPublish) {
  const history = await loadHistory(userId, env);
  const todayMsk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
  const roleContext = `Текущий пользователь: ${role === 'admin' ? 'администратор' : 'модератор'}, право публикации: ${canPublish ? 'да' : 'нет (только черновики)'}.`;

  const messages = [
    { role: 'system', content: `${SYSTEM_PROMPT}\n\nСегодняшняя дата (МСК): ${todayMsk}.\n${roleContext}` },
    ...history,
    { role: 'user', content: userPrompt },
  ];

  const touchedMap = new Map();
  let finalReply = '';
  const model = env.OPENROUTER_MODEL || 'anthropic/claude-haiku-5.5';

  for (let step = 0; step < 6; step++) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://clubnika-admin.workers.dev',
        'X-Title': 'Clubnika Admin',
      },
      body: JSON.stringify({
        model,
        messages,
        tools: AGENT_TOOLS,
        tool_choice: 'auto',
        temperature: 0.3,
        max_tokens: 1200,
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`OpenRouter (${res.status}): ${txt.slice(0, 180)}`);
    }

    const data = await res.json();
    const choice = data.choices?.[0]?.message;
    if (!choice) throw new Error('Пустой ответ от OpenRouter');

    const toolCalls = choice.tool_calls;
    if (Array.isArray(toolCalls) && toolCalls.length > 0) {
      messages.push({ role: 'assistant', content: choice.content || '', tool_calls: toolCalls });

      for (const tc of toolCalls) {
        let args = {};
        try {
          args = JSON.parse(tc.function?.arguments || '{}');
        } catch {}

        let result;
        try {
          result = await executeAgentTool(tc.function?.name, args, env, touchedMap);
        } catch (err) {
          result = { error: err.message || 'Ошибка выполнения инструмента' };
        }

        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(result).slice(0, 12000),
        });
      }
      continue;
    }

    finalReply = String(choice.content || 'Готово.').trim();
    break;
  }

  if (!finalReply) {
    finalReply = 'Выполнил шаги, но модель не вернула текст. Проверьте черновики или уточните запрос.';
  }

  const touchedDrafts = [...touchedMap.values()];
  const draftNote = touchedDrafts.length > 0 ? `\n[Черновики: ${touchedDrafts.map((d) => d.draftId).join(', ')}]` : '';

  await saveHistory(
    userId,
    [
      ...history,
      { role: 'user', content: userPrompt.slice(0, 1500) },
      { role: 'assistant', content: (finalReply + draftNote).slice(0, 1800) },
    ],
    env
  );

  return { reply: finalReply, touchedDrafts };
}

async function executeAgentTool(name, args, env, touchedMap) {
  if (name === 'get_document') {
    const baseId = cleanBaseId(args.id);
    const docs = await sanityQuery(env, `*[_id in [$draftId, $baseId]]`, { draftId: `drafts.${baseId}`, baseId });
    const draft = docs.find((d) => d._id === `drafts.${baseId}`);
    const pub = docs.find((d) => d._id === baseId);
    const doc = draft || pub;
    if (!doc) return { found: false, id: baseId };
    return { found: true, isDraft: Boolean(draft), hasPublished: Boolean(pub), document: doc };
  }

  if (name === 'search_documents') {
    const type = args.type;
    const q = String(args.query || '').trim();
    const limit = Math.min(Math.max(Number(args.limit) || 8, 1), 10);

    if (type === 'repertoireArtist') {
      const groq = q
        ? `*[_type == "repertoireArtist" && (artist match $q || $raw in songs)] | order(artist asc)[0...${limit}]{ _id, artist, category, songs }`
        : `*[_type == "repertoireArtist"] | order(_updatedAt desc)[0...${limit}]{ _id, artist, category, "songsCount": count(songs) }`;
      return sanityQuery(env, groq, { q: `*${q}*`, raw: q });
    }
    if (type === 'release') {
      const groq = q
        ? `*[_type == "release" && title match $q] | order(date desc)[0...${limit}]{ _id, title, isFeatured, date, dateLabel, showInCatalog }`
        : `*[_type == "release"] | order(date desc)[0...${limit}]{ _id, title, isFeatured, date, dateLabel, showInCatalog }`;
      return sanityQuery(env, groq, { q: `*${q}*` });
    }
    if (type === 'news') {
      const groq = q
        ? `*[_type == "news" && (title match $q || text match $q)] | order(date desc)[0...${limit}]{ _id, source, date, title, text, url }`
        : `*[_type == "news"] | order(date desc)[0...${limit}]{ _id, source, date, title, text, url }`;
      return sanityQuery(env, groq, { q: `*${q}*` });
    }
    throw new Error('Неподдерживаемый тип поиска');
  }

  if (name === 'create_news_draft') {
    const todayMsk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
    const draftId = `drafts.news-${crypto.randomUUID().slice(0, 12)}`;
    const title = String(args.title || '').trim();
    const text = String(args.text || '').trim();
    const doc = { _id: draftId, _type: 'news', source: args.source || 'site', date: args.date || todayMsk };
    if (title) doc.title = title;
    if (text) doc.text = text;
    if (args.url) doc.url = String(args.url).trim();
    if (args.actionLabel) doc.actionLabel = String(args.actionLabel).trim();
    if (args.assetId) doc.image = { _type: 'image', asset: { _type: 'reference', _ref: args.assetId } };
    if (!doc.title && !doc.text && !doc.image) throw new Error('Нужен хотя бы заголовок, текст или фото');

    await sanityMutate(env, [{ create: doc }]);
    const label = title || text.slice(0, 22) || 'Новость';
    touchedMap.set(draftId, { draftId, label });
    return { ok: true, draftId, document: doc };
  }

  if (name === 'add_song_to_repertoire_draft') {
    const song = String(args.song || '').trim();
    if (!song) throw new Error('Не указано название песни');

    if (args.artistId) {
      const baseId = cleanBaseId(args.artistId);
      const { draftId, existingDoc } = await ensureDraftExists(env, baseId);
      const songs = Array.isArray(existingDoc.songs) ? existingDoc.songs : [];
      if (songs.some((s) => String(s).toLowerCase() === song.toLowerCase())) {
        return { ok: true, alreadyExists: true, artist: existingDoc.artist, draftId };
      }
      await sanityMutate(env, [
        { patch: { id: draftId, setIfMissing: { songs: [] }, insert: { after: 'songs[-1]', items: [song] } } },
      ]);
      touchedMap.set(draftId, { draftId, label: existingDoc.artist || 'Репертуар' });
      return { ok: true, mode: 'updated_draft', draftId, artist: existingDoc.artist, addedSong: song };
    }

    const artistName = String(args.artistName || '').trim();
    if (!artistName) throw new Error('Укажите artistId или artistName');
    const draftId = `drafts.repertoire-${crypto.randomUUID().slice(0, 12)}`;
    await sanityMutate(env, [
      { create: { _id: draftId, _type: 'repertoireArtist', artist: artistName, category: args.category || 'general', songs: [song] } },
    ]);
    touchedMap.set(draftId, { draftId, label: artistName });
    return { ok: true, mode: 'created_draft', draftId, artist: artistName, addedSong: song };
  }

  if (name === 'patch_draft') {
    const baseId = cleanBaseId(args.id);
    const { draftId, existingDoc } = await ensureDraftExists(env, baseId);
    if (!ALLOWED_PATCH_TYPES.has(existingDoc._type)) throw new Error(`Редактирование типа ${existingDoc._type} запрещено`);
    const patchObj = { id: draftId };
    if (args.set && typeof args.set === 'object' && Object.keys(args.set).length > 0) {
      const safeSet = { ...args.set };
      delete safeSet._id;
      delete safeSet._type;
      delete safeSet._rev;
      patchObj.set = safeSet;
    }
    if (Array.isArray(args.unset) && args.unset.length > 0) {
      patchObj.unset = args.unset.filter((k) => !String(k).startsWith('_'));
    }
    if (!patchObj.set && !patchObj.unset) throw new Error('Нужно передать set или unset');

    await sanityMutate(env, [{ patch: patchObj }]);
    const label = existingDoc.title || existingDoc.artist || baseId;
    touchedMap.set(draftId, { draftId, label });
    return { ok: true, draftId, patchedFields: Object.keys(patchObj.set || {}), unsetFields: patchObj.unset || [] };
  }

  if (name === 'get_deploy_status') return getDeployStatus();
  if (name === 'get_live_state') {
    if (!env.LIVE_HUB) throw new Error('Не подключён Durable Object LIVE_HUB');
    const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName('global'));
    const res = await stub.fetch(new Request('https://live.internal/admin-state', { method: 'GET' }));
    return res.json();
  }
  if (name === 'update_live_state') {
    if (!env.LIVE_HUB) throw new Error('Не подключён Durable Object LIVE_HUB');
    const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName('global'));
    const payload = {
      status: args.status,
      ...(typeof args.title === 'string' ? { title: args.title } : {}),
      ...(typeof args.nextStart === 'string' ? { nextStart: args.nextStart } : {}),
      ...(typeof args.cover === 'string' ? { cover: args.cover } : {}),
      ...(typeof args.telegramReminder === 'string' ? { telegramReminder: args.telegramReminder } : {}),
      ...(typeof args.question === 'string' ? { question: args.question } : {}),
      ...(typeof args.youtube === 'string' ? { links: { youtube: args.youtube } } : {}),
      streams: {
        ...(typeof args.title === 'string' ? { title: args.title } : {}),
        ...(typeof args.youtube === 'string' ? { youtube: args.youtube } : {}),
        ...(typeof args.vkVideo === 'string' ? { vkVideo: args.vkVideo } : {}),
        ...(typeof args.vk === 'string' ? { vk: args.vk } : {}),
        ...(typeof args.cover === 'string' ? { cover: args.cover } : {}),
      },
    };
    const res = await stub.fetch(new Request('https://live.internal/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }));
    return res.json();
  }
  throw new Error(`Неизвестный инструмент: ${name}`);
}

/* ==================== SANITY HELPERS ==================== */

function cleanBaseId(id) {
  return String(id || '').trim().replace(/^drafts\./, '');
}

async function sanityQuery(env, groq, params = {}) {
  const qs = new URLSearchParams({ query: groq, perspective: 'raw' });
  for (const [k, v] of Object.entries(params)) qs.set(`$${k}`, JSON.stringify(v));
  const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VER}/data/query/${SANITY_DATASET}?${qs.toString()}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${env.SANITY_TOKEN}` } });
  if (!res.ok) throw new Error(`Sanity query error: ${res.status}`);
  const data = await res.json();
  return data.result;
}

async function sanityMutate(env, mutations) {
  const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VER}/data/mutate/${SANITY_DATASET}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${env.SANITY_TOKEN}` },
    body: JSON.stringify({ mutations }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Sanity mutate (${res.status}): ${txt.slice(0, 180)}`);
  }
  return res.json();
}

async function ensureDraftExists(env, baseId) {
  const draftId = `drafts.${baseId}`;
  const docs = await sanityQuery(env, `*[_id in [$draftId, $baseId]]`, { draftId, baseId });
  const draft = docs.find((d) => d._id === draftId);
  if (draft) return { draftId, existingDoc: draft };

  const pub = docs.find((d) => d._id === baseId);
  if (!pub) throw new Error(`Документ "${baseId}" не найден в Sanity`);

  const copy = { ...pub, _id: draftId };
  delete copy._rev;
  delete copy._createdAt;
  delete copy._updatedAt;
  await sanityMutate(env, [{ createIfNotExists: copy }]);
  return { draftId, existingDoc: copy };
}

async function publishDraftDocument(env, draftId) {
  const fullDraftId = draftId.startsWith('drafts.') ? draftId : `drafts.${draftId}`;
  const baseId = cleanBaseId(fullDraftId);
  const draft = await sanityQuery(env, `*[_id == $id][0]`, { id: fullDraftId });
  if (!draft) throw new Error('Черновик уже опубликован или удалён');

  const pubDoc = { ...draft, _id: baseId };
  delete pubDoc._rev;
  delete pubDoc._createdAt;
  delete pubDoc._updatedAt;

  await sanityMutate(env, [{ createOrReplace: pubDoc }, { delete: { id: fullDraftId } }]);
  return { ok: true, id: baseId };
}

async function discardDraftDocument(env, draftId) {
  const fullDraftId = draftId.startsWith('drafts.') ? draftId : `drafts.${draftId}`;
  await sanityMutate(env, [{ delete: { id: fullDraftId } }]);
  return { ok: true };
}

async function getAdminState(env) {
  const groq = `{
    "settings": *[_id == "siteSettings"][0]{ showPremiereGlobally, scheduleLabel, scheduleTimeMsk },
    "artists": *[_type == "repertoireArtist" && !(_id in path("drafts.**"))] | order(artist asc){ _id, artist, category, "count": count(songs) }
  }`;
  return sanityQuery(env, groq);
}

async function togglePremiere(env, showPremiereGlobally, canPublish) {
  if (!canPublish) {
    const { draftId } = await ensureDraftExists(env, 'siteSettings');
    await sanityMutate(env, [{ patch: { id: draftId, set: { showPremiereGlobally } } }]);
    return { ok: true, showPremiereGlobally, isDraft: true };
  }
  await sanityMutate(env, [{ patch: { id: 'siteSettings', set: { showPremiereGlobally } } }]);
  return { ok: true, showPremiereGlobally, isDraft: false };
}

async function uploadImageToSanity(request, env) {
  const contentType = request.headers.get('content-type') || 'image/jpeg';
  const body = await request.arrayBuffer();
  const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VER}/assets/images/${SANITY_DATASET}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': contentType, Authorization: `Bearer ${env.SANITY_TOKEN}` },
    body,
  });
  if (!res.ok) throw new Error(`Ошибка загрузки фото: ${res.status}`);
  const data = await res.json();
  return { assetId: data.document?._id, url: data.document?.url || '' };
}

async function createNewsFromForm(env, body, canPublish) {
  const title = String(body.title || '').trim();
  const text = String(body.text || '').trim();
  const link = String(body.url || '').trim();
  const source = String(body.platform || 'vk').trim();
  const isDraft = !canPublish || Boolean(body.isDraft);
  const todayMsk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());

  if (!title && !text && !body.assetId) throw new Error('Введите заголовок, текст или фото');

  const id = (isDraft ? 'drafts.' : '') + 'news-' + crypto.randomUUID().slice(0, 12);
  const doc = { _id: id, _type: 'news', source, date: todayMsk };
  if (title) doc.title = title;
  if (text) doc.text = text;
  if (link) doc.url = link;
  if (body.assetId) doc.image = { _type: 'image', asset: { _type: 'reference', _ref: body.assetId } };

  await sanityMutate(env, [{ create: doc }]);
  return { ok: true, id, isDraft };
}

async function addSongFromForm(env, body, canPublish) {
  const artistName = String(body.artist || '').trim();
  const songTitle = String(body.song || '').trim();
  const category = String(body.category || 'general').trim();
  const existingId = String(body.artistId || '').trim();

  if (!songTitle) throw new Error('Введите название песни');

  if (existingId) {
    const targetId = canPublish ? existingId : (await ensureDraftExists(env, cleanBaseId(existingId))).draftId;
    await sanityMutate(env, [
      { patch: { id: targetId, setIfMissing: { songs: [] }, insert: { after: 'songs[-1]', items: [songTitle] } } },
    ]);
    return { ok: true, mode: 'updated', artistId: targetId, isDraft: !canPublish };
  }

  if (!artistName) throw new Error('Выберите или введите исполнителя');
  const newId = (canPublish ? '' : 'drafts.') + 'repertoire-' + crypto.randomUUID().slice(0, 12);
  await sanityMutate(env, [
    { create: { _id: newId, _type: 'repertoireArtist', artist: artistName, category, songs: [songTitle] } },
  ]);
  return { ok: true, mode: 'created', artistId: newId, isDraft: !canPublish };
}

async function getDeployStatus() {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/actions/runs?per_page=1`, {
    headers: { 'User-Agent': 'clubnika-tg-admin' },
  });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  const data = await res.json();
  const run = data.workflow_runs?.[0];
  if (!run) return { status: 'none' };
  return {
    name: run.name,
    status: run.status,
    conclusion: run.conclusion,
    updatedAt: run.updated_at,
    url: run.html_url,
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#1b090d"/><circle cx="64" cy="64" r="52" fill="#4f0d1b" stroke="#f6c86b" stroke-width="4"/><text x="64" y="84" text-anchor="middle" font-size="60">🍓</text></svg>`;

/* ==================== ВЕБ-ПРИЛОЖЕНИЕ / PWA (/app) ==================== */

const HTML_WEB_APP = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="theme-color" content="#15080a" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <title>Клубника — Веб-админка</title>
  <style>
    :root {
      --bg: #15080a;
      --panel: #271014;
      --panel-2: #1f0c10;
      --line: #663c2d;
      --text: #fff6e9;
      --muted: #d6b6a8;
      --gold: #f6c86b;
      --pink: #e11d48;
      --accent-ink: #351006;
      --radius: 16px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: radial-gradient(ellipse at 50% 0, #480c17 0%, var(--bg) 52%);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      min-height: 100vh;
    }
    a { color: var(--gold); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .hidden { display: none !important; }

    /* Экран входа */
    .login-wrap {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
    }
    .login-card {
      width: min(440px, 100%);
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 22px;
      padding: 28px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.45);
    }
    .login-card h1 { margin: 0 0 10px; font-size: 24px; color: var(--gold); }
    .login-card p { margin: 0 0 14px; color: var(--muted); line-height: 1.55; font-size: 15px; }
    .code-pill {
      display: inline-block; padding: 4px 10px; border-radius: 8px;
      background: var(--bg); border: 1px solid var(--line);
      color: var(--gold); font-family: ui-monospace, monospace; font-weight: 700;
    }

    /* Основной кабинет */
    .topbar {
      position: sticky; top: 0; z-index: 10;
      background: rgba(21, 8, 10, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .topbar-inner {
      max-width: 1120px; margin: 0 auto; padding: 12px 16px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 700; color: var(--gold); }
    .user-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; color: var(--muted); }
    .badge {
      padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700;
      border: 1px solid var(--line); background: var(--panel); color: var(--gold);
    }
    .badge.mod { color: #fbbf24; border-color: #92400e; }
    .ghost-btn {
      border: 1px solid var(--line); background: var(--panel); color: var(--text);
      border-radius: 10px; padding: 7px 12px; font-size: 13px; font-weight: 600; cursor: pointer;
    }
    .ghost-btn:hover { border-color: var(--gold); color: var(--gold); }

    .container { max-width: 1120px; margin: 0 auto; padding: 16px 16px 36px; }
    .nav-tabs {
      display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;
    }
    .nav-tab {
      border: 1px solid var(--line); background: var(--panel); color: var(--muted);
      border-radius: 12px; padding: 10px 16px; font-size: 14px; font-weight: 650; cursor: pointer;
    }
    .nav-tab.active {
      background: linear-gradient(135deg, #ffe7a8, #df9f3d);
      color: var(--accent-ink); border-color: var(--gold);
    }

    .section { display: none; }
    .section.active { display: block; }

    .card {
      background: var(--panel); border: 1px solid var(--line);
      border-radius: var(--radius); padding: 18px;
    }
    .card h2 { margin: 0 0 12px; font-size: 18px; color: var(--gold); }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }

    label { display: block; font-size: 13px; color: var(--muted); margin: 10px 0 4px; }
    input, textarea, select {
      width: 100%; padding: 11px 12px; border-radius: 10px;
      border: 1px solid var(--line); background: var(--bg); color: var(--text);
      font: inherit; font-size: 15px;
    }
    textarea { min-height: 86px; resize: vertical; }
    .btn {
      width: 100%; margin-top: 14px; padding: 12px 16px; border: 0; border-radius: 12px;
      background: linear-gradient(135deg, #ffe7a8, #df9f3d); color: var(--accent-ink);
      font-size: 15px; font-weight: 750; cursor: pointer;
    }
    .btn:disabled { opacity: 0.55; cursor: default; }
    .btn-sm { width: auto; margin-top: 0; padding: 9px 14px; font-size: 13px; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .checkbox-row { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 14px; color: var(--text); }
    .checkbox-row input { width: auto; }

    /* Чат ИИ-агента */
    .chat-box {
      display: flex; flex-direction: column; height: min(72vh, 660px);
      background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden;
    }
    .chat-head {
      padding: 12px 16px; border-bottom: 1px solid var(--line); background: var(--panel-2);
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .chat-messages {
      flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .msg {
      max-width: 85%; padding: 11px 14px; border-radius: 14px; font-size: 14.5px; line-height: 1.5;
      white-space: pre-wrap; word-break: break-word;
    }
    .msg.user { align-self: flex-end; background: #5a1223; border: 1px solid #9e3148; }
    .msg.bot { align-self: flex-start; background: var(--bg); border: 1px solid var(--line); }
    .msg-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .act-btn {
      border: 1px solid var(--gold); background: rgba(246, 200, 107, 0.14); color: var(--gold);
      border-radius: 9px; padding: 7px 12px; font-size: 13px; font-weight: 700; cursor: pointer;
    }
    .act-btn.pub { background: #166534; border-color: #22c55e; color: #fff; }
    .act-btn.disc { background: #451a1a; border-color: #ef4444; color: #fecaca; }
    .act-btn:disabled { opacity: 0.5; cursor: default; }
    .chat-composer {
      padding: 12px; border-top: 1px solid var(--line); background: var(--panel-2);
      display: flex; flex-direction: column; gap: 8px;
    }
    .chat-row { display: flex; gap: 8px; align-items: flex-end; }
    .chat-row textarea { min-height: 46px; max-height: 130px; flex: 1; }
    .chat-tools { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 12.5px; color: var(--muted); }
    .file-label {
      display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 9px;
      border: 1px solid var(--line); background: var(--bg); color: var(--text); cursor: pointer; margin: 0;
    }
    .file-label input { display: none; }

    /* Инструкции */
    .guide-text {
      white-space: pre-wrap; font-size: 14px; line-height: 1.55; color: var(--text);
      background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 14px;
    }
    .guide-pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .toast {
      position: fixed; bottom: 18px; right: 18px; z-index: 30; max-width: 360px;
      padding: 12px 16px; border-radius: 12px; background: #2d1218; border: 1px solid var(--gold);
      color: var(--text); font-size: 14px; box-shadow: 0 10px 30px rgba(0,0,0,0.45);
    }

    @media (max-width: 820px) {
      .grid-2 { grid-template-columns: 1fr; }
      .msg { max-width: 94%; }
    }
  </style>
</head>
<body>

  <!-- Экран входа -->
  <div id="loginView" class="login-wrap hidden">
    <div class="login-card">
      <h1>🍓 Админка «Клубники»</h1>
      <p id="loginMsg">Чтобы войти в веб-приложение, откройте вашего Telegram-бота и отправьте команду <span class="code-pill">/web</span></p>
      <p style="font-size:13px">Бот пришлёт одноразовую ссылку (действует 5 минут). После перехода этот браузер запомнит вас на 30 дней.</p>
    </div>
  </div>

  <!-- Рабочий кабинет -->
  <div id="appView" class="hidden">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">🍓 Админка «Клубники»</div>
        <div class="user-meta">
          <span id="userName"></span>
          <span id="roleBadge" class="badge"></span>
          <a class="ghost-btn" id="studioLink" href="https://clubnika.sanity.studio/" target="_blank" rel="noopener">Sanity Studio ↗</a>
          <button class="ghost-btn" id="logoutBtn" type="button">Выйти</button>
        </div>
      </div>
    </header>

    <main class="container">
      <div class="nav-tabs">
        <button class="nav-tab active" data-sec="chat">🤖 ИИ-агент</button>
        <button class="nav-tab" data-sec="quick">⚡ Быстрый пульт</button>
        <button class="nav-tab" data-sec="guides">📚 Инструкции и ChatGPT</button>
      </div>

      <!-- 1. ИИ-АГЕНТ -->
      <section id="sec-chat" class="section active">
        <div class="chat-box">
          <div class="chat-head">
            <div>
              <strong style="color:var(--gold)">ИИ-помощник Sanity CMS</strong>
              <div style="font-size:12px;color:var(--muted)">Все правки сохраняются в черновик — публикация по кнопке</div>
            </div>
            <button class="ghost-btn" id="resetChatBtn" type="button">🧹 Очистить память</button>
          </div>
          <div id="chatMessages" class="chat-messages"></div>
          <div class="chat-composer">
            <div class="chat-tools">
              <label class="file-label">
                📎 Прикрепить фото
                <input id="chatPhoto" type="file" accept="image/*" />
              </label>
              <span id="chatPhotoName"></span>
            </div>
            <div class="chat-row">
              <textarea id="chatInput" placeholder="Например: Какое сейчас расписание эфиров? Или прикрепите фото и напишите текст новости..."></textarea>
              <button class="btn btn-sm" id="sendChatBtn" type="button">Отправить</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. БЫСТРЫЙ ПУЛЬТ -->
      <section id="sec-quick" class="section">
        <div class="card" style="margin-bottom:16px">
          <h2>📡 Пульт статуса эфира (мгновенно на сайте)</h2>
          <div class="grid-2">
            <div>
              <label>Статус эфира</label>
              <select id="liveStatusSel">
                <option value="scheduled">📅 По расписанию (обычный счётчик)</option>
                <option value="announced">📣 Анонс эфира (обложка + тема)</option>
                <option value="live">🔴 Сейчас в эфире (ручной запуск)</option>
                <option value="after_stream">💬 После эфира (ссылки на записи и отзывы)</option>
                <option value="cancelled">⛔ Эфир отменён / перенесён</option>
              </select>
              <label>Тема / название эфира</label>
              <input id="liveTitleInput" placeholder="Например: Поём любимые песни весны" />
              <label>Своя дата и время старта (если не по расписанию, МСК)</label>
              <input id="liveNextStartInput" type="datetime-local" />
              <label>Обложка анонса или записи (загрузится в Sanity CDN)</label>
              <input id="liveCoverFile" type="file" accept="image/*" />
              <input id="liveCoverUrlInput" type="url" placeholder="или прямая https:// ссылка на обложку" style="margin-top:6px" />
              <label>Текст при отмене (только для статуса «Отменён»)</label>
              <input id="liveCancelMsgInput" placeholder="Например: Сегодня отдыхаем, увидимся в субботу!" />
            </div>
            <div>
              <label>Ссылка YouTube (прямой эфир или запись)</label>
              <input id="liveYtInput" type="url" placeholder="https://www.youtube.com/watch?v=..." />
              <label>Ссылка на запись в VK Видео (vkvideo.ru)</label>
              <input id="liveVkVideoInput" type="url" placeholder="https://vkvideo.ru/video-..." />
              <label>Ссылка на пост/запись ВКонтакте (vk.ru)</label>
              <input id="liveVkPostInput" type="url" placeholder="https://vk.ru/wall-..." />
              <label>Вопрос вечера для карусели отзывов (необязательно)</label>
              <input id="liveQuestionInput" placeholder="Какая песня сегодня попала прямо в настроение?" />
              <div id="liveHubMeta" style="font-size:12.5px;color:var(--muted);margin-top:10px"></div>
              <button class="btn" id="saveLiveHubBtn" type="button">Применить статус на сайте</button>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <h2>📺 Эфир и премьера</h2>
            <div class="row" style="margin:12px 0">
              <div>
                <strong>Баннер премьеры на сайте</strong>
                <div style="font-size:12px;color:var(--muted)">siteSettings.showPremiereGlobally</div>
              </div>
              <input type="checkbox" id="premiereToggle" style="width:22px;height:22px" />
            </div>
            <div id="scheduleHint" style="font-size:13px;color:var(--muted);margin-bottom:8px"></div>
            <button class="btn" id="savePremiereBtn" type="button">Сохранить настройку</button>

            <hr style="border:0;border-top:1px solid var(--line);margin:20px 0" />
            <h2>🚀 Статус сборки сайта</h2>
            <div id="deployInfo" style="font-size:14px;line-height:1.5;color:var(--muted)">Нажмите «Обновить статус»...</div>
            <button class="btn" id="refreshDeployBtn" type="button">Обновить статус</button>
          </div>

          <div class="card">
            <h2>📰 Быстрая новость</h2>
            <label>Площадка</label>
            <select id="newsPlatform">
              <option value="vk">ВКонтакте</option>
              <option value="telegram">Telegram</option>
              <option value="youtube">YouTube</option>
              <option value="site">Сайт</option>
            </select>
            <label>Заголовок (необязательно)</label>
            <input id="newsTitle" placeholder="Например: Сегодня поём в 20:00" />
            <label>Текст новости</label>
            <textarea id="newsText" placeholder="Текст поста..."></textarea>
            <label>Ссылка на пост (необязательно)</label>
            <input id="newsUrl" type="url" placeholder="https://vk.com/..." />
            <label>Фото (необязательно)</label>
            <input id="newsPhoto" type="file" accept="image/*" />
            <label class="checkbox-row">
              <input type="checkbox" id="newsDraft" />
              Сохранить как черновик (без публикации)
            </label>
            <button class="btn" id="saveNewsBtn" type="button">Опубликовать новость</button>
          </div>

          <div class="card" style="grid-column:1/-1">
            <h2>🎵 Добавить песню в репертуар</h2>
            <div class="grid-2">
              <div>
                <label>Поиск существующего исполнителя</label>
                <input id="artistSearch" placeholder="Начните вводить имя..." />
                <label>Исполнитель из базы</label>
                <select id="artistSelect"><option value="">— Новый исполнитель —</option></select>
              </div>
              <div>
                <div id="newArtistFields">
                  <label>Имя нового исполнителя</label>
                  <input id="newArtistName" placeholder="Например: Кино" />
                  <label>Категория</label>
                  <select id="newArtistCategory">
                    <option value="general">Обычная</option>
                    <option value="original">Авторские</option>
                    <option value="folk">Народные и казачьи</option>
                    <option value="film">Из кино и мультфильмов</option>
                  </select>
                </div>
                <label>Название песни</label>
                <input id="songTitle" placeholder="Название песни" />
                <button class="btn" id="saveSongBtn" type="button">Добавить в репертуар</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. ИНСТРУКЦИИ И CHATGPT -->
      <section id="sec-guides" class="section">
        <div class="card">
          <h2>📚 Инструкции для команды</h2>
          <div class="guide-pills">
            <button class="ghost-btn" data-guide="miniapp" type="button">📱 Mini App и Веб</button>
            <button class="ghost-btn" data-guide="sanity" type="button">🗂 Sanity Studio</button>
            <button class="ghost-btn" data-guide="access" type="button">🔑 Доступ на троих</button>
            <button class="ghost-btn" data-guide="mcp" type="button">🤖 ChatGPT + MCP</button>
            <button class="ghost-btn" data-guide="examples" type="button">💬 Примеры команд</button>
          </div>
          <div id="guideContent" class="guide-text"></div>

          <div style="margin-top:18px">
            <div class="row" style="margin-bottom:8px">
              <strong style="color:var(--gold)">📋 Навык (инструкции) для Проекта ChatGPT</strong>
              <button class="btn btn-sm" id="copySkillBtn" type="button">Скопировать навык</button>
            </div>
            <div id="skillPreview" class="guide-text" style="max-height:260px;overflow:auto;font-size:13px"></div>
          </div>
        </div>
      </section>
    </main>
  </div>

  <div id="toast" class="toast hidden"></div>

  <script>
    var stateData = null;
    var artistsCache = [];
    var canPublish = true;
    var toastTimer = null;

    function showToast(msg) {
      var el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 4500);
    }

    async function api(path, opts) {
      opts = opts || {};
      var res = await fetch(path, opts);
      var data = await res.json().catch(function () { return {}; });
      if (res.status === 401 || data.needLogin) {
        document.getElementById('appView').classList.add('hidden');
        document.getElementById('loginView').classList.remove('hidden');
        if (data.error) document.getElementById('loginMsg').textContent = data.error;
        throw new Error(data.error || 'Требуется вход');
      }
      if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
      return data;
    }

    // Вкладки
    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.nav-tab, .section').forEach(function (el) { el.classList.remove('active'); });
        btn.classList.add('active');
        document.getElementById('sec-' + btn.dataset.sec).classList.add('active');
        if (btn.dataset.sec === 'quick') { loadDeploy(); loadLiveHub(); }
      });
    });

    // Чат
    function appendMessage(role, text, actions) {
      var box = document.getElementById('chatMessages');
      var div = document.createElement('div');
      div.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
      div.textContent = text;

      if (actions && actions.length) {
        var actWrap = document.createElement('div');
        actWrap.className = 'msg-actions';
        actions.forEach(function (a) {
          if (a.pubKey) {
            var pb = document.createElement('button');
            pb.className = 'act-btn pub';
            pb.textContent = '✅ Опубликовать: ' + a.label;
            pb.onclick = function () { runDraftAction(a.pubKey, actWrap); };
            actWrap.appendChild(pb);
          } else {
            var note = document.createElement('span');
            note.className = 'badge mod';
            note.textContent = '📝 Черновик сохранён на проверку (' + a.label + ')';
            actWrap.appendChild(note);
          }
          if (a.discKey) {
            var db = document.createElement('button');
            db.className = 'act-btn disc';
            db.textContent = '🗑 Отменить';
            db.onclick = function () { runDraftAction(a.discKey, actWrap); };
            actWrap.appendChild(db);
          }
        });
        div.appendChild(actWrap);
      }

      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    }

    async function runDraftAction(key, wrap) {
      wrap.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      try {
        var res = await api('/api/admin/action', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ key: key }),
        });
        wrap.innerHTML = '';
        var done = document.createElement('span');
        done.className = 'badge';
        done.textContent = res.message;
        wrap.appendChild(done);
        showToast(res.message);
      } catch (err) {
        showToast('❌ ' + err.message);
        wrap.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
      }
    }

    document.getElementById('chatPhoto').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      document.getElementById('chatPhotoName').textContent = f ? ('Фото: ' + f.name) : '';
    });

    async function sendChat() {
      var input = document.getElementById('chatInput');
      var fileInput = document.getElementById('chatPhoto');
      var sendBtn = document.getElementById('sendChatBtn');
      var text = input.value.trim();
      var file = fileInput.files && fileInput.files[0];
      if (!text && !file) return;

      sendBtn.disabled = true;
      appendMessage('user', (file ? '[Фото: ' + file.name + '] ' : '') + text);
      input.value = '';

      try {
        var assetId = '';
        if (file) {
          showToast('⏳ Загружаю фото в Sanity...');
          var up = await api('/api/admin/upload', {
            method: 'POST',
            headers: { 'content-type': file.type || 'image/jpeg' },
            body: file,
          });
          assetId = up.assetId || '';
          fileInput.value = '';
          document.getElementById('chatPhotoName').textContent = '';
        }

        var res = await api('/api/admin/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: text, assetId: assetId }),
        });
        appendMessage('bot', res.reply, res.actions || []);
      } catch (err) {
        appendMessage('bot', '❌ Ошибка: ' + err.message);
      } finally {
        sendBtn.disabled = false;
      }
    }

    document.getElementById('sendChatBtn').addEventListener('click', sendChat);
    document.getElementById('chatInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChat();
      }
    });

    document.getElementById('resetChatBtn').addEventListener('click', async function () {
      try {
        await api('/api/admin/reset', { method: 'POST' });
        document.getElementById('chatMessages').innerHTML = '';
        appendMessage('bot', '🧹 Память диалога очищена. Чем помочь?');
      } catch (err) {
        showToast('❌ ' + err.message);
      }
    });

    // Быстрый пульт
    function renderArtists(filter) {
      var sel = document.getElementById('artistSelect');
      var q = filter.trim().toLowerCase();
      sel.innerHTML = '<option value="">— Новый исполнитель —</option>';
      artistsCache.filter(function (a) { return !q || (a.artist || '').toLowerCase().indexOf(q) !== -1; }).slice(0, 80).forEach(function (a) {
        var opt = document.createElement('option');
        opt.value = a._id;
        opt.textContent = a.artist + ' (' + (a.count || 0) + ')';
        sel.appendChild(opt);
      });
    }

    document.getElementById('artistSearch').addEventListener('input', function (e) { renderArtists(e.target.value); });
    document.getElementById('artistSelect').addEventListener('change', function (e) {
      document.getElementById('newArtistFields').style.display = e.target.value ? 'none' : 'block';
    });

    document.getElementById('savePremiereBtn').addEventListener('click', async function (e) {
      e.target.disabled = true;
      try {
        var val = document.getElementById('premiereToggle').checked;
        var res = await api('/api/admin/premiere', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ showPremiereGlobally: val }),
        });
        showToast(res.isDraft ? '📝 Сохранено в черновик на проверку' : (val ? '✅ Баннер премьеры включён' : '✅ Баннер премьеры выключен'));
      } catch (err) {
        showToast('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    document.getElementById('saveNewsBtn').addEventListener('click', async function (e) {
      e.target.disabled = true;
      try {
        var assetId = null;
        var file = document.getElementById('newsPhoto').files && document.getElementById('newsPhoto').files[0];
        if (file) {
          showToast('⏳ Загружаю фото...');
          var up = await api('/api/admin/upload', {
            method: 'POST',
            headers: { 'content-type': file.type || 'image/jpeg' },
            body: file,
          });
          assetId = up.assetId;
        }
        var res = await api('/api/admin/news', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            platform: document.getElementById('newsPlatform').value,
            title: document.getElementById('newsTitle').value,
            text: document.getElementById('newsText').value,
            url: document.getElementById('newsUrl').value,
            isDraft: document.getElementById('newsDraft').checked,
            assetId: assetId,
          }),
        });
        document.getElementById('newsTitle').value = '';
        document.getElementById('newsText').value = '';
        document.getElementById('newsUrl').value = '';
        document.getElementById('newsPhoto').value = '';
        showToast(res.isDraft ? '📝 Новость сохранена в черновик' : '✅ Новость опубликована! Сборка сайта запущена.');
      } catch (err) {
        showToast('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    document.getElementById('saveSongBtn').addEventListener('click', async function (e) {
      e.target.disabled = true;
      try {
        var res = await api('/api/admin/repertoire', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            artistId: document.getElementById('artistSelect').value,
            artist: document.getElementById('newArtistName').value,
            category: document.getElementById('newArtistCategory').value,
            song: document.getElementById('songTitle').value,
          }),
        });
        document.getElementById('songTitle').value = '';
        showToast(res.isDraft ? '📝 Песня добавлена в черновик' : '✅ Песня добавлена в репертуар!');
        initApp(true);
      } catch (err) {
        showToast('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    async function loadDeploy() {
      var box = document.getElementById('deployInfo');
      box.textContent = 'Проверяю GitHub Actions...';
      try {
        var d = await api('/api/admin/deploy-status');
        if (d.status === 'none') { box.textContent = 'Запусков сборки пока нет.'; return; }
        var icon = d.status !== 'completed' ? '🟡' : (d.conclusion === 'success' ? '🟢' : '🔴');
        var time = new Date(d.updatedAt).toLocaleString('ru-RU');
        box.innerHTML = icon + ' <strong>' + d.name + '</strong><br>Статус: ' + d.status + (d.conclusion ? ' (' + d.conclusion + ')' : '') + '<br>Обновлено: ' + time + '<br><a href="' + d.url + '" target="_blank" rel="noopener">Открыть лог на GitHub →</a>';
      } catch (err) {
        box.textContent = '❌ ' + err.message;
      }
    }
    document.getElementById('refreshDeployBtn').addEventListener('click', loadDeploy);

    async function loadLiveHub() {
      try {
        var d = await api('/api/admin/live');
        var lv = d.live || {};
        var st = d.streams || {};
        var cfg = d.settings || {};
        document.getElementById('liveStatusSel').value = lv.status || 'scheduled';
        document.getElementById('liveTitleInput').value = lv.title || st.title || '';
        document.getElementById('liveCoverUrlInput').value = lv.cover || st.cover || '';
        document.getElementById('liveCancelMsgInput').value = lv.telegramReminder || '';
        document.getElementById('liveYtInput').value = st.youtube || (lv.links && lv.links.youtube) || '';
        document.getElementById('liveVkVideoInput').value = st.vkVideo || '';
        document.getElementById('liveVkPostInput').value = st.vk || '';
        document.getElementById('liveQuestionInput').value = lv.question || st.question || '';
        if (lv.nextStart) {
          var dt = new Date(Date.parse(lv.nextStart) + 3 * 3600000);
          if (!isNaN(dt.getTime())) document.getElementById('liveNextStartInput').value = dt.toISOString().slice(0, 16);
        } else {
          document.getElementById('liveNextStartInput').value = '';
        }
        var vkLabels = { both: 'VK Видео + ВКонтакте', vkVideo: 'только VK Видео', vk: 'только ВКонтакте' };
        document.getElementById('liveHubMeta').textContent =
          'Из Sanity: блок после эфира ' + (cfg.afterStreamHours || 12) + ' ч · кнопки ВК: ' + (vkLabels[cfg.afterStreamVkMode] || 'обе') + ' · онлайн-вкладок: ' + (d.clients || 0);
      } catch (e) {}
    }

    document.getElementById('saveLiveHubBtn').addEventListener('click', async function (e) {
      e.target.disabled = true;
      try {
        var coverUrl = document.getElementById('liveCoverUrlInput').value.trim();
        var coverFile = document.getElementById('liveCoverFile').files && document.getElementById('liveCoverFile').files[0];
        if (coverFile) {
          showToast('⏳ Загружаю обложку в Sanity...');
          var up = await api('/api/admin/upload', {
            method: 'POST',
            headers: { 'content-type': coverFile.type || 'image/jpeg' },
            body: coverFile,
          });
          if (up.url) {
            coverUrl = up.url + '?w=1280&auto=format';
            document.getElementById('liveCoverUrlInput').value = coverUrl;
          }
          document.getElementById('liveCoverFile').value = '';
        }
        var rawDt = document.getElementById('liveNextStartInput').value;
        var nextStartIso = rawDt ? (rawDt + ':00+03:00') : '';
        var yt = document.getElementById('liveYtInput').value.trim();
        var title = document.getElementById('liveTitleInput').value.trim();
        var status = document.getElementById('liveStatusSel').value;

        var res = await api('/api/admin/live', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            status: status,
            title: title,
            cover: coverUrl,
            nextStart: nextStartIso,
            telegramReminder: document.getElementById('liveCancelMsgInput').value.trim(),
            question: document.getElementById('liveQuestionInput').value.trim(),
            links: { youtube: yt },
            streams: {
              title: title,
              youtube: yt,
              vkVideo: document.getElementById('liveVkVideoInput').value.trim(),
              vk: document.getElementById('liveVkPostInput').value.trim(),
              cover: coverUrl,
            },
          }),
        });
        showToast('✅ Статус обновлён! Активных вкладок на сайте: ' + (res.clients || 0));
        loadLiveHub();
      } catch (err) {
        showToast('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    // Инструкции и копирование навыка
    document.querySelectorAll('[data-guide]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!stateData || !stateData.guides) return;
        document.getElementById('guideContent').textContent = stateData.guides[btn.dataset.guide] || '';
      });
    });

    document.getElementById('copySkillBtn').addEventListener('click', async function () {
      if (!stateData || !stateData.skillText) return;
      try {
        await navigator.clipboard.writeText(stateData.skillText);
        showToast('✅ Навык скопирован! Вставьте его в ChatGPT → Проект → Instructions.');
      } catch (e) {
        showToast('Выделите и скопируйте текст из блока ниже вручную.');
      }
    });

    document.getElementById('logoutBtn').addEventListener('click', async function () {
      await fetch('/api/admin/logout', { method: 'POST' });
      location.reload();
    });

    async function initApp(silent) {
      try {
        var data = await api('/api/admin/state');
        stateData = data;
        canPublish = Boolean(data.canPublish);
        artistsCache = data.artists || [];

        document.getElementById('loginView').classList.add('hidden');
        document.getElementById('appView').classList.remove('hidden');

        document.getElementById('userName').textContent = data.user ? data.user.name : '';
        var rb = document.getElementById('roleBadge');
        if (data.role === 'admin') {
          rb.textContent = 'Администратор';
          rb.classList.remove('mod');
        } else {
          rb.textContent = canPublish ? 'Модератор (публикация)' : 'Модератор (черновики)';
          rb.classList.add('mod');
        }

        if (!canPublish) {
          var cb = document.getElementById('newsDraft');
          cb.checked = true;
          cb.disabled = true;
          document.getElementById('saveNewsBtn').textContent = 'Сохранить черновик новости';
          document.getElementById('saveSongBtn').textContent = 'Сохранить песню в черновик';
        }

        document.getElementById('premiereToggle').checked = Boolean(data.settings && data.settings.showPremiereGlobally);
        if (data.settings && data.settings.scheduleLabel) {
          document.getElementById('scheduleHint').textContent = 'Текущее расписание: ' + data.settings.scheduleLabel;
        }
        renderArtists(document.getElementById('artistSearch').value || '');

        if (!silent) {
          document.getElementById('guideContent').textContent = (data.guides && data.guides.sanity) || '';
          document.getElementById('skillPreview').textContent = data.skillText || '';

          var chatBox = document.getElementById('chatMessages');
          chatBox.innerHTML = '';
          if (data.history && data.history.length) {
            data.history.forEach(function (m) {
              appendMessage(m.role === 'user' ? 'user' : 'bot', m.content);
            });
          } else {
            appendMessage('bot', '🍓 Привет! Я ИИ-помощник сайта «Клубника». Напишите задачу обычным языком, прикрепите фото для новости или спросите, как что-то настроить в Sanity Studio.');
          }
        }
      } catch (e) {
        // 401 уже переключил на экран входа
      }
    }

    initApp(false);
  </script>
</body>
</html>`;

/* ==================== TELEGRAM MINI APP (/admin) ==================== */

const HTML_MINI_APP = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <title>Клубника — Админка</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    :root {
      --bg: var(--tg-theme-bg-color, #18181b);
      --card: var(--tg-theme-secondary-bg-color, #27272a);
      --text: var(--tg-theme-text-color, #f4f4f5);
      --hint: var(--tg-theme-hint-color, #a1a1aa);
      --btn: var(--tg-theme-button-color, #e11d48);
      --btn-text: var(--tg-theme-button-text-color, #ffffff);
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 14px 14px 32px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); }
    h1 { font-size: 20px; margin: 0 0 8px; display: flex; align-items: center; gap: 8px; }
    .role-banner { display: none; margin-bottom: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(245, 158, 11, 0.16); color: #fbbf24; font-size: 12px; }
    .tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-bottom: 14px; }
    .tab { border: 0; border-radius: 10px; padding: 9px 2px; background: var(--card); color: var(--hint); font-size: 11px; font-weight: 600; cursor: pointer; }
    .tab.active { background: var(--btn); color: var(--btn-text); }
    .panel { display: none; background: var(--card); border-radius: var(--radius); padding: 14px; }
    .panel.active { display: block; }
    label { display: block; font-size: 13px; color: var(--hint); margin: 10px 0 4px; }
    input, textarea, select { width: 100%; padding: 11px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: var(--bg); color: var(--text); font-size: 15px; }
    textarea { min-height: 90px; resize: vertical; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 10px 0; }
    .btn { width: 100%; margin-top: 14px; padding: 13px; border: 0; border-radius: 12px; background: var(--btn); color: var(--btn-text); font-size: 15px; font-weight: 600; cursor: pointer; }
    .btn:disabled { opacity: 0.55; }
    .status { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.06); font-size: 13px; display: none; }
    .status.show { display: block; }
    .checkbox-row { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 14px; }
    .checkbox-row input { width: auto; }
    .deploy-box, .guide-box { font-size: 13.5px; line-height: 1.5; }
    .guide-box h3 { font-size: 14px; margin: 12px 0 4px; }
    .guide-box h3:first-child { margin-top: 0; }
    .guide-box p { margin: 0 0 8px; color: var(--hint); }
    a { color: var(--btn); }
  </style>
</head>
<body>
  <h1>🍓 Админка «Клубники»</h1>
  <div id="roleBanner" class="role-banner">Режим модератора: все правки сохраняются в черновик (Draft) на проверку.</div>

  <div class="tabs">
    <button class="tab active" data-tab="live">Эфир</button>
    <button class="tab" data-tab="news">Новость</button>
    <button class="tab" data-tab="songs">Песня</button>
    <button class="tab" data-tab="deploy">Сборка</button>
    <button class="tab" data-tab="guide">Гид</button>
  </div>

  <section id="tab-live" class="panel active">
    <div class="row">
      <div>
        <strong>Баннер премьеры на сайте</strong>
        <div style="font-size:12px;color:var(--hint)">siteSettings.showPremiereGlobally</div>
      </div>
      <input type="checkbox" id="premiereToggle" style="width:22px;height:22px" />
    </div>
    <button class="btn" id="savePremiereBtn">Сохранить настройку</button>
  </section>

  <section id="tab-news" class="panel">
    <label>Площадка</label>
    <select id="newsPlatform">
      <option value="vk">ВКонтакте</option>
      <option value="telegram">Telegram</option>
      <option value="youtube">YouTube</option>
      <option value="site">Сайт</option>
    </select>
    <label>Заголовок (необязательно)</label>
    <input id="newsTitle" placeholder="Например: Стрим переносится на 20:00" />
    <label>Текст новости</label>
    <textarea id="newsText" placeholder="Текст поста..."></textarea>
    <label>Ссылка на пост (необязательно)</label>
    <input id="newsUrl" type="url" placeholder="https://vk.com/..." />
    <label>Фото из галереи (необязательно)</label>
    <input id="newsPhoto" type="file" accept="image/*" />
    <label class="checkbox-row">
      <input type="checkbox" id="newsDraft" />
      Сохранить как черновик (без публикации)
    </label>
    <button class="btn" id="saveNewsBtn">Опубликовать новость</button>
  </section>

  <section id="tab-songs" class="panel">
    <label>Поиск существующего исполнителя</label>
    <input id="artistSearch" placeholder="Начните вводить имя..." />
    <label>Исполнитель из базы</label>
    <select id="artistSelect"><option value="">— Новый исполнитель —</option></select>
    <div id="newArtistFields">
      <label>Имя нового исполнителя</label>
      <input id="newArtistName" placeholder="Например: Кино" />
      <label>Категория</label>
      <select id="newArtistCategory">
        <option value="general">Обычная</option>
        <option value="original">Авторские</option>
        <option value="folk">Народные и казачьи</option>
        <option value="film">Из кино и мультфильмов</option>
      </select>
    </div>
    <label>Название песни</label>
    <input id="songTitle" placeholder="Название песни" />
    <button class="btn" id="saveSongBtn">Добавить в репертуар</button>
  </section>

  <section id="tab-deploy" class="panel">
    <div id="deployInfo" class="deploy-box">Загрузка статуса...</div>
    <button class="btn" id="refreshDeployBtn">Обновить статус</button>
  </section>

  <section id="tab-guide" class="panel">
    <div class="guide-box">
      <h3>🌐 Веб-приложение для ПК и телефона</h3>
      <p>Отправьте боту команду <b>/web</b> — он выдаст одноразовую ссылку в полноценный веб-кабинет с ИИ-агентом и инструкциями.</p>
      <h3>🗂 Полная админка Sanity Studio</h3>
      <p>Для редактирования страниц, тем и живого предпросмотра откройте <a href="https://clubnika.sanity.studio/" target="_blank">clubnika.sanity.studio</a>.</p>
      <h3>🤖 Помощь и ChatGPT</h3>
      <p>В чате бота доступны команды <b>/help</b> (все инструкции) и <b>/skill</b> (готовый навык для ChatGPT + Sanity MCP).</p>
    </div>
  </section>

  <div id="statusBox" class="status"></div>

  <script>
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();
    const initData = tg?.initData || '';
    let artistsCache = [];
    let canPublish = true;

    function showStatus(msg) {
      const box = document.getElementById('statusBox');
      box.textContent = msg;
      box.classList.add('show');
    }

    async function api(path, opts = {}) {
      const headers = { 'X-Telegram-Init-Data': initData, ...(opts.headers || {}) };
      const res = await fetch(path, { ...opts, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
      return data;
    }

    document.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab, .panel').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'deploy') loadDeploy();
      });
    });

    async function loadState() {
      try {
        const data = await api('/api/admin/state');
        canPublish = Boolean(data.canPublish);
        if (!canPublish) {
          document.getElementById('roleBanner').style.display = 'block';
          const draftCb = document.getElementById('newsDraft');
          draftCb.checked = true;
          draftCb.disabled = true;
          document.getElementById('saveNewsBtn').textContent = 'Сохранить черновик новости';
          document.getElementById('saveSongBtn').textContent = 'Сохранить песню в черновик';
        }
        document.getElementById('premiereToggle').checked = Boolean(data.settings?.showPremiereGlobally);
        artistsCache = data.artists || [];
        renderArtists('');
      } catch (e) {
        showStatus('⛔ ' + e.message);
      }
    }

    function renderArtists(filter) {
      const sel = document.getElementById('artistSelect');
      const q = filter.trim().toLowerCase();
      sel.innerHTML = '<option value="">— Новый исполнитель —</option>';
      artistsCache.filter((a) => !q || (a.artist || '').toLowerCase().includes(q)).slice(0, 60).forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a._id;
        opt.textContent = a.artist + ' (' + (a.count || 0) + ')';
        sel.appendChild(opt);
      });
    }

    document.getElementById('artistSearch').addEventListener('input', (e) => renderArtists(e.target.value));
    document.getElementById('artistSelect').addEventListener('change', (e) => {
      document.getElementById('newArtistFields').style.display = e.target.value ? 'none' : 'block';
    });

    document.getElementById('savePremiereBtn').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const val = document.getElementById('premiereToggle').checked;
        const res = await api('/api/admin/premiere', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ showPremiereGlobally: val }),
        });
        showStatus(res.isDraft ? '📝 Сохранено в черновик на проверку' : (val ? '✅ Баннер премьеры включён' : '✅ Баннер премьеры выключен'));
      } catch (err) {
        showStatus('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    document.getElementById('saveNewsBtn').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        let assetId = null;
        const file = document.getElementById('newsPhoto').files?.[0];
        if (file) {
          showStatus('⏳ Загружаю фото...');
          const up = await api('/api/admin/upload', {
            method: 'POST',
            headers: { 'content-type': file.type || 'image/jpeg' },
            body: file,
          });
          assetId = up.assetId;
        }
        const res = await api('/api/admin/news', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            platform: document.getElementById('newsPlatform').value,
            title: document.getElementById('newsTitle').value,
            text: document.getElementById('newsText').value,
            url: document.getElementById('newsUrl').value,
            isDraft: document.getElementById('newsDraft').checked,
            assetId,
          }),
        });
        document.getElementById('newsTitle').value = '';
        document.getElementById('newsText').value = '';
        document.getElementById('newsUrl').value = '';
        document.getElementById('newsPhoto').value = '';
        showStatus(res.isDraft ? '📝 Новость сохранена в черновик' : '✅ Новость опубликована! Сборка сайта запущена.');
      } catch (err) {
        showStatus('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    document.getElementById('saveSongBtn').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const res = await api('/api/admin/repertoire', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            artistId: document.getElementById('artistSelect').value,
            artist: document.getElementById('newArtistName').value,
            category: document.getElementById('newArtistCategory').value,
            song: document.getElementById('songTitle').value,
          }),
        });
        document.getElementById('songTitle').value = '';
        showStatus(res.isDraft ? '📝 Песня добавлена в черновик' : '✅ Песня добавлена в репертуар!');
        loadState();
      } catch (err) {
        showStatus('❌ ' + err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    async function loadDeploy() {
      const box = document.getElementById('deployInfo');
      box.textContent = 'Проверяю GitHub Actions...';
      try {
        const d = await api('/api/admin/deploy-status');
        if (d.status === 'none') { box.textContent = 'Запусков сборки пока нет.'; return; }
        const icon = d.status !== 'completed' ? '🟡' : (d.conclusion === 'success' ? '🟢' : '🔴');
        const time = new Date(d.updatedAt).toLocaleString('ru-RU');
        box.innerHTML = icon + ' <strong>' + d.name + '</strong><br>Статус: ' + d.status + (d.conclusion ? ' (' + d.conclusion + ')' : '') + '<br>Обновлено: ' + time + '<br><a href="' + d.url + '" target="_blank">Открыть лог на GitHub →</a>';
      } catch (err) {
        box.textContent = '❌ ' + err.message;
      }
    }
    document.getElementById('refreshDeployBtn').addEventListener('click', loadDeploy);
    loadState();
  </script>
</body>
</html>`;