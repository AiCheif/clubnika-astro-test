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

export async function getRepertoire(): Promise<RepertoireSong[]> {
  const url = `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sanity repertoire fetch failed: ${res.status} ${res.statusText}`);
  }

  const { result = [] } = (await res.json()) as { result: SanityArtistDoc[] };
  const songs: RepertoireSong[] = [];

  for (const doc of result) {
    const artist = doc.artist?.trim();
    if (!artist || !Array.isArray(doc.songs)) continue;
    const category: SongCategory = doc.category || 'general';
    for (const rawTitle of doc.songs) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';
      if (title) {
        songs.push({ artist, title, category });
      }
    }
  }

  return songs;
}
