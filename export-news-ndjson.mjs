import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const CANDIDATE_FILES = [
  'public/data/news-posts.json',
  'data/news-posts.json',
];

const sourceFile = CANDIDATE_FILES.find((p) => fs.existsSync(p));
if (!sourceFile) {
  throw new Error('Не найден файл public/data/news-posts.json');
}

const rawJson = JSON.parse(fs.readFileSync(sourceFile, 'utf8'));
const posts = Array.isArray(rawJson) ? rawJson : Array.isArray(rawJson?.posts) ? rawJson.posts : [];

function normalizeDate(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const s = raw.trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const ru = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (ru) return `${ru[3]}-${ru[2].padStart(2, '0')}-${ru[1].padStart(2, '0')}`;
  const ts = Date.parse(s);
  return Number.isFinite(ts) ? new Date(ts).toISOString().slice(0, 10) : '';
}

function resolveImageField(rawImage) {
  if (!rawImage || typeof rawImage !== 'string') return null;
  const clean = rawImage.trim();
  if (!clean) return null;

  if (/^https?:\/\//i.test(clean)) {
    return { _type: 'image', _sanityAsset: `image@${clean}` };
  }

  const rel = clean.replace(/^\/+/, '');
  const candidates = [
    path.resolve('public', rel),
    path.resolve(rel),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    console.warn(`⚠️ Картинка не найдена на диске: ${clean}`);
    return null;
  }
  return { _type: 'image', _sanityAsset: `image@${pathToFileURL(found).href}` };
}

function detectSource(item) {
  const kind = String(item.type || '').toLowerCase();
  const url = String(item.url || '').trim();
  if (kind === 'vk' || item.ownerId || item.owner_id || item.embed || /vk\.(?:com|ru)|vkvideo\.ru/i.test(url)) {
    return 'vk';
  }
  if (kind === 'youtube' || /youtube\.com|youtu\.be/i.test(url)) {
    return 'youtube';
  }
  if (kind === 'telegram' || /t\.me|telegram\.me/i.test(url)) {
    return 'telegram';
  }
  return 'site';
}

const docs = [];
let skipped = 0;

for (let i = 0; i < posts.length; i++) {
  const item = posts[i];
  if (!item || typeof item !== 'object') {
    skipped++;
    continue;
  }

  const source = detectSource(item);
  const date = normalizeDate(item.date);
  const title = typeof item.title === 'string' ? item.title.trim() : '';
  const text = Array.isArray(item.paragraphs)
    ? item.paragraphs.filter((p) => typeof p === 'string' && p.trim()).join('\n\n')
    : typeof item.text === 'string'
      ? item.text.trim()
      : '';

  let url = typeof item.url === 'string' ? item.url.trim() : '';
  const image = resolveImageField(item.image || item.photo || item.thumb);

  let vkEmbed = typeof item.embed === 'string' ? item.embed.trim() : '';
  if (!vkEmbed && source === 'vk') {
    const ownerId = item.ownerId ?? item.owner_id;
    const postId = item.postId ?? item.post_id;
    const hash = typeof item.hash === 'string' ? item.hash.trim() : '';
    if (ownerId && postId && hash && !hash.includes('ВСТАВЬТЕ_ХЭШ')) {
      vkEmbed = `VK.Widgets.Post("vk_post_${ownerId}_${postId}", ${ownerId}, ${postId}, '${hash}');`;
      if (!url) url = `https://vk.com/wall${ownerId}_${postId}`;
    }
  }

  if (!title && !text && !image && !vkEmbed) {
    skipped++;
    continue;
  }

  const keySource = `${source}|${date}|${url}|${item.image || ''}|${title}|${vkEmbed}`;
  const hashId = crypto.createHash('sha1').update(keySource).digest('hex').slice(0, 12);

  const doc = {
    _id: `news-migrated-${hashId}`,
    _type: 'news',
    source,
    date: date || new Date().toISOString().slice(0, 10),
  };

  if (title) doc.title = title;
  if (text) doc.text = text;
  if (image) doc.image = image;
  if (url) doc.url = url;
  if (vkEmbed && source === 'vk') doc.vkEmbed = vkEmbed;

  docs.push(doc);
}

const outPath = path.resolve('news-migrated.ndjson');
fs.writeFileSync(outPath, docs.map((d) => JSON.stringify(d)).join('\n') + '\n', 'utf8');

const bySource = docs.reduce((acc, d) => {
  acc[d.source] = (acc[d.source] || 0) + 1;
  return acc;
}, {});

console.log(`Готово: выгружено ${docs.length} записей в ${outPath} (пропущено: ${skipped})`);
console.log('По площадкам:', bySource);
