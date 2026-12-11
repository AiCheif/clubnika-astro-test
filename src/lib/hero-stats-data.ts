import fs from 'node:fs';
import path from 'node:path';

const countFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export function formatStatCount(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1_000_000) return `${countFormat.format(num / 1_000_000)} млн`;
  if (num >= 1_000) return `${countFormat.format(num / 1_000)} тыс.`;
  return countFormat.format(num);
}

function sumViews(list: unknown): number {
  if (!Array.isArray(list)) return 0;
  return list.reduce((sum, item) => {
    const rec = item as { views?: unknown; catalog_views?: unknown } | null;
    const v = Number(rec?.views ?? rec?.catalog_views);
    return sum + (Number.isFinite(v) && v > 0 ? v : 0);
  }, 0);
}

function readYoutubeViews(): number {
  try {
    const file = path.resolve('public/data/shorts-data.js');
    const code = fs.readFileSync(file, 'utf8');
    const catalog = new Function(`${code}\nreturn typeof shortsCatalog !== 'undefined' ? shortsCatalog : null;`)();
    return sumViews(catalog?.items);
  } catch {
    return 0;
  }
}

function readVkViews(): number {
  const candidates = ['public/data/vk-clips.json', 'public/data/vk-shorts.json'];
  for (const rel of candidates) {
    try {
      const file = path.resolve(rel);
      if (!fs.existsSync(file)) continue;
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const list = Array.isArray(raw) ? raw : raw?.items;
      const total = sumViews(list);
      if (total > 0) return total;
    } catch {
      // ignore and try next candidate
    }
  }
  return 0;
}

function readYandexListeners(): number {
  try {
    const file = path.resolve('public/data/yandex-stats.json');
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const n = Number(raw?.lastMonthListeners);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function getHeroLiveStats() {
  const youtubeRaw = readYoutubeViews();
  const vkRaw = readVkViews();
  const yandexRaw = readYandexListeners();

  return {
    youtube: youtubeRaw > 0 ? formatStatCount(youtubeRaw) : null,
    vk: vkRaw > 0 ? formatStatCount(vkRaw) : null,
    yandex: yandexRaw > 0 ? formatStatCount(yandexRaw) : null,
  };
}
