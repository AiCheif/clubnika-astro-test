import fs from 'node:fs';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

function readSourceSongsAstro() {
  const local = fs.readFileSync('src/pages/songs.astro', 'utf8');
  if (/<script[^>]*type="text\/plain"[^>]*id="catalog-data"/.test(local)) {
    return local;
  }
  for (const rev of ['HEAD', 'HEAD~1']) {
    try {
      const fromGit = execSync(`git show ${rev}:src/pages/songs.astro`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      if (/<script[^>]*type="text\/plain"[^>]*id="catalog-data"/.test(fromGit)) {
        return fromGit;
      }
    } catch {
      // ignore and try next revision
    }
  }
  throw new Error('Блок type="text/plain" id="catalog-data" не найден ни в рабочем файле, ни в HEAD/HEAD~1');
}

const html = readSourceSongsAstro();
const match = html.match(/<script[^>]*type="text\/plain"[^>]*id="catalog-data"[^>]*>([\s\S]*?)<\/script>/);
if (!match) {
  throw new Error('Не удалось извлечь #catalog-data из src/pages/songs.astro');
}

const norm = (s) =>
  s.normalize('NFC').toLowerCase().replace(/ё/g, 'е').replace(/[\u200b-\u200d\uFEFF]/g, '').trim();

const detectCategory = (artist) => {
  if (norm(artist) === 'ника моисеева') return 'original';
  if (/народн|казач|рнп|рнх|балкарск/i.test(artist)) return 'folk';
  if (/к\/ф|м\/ф|т\/ф|т\/с|сериал/i.test(artist)) return 'film';
  return 'general';
};

const grouped = new Map();

for (const line of match[1].trim().split(/\r?\n/)) {
  if (!line.trim()) continue;
  const [rawArtist, ...rawTitles] = line.split('|');
  const artist = rawArtist.trim();
  const key = norm(artist);

  if (!grouped.has(key)) {
    grouped.set(key, {
      artist,
      category: detectCategory(artist),
      songs: [],
      songKeys: new Set(),
    });
  }

  const entry = grouped.get(key);
  if (/[ёЁ]/.test(artist) && !/[ёЁ]/.test(entry.artist)) {
    entry.artist = artist;
  }

  for (const rawTitle of rawTitles) {
    const title = rawTitle.trim();
    const tKey = norm(title);
    if (title && !entry.songKeys.has(tKey)) {
      entry.songKeys.add(tKey);
      entry.songs.push(title);
    }
  }
}

const ndjson = [...grouped.entries()]
  .map(([key, entry]) => {
    const hash = crypto.createHash('sha1').update(key).digest('hex').slice(0, 12);
    return JSON.stringify({
      _id: `repertoire-${hash}`,
      _type: 'repertoireArtist',
      artist: entry.artist,
      category: entry.category,
      songs: entry.songs,
    });
  })
  .join('\n');

fs.writeFileSync('repertoire.ndjson', ndjson + '\n', 'utf8');
console.log(`Готово: ${grouped.size} исполнителей выгружено в repertoire.ndjson`);
