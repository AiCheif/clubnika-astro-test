import fs from 'node:fs/promises';

const ARTIST_ID = process.env.YANDEX_ARTIST_ID || '21014825';
const TOKEN = process.env.YANDEX_MUSIC_TOKEN || '';
const OUT_FILE = 'public/data/yandex-stats.json';

const headers = {
  'User-Agent': 'Yandex-Music-API',
  Accept: 'application/json',
  ...(TOKEN ? { Authorization: `OAuth ${TOKEN}` } : {}),
};

const res = await fetch(`https://api.music.yandex.net/artists/${ARTIST_ID}/brief-info`, { headers });
if (!res.ok) {
  console.warn(`Yandex API returned ${res.status}, keeping previous data.`);
  process.exit(0);
}

const data = await res.json();
const listeners =
  data?.result?.stats?.lastMonthListeners ??
  data?.result?.artist?.stats?.lastMonthListeners;

if (!Number.isFinite(listeners) || listeners <= 0) {
  console.warn('Listeners count missing in response, keeping previous data.');
  process.exit(0);
}

const nextListeners = Math.round(listeners);
try {
  const prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
  if (Number(prev?.lastMonthListeners) === nextListeners) {
    console.log('Yandex Music listeners unchanged:', nextListeners);
    process.exit(0);
  }
} catch {}

const payload = {
  artistId: String(ARTIST_ID),
  lastMonthListeners: nextListeners,
  updatedAt: new Date().toISOString().slice(0, 10),
};

await fs.mkdir('public/data', { recursive: true });
await fs.writeFile(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log('Updated Yandex Music stats:', payload);
