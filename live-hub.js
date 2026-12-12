import { DurableObject } from 'cloudflare:workers';

const SANITY_PROJECT_ID = 'xee3vn34';
const SANITY_DATASET = 'production';
const SANITY_API_VER = '2024-01-01';

const STOP_GRACE_MS = 60 * 1000;     // 60 сек защиты от обрыва/реконнекта OBS
const MIN_STREAM_MS = 5 * 60 * 1000; // меньше 5 мин считаем тестом OBS
const LIVE_SAFETY_HOURS = 6;         // страховочный потолок статуса live
const DEFAULT_AFTER_HOURS = 12;
const DEFAULT_VK_MODE = 'both';      // 'both' | 'vkVideo' | 'vk'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function cleanStr(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function validVkMode(v) {
  return v === 'vkVideo' || v === 'vk' || v === 'both' ? v : DEFAULT_VK_MODE;
}

function validHours(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 && n <= 168 ? n : DEFAULT_AFTER_HOURS;
}

async function fetchSanityLivePrefs(env) {
  const fallback = { afterStreamHours: DEFAULT_AFTER_HOURS, afterStreamVkMode: DEFAULT_VK_MODE };
  try {
    const groq = `*[_id == "siteSettings"][0]{ liveAfterStreamHours, liveAfterStreamVkMode }`;
    const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VER}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;
    const headers = env.SANITY_TOKEN ? { Authorization: `Bearer ${env.SANITY_TOKEN}` } : {};
    const res = await fetch(url, { headers });
    if (!res.ok) return fallback;
    const data = await res.json();
    const doc = data?.result || {};
    return {
      afterStreamHours: validHours(doc.liveAfterStreamHours),
      afterStreamVkMode: validVkMode(doc.liveAfterStreamVkMode),
    };
  } catch {
    return fallback;
  }
}

function defaultState() {
  return {
    live: {
      status: 'scheduled',
      title: '',
      cover: '',
      nextStart: '',
      liveUntil: '',
      afterStreamUntil: '',
      cancelledUntil: '',
      telegramReminder: '',
      question: '',
      vkMode: DEFAULT_VK_MODE,
      links: { youtube: '', twitch: '', vkLive: '' },
    },
    streams: {
      title: '',
      youtube: '',
      vkVideo: '',
      vk: '',
      cover: '',
      question: '',
      updatedAt: '',
    },
    meta: {
      liveStartedAt: 0,
      prevStatus: 'scheduled',
      pendingStopAt: 0,
      afterStreamHours: DEFAULT_AFTER_HOURS,
      afterStreamVkMode: DEFAULT_VK_MODE,
    },
  };
}

function publicPayload(state) {
  return {
    live: state.live,
    streams: state.streams,
    settings: {
      afterStreamHours: state.meta?.afterStreamHours || DEFAULT_AFTER_HOURS,
      afterStreamVkMode: validVkMode(state.meta?.afterStreamVkMode),
    },
    updatedAt: state.updatedAt || new Date().toISOString(),
  };
}

export class LiveStateHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async loadState() {
    const saved = await this.ctx.storage.get('hubState');
    const base = defaultState();
    if (!saved || typeof saved !== 'object') return base;
    return {
      live: { ...base.live, ...(saved.live || {}), links: { ...base.live.links, ...(saved.live?.links || {}) } },
      streams: { ...base.streams, ...(saved.streams || {}) },
      meta: { ...base.meta, ...(saved.meta || {}) },
      updatedAt: saved.updatedAt || '',
    };
  }

  async saveAndBroadcast(state) {
    state.updatedAt = new Date().toISOString();
    await this.ctx.storage.put('hubState', state);
    await this.scheduleNextAlarm(state);

    const payload = JSON.stringify(publicPayload(state));
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload);
      } catch {
        try { ws.close(1011, 'Send failed'); } catch {}
      }
    }
    return publicPayload(state);
  }

  async scheduleNextAlarm(state) {
    const now = Date.now();
    const candidates = [];
    if (state.meta.pendingStopAt && state.meta.pendingStopAt > now) candidates.push(state.meta.pendingStopAt);
    if (state.live.status === 'live') {
      const ts = Date.parse(state.live.liveUntil || '');
      if (Number.isFinite(ts) && ts > now) candidates.push(ts);
    }
    if (state.live.status === 'after_stream') {
      const ts = Date.parse(state.live.afterStreamUntil || '');
      if (Number.isFinite(ts) && ts > now) candidates.push(ts);
    }
    if (state.live.status === 'cancelled') {
      const ts = Date.parse(state.live.cancelledUntil || '');
      if (Number.isFinite(ts) && ts > now) candidates.push(ts);
    }
    if (candidates.length > 0) await this.ctx.storage.setAlarm(Math.min(...candidates));
    else await this.ctx.storage.deleteAlarm();
  }

  async alarm() {
    const now = Date.now();
    const state = await this.loadState();
    let changed = false;

    if (state.meta.pendingStopAt && now >= state.meta.pendingStopAt) {
      state.meta.pendingStopAt = 0;
      if (state.live.status === 'live') {
        const durationMs = state.meta.liveStartedAt ? now - state.meta.liveStartedAt : MIN_STREAM_MS;
        if (durationMs < MIN_STREAM_MS) {
          const nextTs = Date.parse(state.live.nextStart || '');
          state.live.status = state.meta.prevStatus === 'announced' && Number.isFinite(nextTs) && nextTs > now
            ? 'announced'
            : 'scheduled';
          state.live.liveUntil = '';
        } else {
          const prefs = await fetchSanityLivePrefs(this.env);
          state.meta.afterStreamHours = prefs.afterStreamHours;
          state.meta.afterStreamVkMode = prefs.afterStreamVkMode;

          state.live.status = 'after_stream';
          state.live.liveUntil = '';
          state.live.vkMode = prefs.afterStreamVkMode;
          state.live.afterStreamUntil = new Date(now + prefs.afterStreamHours * 3600000).toISOString();

          if (state.live.links.youtube && !state.streams.youtube) state.streams.youtube = state.live.links.youtube;
          if (state.live.title && !state.streams.title) state.streams.title = state.live.title;
          if (state.live.cover && !state.streams.cover) state.streams.cover = state.live.cover;
          if (state.live.question && !state.streams.question) state.streams.question = state.live.question;
          state.streams.updatedAt = new Date(now).toISOString();
        }
        state.meta.liveStartedAt = 0;
        changed = true;
      }
    }

    if (state.live.status === 'after_stream') {
      const ts = Date.parse(state.live.afterStreamUntil || '');
      if (Number.isFinite(ts) && now >= ts) {
        state.live.status = 'scheduled';
        state.live.afterStreamUntil = '';
        state.live.nextStart = '';
        state.live.title = '';
        state.live.cover = '';
        changed = true;
      }
    } else if (state.live.status === 'live') {
      const ts = Date.parse(state.live.liveUntil || '');
      if (Number.isFinite(ts) && now >= ts) {
        state.live.status = 'scheduled';
        state.live.liveUntil = '';
        state.meta.liveStartedAt = 0;
        changed = true;
      }
    } else if (state.live.status === 'cancelled') {
      const ts = Date.parse(state.live.cancelledUntil || '');
      if (Number.isFinite(ts) && now >= ts) {
        state.live.status = 'scheduled';
        state.live.cancelledUntil = '';
        state.live.telegramReminder = '';
        changed = true;
      }
    }

    if (changed) await this.saveAndBroadcast(state);
    else await this.scheduleNextAlarm(state);
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS });

    if (url.pathname === '/ws' && request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      const state = await this.loadState();
      server.send(JSON.stringify(publicPayload(state)));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'GET' && url.pathname === '/state') {
      const state = await this.loadState();
      return new Response(JSON.stringify(publicPayload(state)), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS_HEADERS },
      });
    }

    if (request.method === 'GET' && url.pathname === '/admin-state') {
      const state = await this.loadState();
      const prefs = await fetchSanityLivePrefs(this.env);
      state.meta.afterStreamHours = prefs.afterStreamHours;
      state.meta.afterStreamVkMode = prefs.afterStreamVkMode;
      return jsonRes({ ...publicPayload(state), clients: this.ctx.getWebSockets().length });
    }

    if (request.method === 'POST' && url.pathname === '/hook') {
      const body = await request.json().catch(() => ({}));
      const action = cleanStr(body.action).toLowerCase();
      const state = await this.loadState();
      const now = Date.now();

      if (action === 'start') {
        if (state.live.status !== 'live') {
          state.meta.prevStatus = state.live.status === 'announced' ? 'announced' : 'scheduled';
          state.meta.liveStartedAt = now;
          state.streams.youtube = '';
          state.streams.vkVideo = '';
          state.streams.vk = '';
          state.streams.title = state.live.title || '';
          state.streams.cover = state.live.cover || '';
        }
        state.meta.pendingStopAt = 0;
        state.live.status = 'live';
        state.live.afterStreamUntil = '';
        state.live.cancelledUntil = '';
        state.live.liveUntil = new Date(now + LIVE_SAFETY_HOURS * 3600000).toISOString();

        if (cleanStr(body.title)) state.live.title = cleanStr(body.title);
        if (body.links && typeof body.links === 'object') {
          if (cleanStr(body.links.youtube)) state.live.links.youtube = cleanStr(body.links.youtube);
          if (cleanStr(body.links.twitch)) state.live.links.twitch = cleanStr(body.links.twitch);
          if (cleanStr(body.links.vkLive)) state.live.links.vkLive = cleanStr(body.links.vkLive);
        }

        const out = await this.saveAndBroadcast(state);
        return jsonRes({ ok: true, action: 'start', clients: this.ctx.getWebSockets().length, state: out });
      }

      if (action === 'stop') {
        if (state.live.status !== 'live') {
          return jsonRes({ ok: true, action: 'stop', ignored: true, currentStatus: state.live.status });
        }
        if (body.links && typeof body.links === 'object' && cleanStr(body.links.youtube)) {
          state.live.links.youtube = cleanStr(body.links.youtube);
        }
        state.meta.pendingStopAt = now + STOP_GRACE_MS;
        await this.ctx.storage.put('hubState', state);
        await this.scheduleNextAlarm(state);
        return jsonRes({ ok: true, action: 'stop_scheduled', graceSeconds: Math.round(STOP_GRACE_MS / 1000) });
      }

      return jsonRes({ error: 'Ожидается action: "start" или "stop"' }, 400);
    }

    if (request.method === 'POST' && url.pathname === '/admin') {
      const body = await request.json().catch(() => ({}));
      const state = await this.loadState();
      const prefs = await fetchSanityLivePrefs(this.env);
      const now = Date.now();

      state.meta.afterStreamHours = prefs.afterStreamHours;
      state.meta.afterStreamVkMode = prefs.afterStreamVkMode;
      state.meta.pendingStopAt = 0;

      const status = cleanStr(body.status) || state.live.status || 'scheduled';
      if (!new Set(['scheduled', 'announced', 'live', 'after_stream', 'cancelled']).has(status)) {
        return jsonRes({ error: `Недопустимый статус: ${status}` }, 400);
      }

      state.live.status = status;
      state.live.vkMode = prefs.afterStreamVkMode;

      if (typeof body.title === 'string') state.live.title = body.title.trim();
      if (typeof body.cover === 'string') state.live.cover = body.cover.trim();
      if (typeof body.nextStart === 'string') state.live.nextStart = body.nextStart.trim();
      if (typeof body.telegramReminder === 'string') state.live.telegramReminder = body.telegramReminder.trim();
      if (typeof body.question === 'string') {
        state.live.question = body.question.trim();
        state.streams.question = body.question.trim();
      }
      if (body.links && typeof body.links === 'object') {
        if (typeof body.links.youtube === 'string') state.live.links.youtube = body.links.youtube.trim();
        if (typeof body.links.twitch === 'string') state.live.links.twitch = body.links.twitch.trim();
        if (typeof body.links.vkLive === 'string') state.live.links.vkLive = body.links.vkLive.trim();
      }
      if (body.streams && typeof body.streams === 'object') {
        if (typeof body.streams.title === 'string') state.streams.title = body.streams.title.trim();
        if (typeof body.streams.youtube === 'string') state.streams.youtube = body.streams.youtube.trim();
        if (typeof body.streams.vkVideo === 'string') state.streams.vkVideo = body.streams.vkVideo.trim();
        if (typeof body.streams.vk === 'string') state.streams.vk = body.streams.vk.trim();
        if (typeof body.streams.cover === 'string') state.streams.cover = body.streams.cover.trim();
        state.streams.updatedAt = new Date(now).toISOString();
      }

      if (status === 'live') {
        state.meta.liveStartedAt = state.meta.liveStartedAt || now;
        state.live.liveUntil = new Date(now + LIVE_SAFETY_HOURS * 3600000).toISOString();
        state.live.afterStreamUntil = '';
        state.live.cancelledUntil = '';
      } else if (status === 'after_stream') {
        const hours = body.afterStreamHours ? validHours(body.afterStreamHours) : prefs.afterStreamHours;
        state.live.liveUntil = '';
        state.live.cancelledUntil = '';
        state.live.afterStreamUntil = new Date(now + hours * 3600000).toISOString();
        if (!state.streams.youtube && state.live.links.youtube) state.streams.youtube = state.live.links.youtube;
        if (!state.streams.title && state.live.title) state.streams.title = state.live.title;
        if (!state.streams.cover && state.live.cover) state.streams.cover = state.live.cover;
        state.streams.updatedAt = new Date(now).toISOString();
      } else if (status === 'cancelled') {
        state.live.liveUntil = '';
        state.live.afterStreamUntil = '';
        state.live.cancelledUntil = cleanStr(body.cancelledUntil) || new Date(now + 48 * 3600000).toISOString();
      } else {
        state.live.liveUntil = '';
        state.live.afterStreamUntil = '';
        state.live.cancelledUntil = '';
      }

      const out = await this.saveAndBroadcast(state);
      return jsonRes({ ok: true, clients: this.ctx.getWebSockets().length, state: out });
    }

    return new Response('Not Found', { status: 404 });
  }

  webSocketClose(ws, code, reason) {
    try { ws.close(code, reason); } catch {}
  }
}

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

export async function routeLiveEndpoints(request, env, verifyAdminFn) {
  const url = new URL(request.url);
  if (!env.LIVE_HUB) return null;
  const stub = env.LIVE_HUB.get(env.LIVE_HUB.idFromName('global'));

  if (url.pathname === '/api/live-state' && (request.method === 'GET' || request.method === 'OPTIONS')) {
    return stub.fetch(new Request('https://live.internal/state', { method: request.method }));
  }

  if (url.pathname === '/api/live-ws') {
    return stub.fetch(new Request('https://live.internal/ws', request));
  }

  if (url.pathname === '/api/live-hook' && request.method === 'POST') {
    const authHdr = request.headers.get('Authorization') || '';
    const token = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
    if (!env.LIVE_API_SECRET || token !== env.LIVE_API_SECRET) {
      return jsonRes({ error: 'Forbidden' }, 403);
    }
    return stub.fetch(new Request('https://live.internal/hook', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: await request.text(),
    }));
  }

  if (url.pathname === '/api/admin/live') {
    const auth = await verifyAdminFn(request, env);
    if (!auth.ok) return jsonRes({ error: auth.error, needLogin: Boolean(auth.needLogin) }, auth.status || 403);

    if (request.method === 'GET') {
      return stub.fetch(new Request('https://live.internal/admin-state', { method: 'GET' }));
    }
    if (request.method === 'POST') {
      return stub.fetch(new Request('https://live.internal/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: await request.text(),
      }));
    }
  }

  return null;
}
