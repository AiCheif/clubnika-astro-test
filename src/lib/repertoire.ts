import { getReleases } from './sanity-releases';

export type SongCategory = 'general' | 'original' | 'folk' | 'film';

export interface RepertoireSong {
  artist: string;
  title: string;
  category: SongCategory;
}

interface SanityArtistDoc {
  artist?: string;
  category?: SongCategory;
  songs?: string[];
}

const PROJECT_ID =
  import.meta.env.PUBLIC_SANITY_PROJECT_ID ||
  import.meta.env.SANITY_PROJECT_ID ||
  'xee3vn34';
const DATASET =
  import.meta.env.PUBLIC_SANITY_DATASET ||
  import.meta.env.SANITY_DATASET ||
  'production';
const API_VERSION = '2024-01-01';

const QUERY = `*[_type == "repertoireArtist" && defined(artist) && count(songs) > 0] | order(artist asc) {
  artist,
  category,
  songs
}`;

const norm = (s: string) =>
  s.normalize('NFC').toLowerCase().replace(/ё/g, 'е').replace(/[\u200b-\u200d\uFEFF]/g, '').trim();

let cachedBuildRepertoire: Promise<RepertoireSong[]> | null = null;

async function fetchRepertoire(): Promise<RepertoireSong[]> {
  const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
  const [res, releases] = await Promise.all([fetch(url), getReleases().catch(() => [])]);
  if (!res.ok) {
    throw new Error(`Sanity repertoire fetch failed: ${res.status} ${res.statusText}`);
  }

  const { result = [] } = (await res.json()) as { result: SanityArtistDoc[] };
  const disabledOriginals = new Set(
    releases.filter((r) => r.availableForOrder === false).map((r) => norm(r.title))
  );

  const songs: RepertoireSong[] = [];
  const existingOriginalTitles = new Set<string>();

  for (const doc of result) {
    const artist = doc.artist?.trim();
    if (!artist || !Array.isArray(doc.songs)) continue;
    const category: SongCategory = doc.category || 'general';
    const isNika = category === 'original' || norm(artist) === 'ника моисеева';
    for (const rawTitle of doc.songs) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';
      if (!title) continue;
      const tKey = norm(title);
      if (isNika && disabledOriginals.has(tKey)) continue;
      if (isNika) existingOriginalTitles.add(tKey);
      songs.push({ artist, title, category });
    }
  }

  for (const r of releases) {
    if (r.availableForOrder === false) continue;
    const title = r.title.trim();
    const tKey = norm(title);
    if (!title || existingOriginalTitles.has(tKey)) continue;
    existingOriginalTitles.add(tKey);
    songs.push({ artist: 'Ника Моисеева', title, category: 'original' });
  }

  return songs;
}

export function getRepertoire(): Promise<RepertoireSong[]> {
  if (import.meta.env.DEV) {
    return fetchRepertoire();
  }
  if (!cachedBuildRepertoire) {
    cachedBuildRepertoire = fetchRepertoire();
  }
  return cachedBuildRepertoire;
}
