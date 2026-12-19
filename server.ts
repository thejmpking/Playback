import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const isProduction = process.env.NODE_ENV === 'production';

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;
const ALLOWED_THUMB_HOSTS = new Set(['i.ytimg.com', 'img.youtube.com', 'yt3.ggpht.com']);

interface ApiTrack {
  id: string;
  title: string;
  rawTitle: string;
  artist: string;
  duration: string;
  durationSeconds: number;
  thumbnail: string;
  views?: string;
  source: 'youtube';
}

// Lightweight in-memory TTL cache to reduce redundant YouTube lookups
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 120;
const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function cleanMetadata(rawTitle: string, channelName: string): { title: string; artist: string } {
  const noisePatterns = [
    /\s*\((official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|visualizer|hd|4k|hq|mv|audio|explicit|clean|remastered(\s*\d{4})?|full\s*album|prod\.?[^)]*)\)/gi,
    /\s*\[(official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|visualizer|hd|4k|hq|mv|audio|explicit|clean|remastered(\s*\d{4})?|prod\.?[^\]]*)\]/gi,
    /\s*\|\s*(official\s*(music\s*)?video|official\s*audio|colors|npr music.*|tiny desk.*)/gi,
    /\s*ã€[^ã€‘]*ã€‘/g,
  ];
  let cleaned = rawTitle.trim();
  for (const rx of noisePatterns) {
    cleaned = cleaned.replace(rx, '');
  }
  cleaned = cleaned.replace(/\s+/g, ' ').replace(/\s*[-â€“â€”|]+\s*$/, '').trim();
  const cleanChannel =
    channelName
      .replace(/\s*-\s*Topic$/i, '')
      .replace(/VEVO$/i, '')
      .replace(/\s*Official$/i, '')
      .trim() || 'YouTube Audio';

  const splitMatch = cleaned.match(/^(.+?)\s+[-â€“â€”]\s+(.+)$/);
  if (splitMatch && splitMatch[1].length <= 48 && splitMatch[2].length >= 2) {
    return { artist: splitMatch[1].trim(), title: splitMatch[2].trim() };
  }
  return { title: cleaned || rawTitle.trim(), artist: cleanChannel };
}

function parseDurationSeconds(text: string): number {
  if (!text) return 0;
  const parts = text.trim().split(':').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function sanitizeThumb(url: unknown, videoId: string): string {
  if (typeof url === 'string') {
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === 'https:' &&
        (ALLOWED_THUMB_HOSTS.has(parsed.hostname) || parsed.hostname.endsWith('.ggpht.com'))
      ) {
        return url;
      }
    } catch {
      // ignore invalid url
    }
  }
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function readText(obj: unknown): string {
  if (!obj || typeof obj !== 'object') return '';
  const record = obj as Record<string, unknown>;
  if (typeof record.simpleText === 'string') return record.simpleText;
  if (Array.isArray(record.runs)) {
    return record.runs
      .map((r) => (r && typeof r === 'object' && typeof (r as Record<string, unknown>).text === 'string' ? (r as Record<string, unknown>).text : ''))
      .join('');
  }
  return '';
}

function extractYtInitialData(html: string): Record<string, unknown> | null {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
  for (const marker of markers) {
    const startIdx = html.indexOf(marker);
    if (startIdx === -1) continue;
    const jsonStart = startIdx + marker.length;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = jsonStart; i < html.length; i++) {
      const ch = html[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          const slice = html.slice(jsonStart, i + 1);
          try {
            return JSON.parse(slice) as Record<string, unknown>;
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

function collectObjectsByKey(node: unknown, targetKey: string, out: Record<string, unknown>[], max: number): void {
  if (!node || typeof node !== 'object' || out.length >= max) return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectObjectsByKey(item, targetKey, out, max);
      if (out.length >= max) return;
    }
    return;
  }
  const obj = node as Record<string, unknown>;
  if (targetKey in obj && obj[targetKey] && typeof obj[targetKey] === 'object') {
    out.push(obj[targetKey] as Record<string, unknown>);
    if (out.length >= max) return;
  }
  for (const key of Object.keys(obj)) {
    collectObjectsByKey(obj[key], targetKey, out, max);
    if (out.length >= max) return;
  }
}

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

async function fetchYouTubeSearch(query: string, limit: number): Promise<ApiTrack[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 24);
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%253D%253D`;
  const resp = await fetch(url, {
    headers: YT_HEADERS,
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`YouTube search responded with ${resp.status}`);
  }
  const html = await resp.text();
  const data = extractYtInitialData(html);
  if (!data) {
    throw new Error('Could not parse YouTube search payload');
  }

  const renderers: Record<string, unknown>[] = [];
  collectObjectsByKey(data, 'videoRenderer', renderers, safeLimit * 2);

  const seen = new Set<string>();
  const tracks: ApiTrack[] = [];

  for (const v of renderers) {
    const id = typeof v.videoId === 'string' ? v.videoId : '';
    if (!VIDEO_ID_REGEX.test(id) || seen.has(id)) continue;

    const rawTitle = readText(v.title);
    if (!rawTitle) continue;

    const channelName = readText(v.ownerText) || readText(v.longBylineText) || readText(v.shortBylineText);
    const rawDuration = readText(v.lengthText);
    const views = readText(v.shortViewCountText) || readText(v.viewCountText);
    const isLiveStream = !rawDuration && /watching/i.test(views);
    if (!rawDuration && !isLiveStream) continue;

    const duration = isLiveStream ? 'LIVE' : rawDuration;
    const durationSeconds = isLiveStream ? 0 : parseDurationSeconds(rawDuration);
    const thumbObj = v.thumbnail as { thumbnails?: Array<{ url?: string }> } | undefined;
    const thumbs = thumbObj?.thumbnails;
    const bestThumb = Array.isArray(thumbs) && thumbs.length > 0 ? thumbs[thumbs.length - 1]?.url : undefined;
    const { title, artist } = cleanMetadata(rawTitle, channelName);

    seen.add(id);
    tracks.push({
      id,
      title,
      rawTitle,
      artist,
      duration,
      durationSeconds,
      thumbnail: sanitizeThumb(bestThumb, id),
      views: views || undefined,
      source: 'youtube',
    });

    if (tracks.length >= safeLimit) break;
  }

  return tracks;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Live YouTube music search
app.get('/api/youtube/search', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery) {
    res.status(400).json({ error: 'Search query is required', tracks: [], source: 'fallback' });
    return;
  }
  const query = rawQuery.slice(0, 120);
  const rawLimit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 16;
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 24) : 16;

  const cacheKey = `search:${query.toLowerCase()}:${limit}`;
  const cached = getCached<{ tracks: ApiTrack[]; source: 'youtube' }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const tracks = await fetchYouTubeSearch(query, limit);
    const payload = { tracks, source: 'youtube' as const };
    if (tracks.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach YouTube search right now.';
    res.status(200).json({
      tracks: [],
      source: 'fallback',
      message: `${message} You can still paste any YouTube video or playlist link directly.`,
    });
  }
});

// Fetch verified YouTube track info by 11-char videoId (via oEmbed)
app.get('/api/youtube/info', async (req: Request, res: Response) => {
  const videoId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!VIDEO_ID_REGEX.test(videoId)) {
    res.status(400).json({ error: 'Invalid YouTube video ID.' });
    return;
  }

  const cacheKey = `info:${videoId}`;
  const cached = getCached<{ track: ApiTrack }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(6000) });
    if (!resp.ok) {
      throw new Error(`oEmbed failed with status ${resp.status}`);
    }
    const json = (await resp.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    const rawTitle = typeof json.title === 'string' && json.title.trim() ? json.title.trim() : 'YouTube Track';
    const channelName = typeof json.author_name === 'string' ? json.author_name.trim() : 'YouTube';
    const { title, artist } = cleanMetadata(rawTitle, channelName);

    const track: ApiTrack = {
      id: videoId,
      title,
      rawTitle,
      artist,
      duration: '0:00',
      durationSeconds: 0,
      thumbnail: sanitizeThumb(json.thumbnail_url, videoId),
      source: 'youtube',
    };
    const payload = { track };
    setCached(cacheKey, payload);
    res.json(payload);
  } catch {
    // Graceful fallback with valid YouTube thumbnail so playback can still start immediately
    res.json({
      track: {
        id: videoId,
        title: `YouTube Track (${videoId})`,
        rawTitle: `YouTube Track (${videoId})`,
        artist: 'YouTube Audio',
        duration: '0:00',
        durationSeconds: 0,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        source: 'youtube',
      },
    });
  }
});

// Import public YouTube playlist tracks by playlist ID
app.get('/api/youtube/playlist', async (req: Request, res: Response) => {
  const listId = typeof req.query.list === 'string' ? req.query.list.trim() : '';
  if (!PLAYLIST_ID_REGEX.test(listId)) {
    res.status(400).json({ error: 'Invalid YouTube playlist ID.' });
    return;
  }

  const cacheKey = `playlist:${listId}`;
  const cached = getCached<Record<string, unknown>>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const url = `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
    const resp = await fetch(url, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(9000),
    });
    if (!resp.ok) {
      throw new Error(`Playlist lookup responded with ${resp.status}`);
    }
    const html = await resp.text();
    const data = extractYtInitialData(html);
    if (!data) {
      throw new Error('Could not parse YouTube playlist data');
    }

    const meta = (data.metadata as Record<string, unknown> | undefined)?.playlistMetadataRenderer as
      | Record<string, unknown>
      | undefined;
    const title = (typeof meta?.title === 'string' && meta.title.trim()) || 'Imported YouTube Playlist';

    const renderers: Record<string, unknown>[] = [];
    collectObjectsByKey(data, 'playlistVideoRenderer', renderers, 50);

    const seen = new Set<string>();
    const tracks: ApiTrack[] = [];

    for (const v of renderers) {
      const id = typeof v.videoId === 'string' ? v.videoId : '';
      if (!VIDEO_ID_REGEX.test(id) || seen.has(id)) continue;
      const rawTitle = readText(v.title);
      if (!rawTitle || rawTitle === '[Private video]' || rawTitle === '[Deleted video]') continue;
      const channelName = readText(v.shortBylineText);
      const duration = readText(v.lengthText) || '0:00';
      const durationSeconds = parseDurationSeconds(duration);
      const { title: cleanTitle, artist } = cleanMetadata(rawTitle, channelName);
      seen.add(id);
      tracks.push({
        id,
        title: cleanTitle,
        rawTitle,
        artist,
        duration,
        durationSeconds,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        source: 'youtube',
      });
    }

    const payload = {
      playlistId: listId,
      title,
      author: tracks[0]?.artist || 'YouTube',
      tracks,
      source: 'youtube' as const,
    };
    if (tracks.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(200).json({
      playlistId: listId,
      title: 'Playlist Import Unavailable',
      author: 'YouTube',
      tracks: [],
      source: 'fallback',
      message: err instanceof Error ? err.message : 'Unable to load playlist from YouTube right now.',
    });
  }
});

// Trending music videos on YouTube by category
const TRENDING_CATEGORY_QUERIES: Record<string, string> = {
  all: 'top trending music official audio 2026',
  pop: 'top pop songs hits official audio 2026',
  hiphop: 'trending hip hop rap songs official audio 2026',
  electronic: 'trending electronic dance house music mix',
  lofi: 'lofi hip hop chill beats mix',
  indie: 'indie alternative music hits official audio',
  rnb: 'smooth r&b soul music hits official audio',
  southindian: 'latest south indian tamil telugu malayalam kannada hit songs official audio',
};

app.get('/api/youtube/trending', async (req: Request, res: Response) => {
  const rawCat = typeof req.query.category === 'string' ? req.query.category.toLowerCase().trim() : 'all';
  const category = rawCat in TRENDING_CATEGORY_QUERIES ? rawCat : 'all';
  const rawLimit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 10;
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 24) : 10;

  const cacheKey = `trending:${category}:${limit}`;
  const cached = getCached<{ tracks: ApiTrack[]; category: string; source: 'youtube' }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const query = TRENDING_CATEGORY_QUERIES[category];
    const rawTracks = await fetchYouTubeSearch(query, Math.min(limit + 6, 24));
    // Prefer normal song-length videos when available, keeping live streams for lofi
    const filtered =
      category === 'lofi'
        ? rawTracks.slice(0, limit)
        : rawTracks.filter((t) => t.durationSeconds === 0 || (t.durationSeconds >= 75 && t.durationSeconds <= 660)).slice(0, limit);
    const tracks = filtered.length >= 4 ? filtered : rawTracks.slice(0, limit);

    const payload = { tracks, category, source: 'youtube' as const };
    if (tracks.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  } catch {
    res.json({ tracks: [], category, source: 'fallback' });
  }
});

// Live YouTube public playlist search
interface ApiPlaylistSummary {
  playlistId: string;
  title: string;
  author: string;
  trackCount: string;
  thumbnail: string;
  firstVideoId?: string;
}

app.get('/api/youtube/playlists', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const query = (rawQuery || 'best music playlist 2026').slice(0, 120);
  const rawLimit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 10;
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 20) : 10;

  const cacheKey = `playlists:${query.toLowerCase()}:${limit}`;
  const cached = getCached<{ playlists: ApiPlaylistSummary[]; source: 'youtube' }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    // sp=EgIQAw%253D%253D filters YouTube search results strictly to Playlists
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAw%253D%253D`;
    const resp = await fetch(url, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) throw new Error(`YouTube playlist search failed (${resp.status})`);
    const html = await resp.text();
    const data = extractYtInitialData(html);
    if (!data) throw new Error('Unable to parse playlist search payload');

    const playlists: ApiPlaylistSummary[] = [];
    const seen = new Set<string>();

    // Modern YouTube uses lockupViewModel for playlists, older uses playlistRenderer
    const legacyRenderers: Record<string, unknown>[] = [];
    collectObjectsByKey(data, 'playlistRenderer', legacyRenderers, limit * 2);

    for (const p of legacyRenderers) {
      const playlistId = typeof p.playlistId === 'string' ? p.playlistId : '';
      if (!PLAYLIST_ID_REGEX.test(playlistId) || seen.has(playlistId)) continue;
      const title = readText(p.title);
      if (!title) continue;
      const author = readText(p.longBylineText) || readText(p.shortBylineText) || 'YouTube';
      const trackCount = readText(p.videoCountText) || (typeof p.videoCount === 'string' ? `${p.videoCount} videos` : 'Playlist');
      const thumbArr = (p.thumbnails as Array<{ thumbnails?: Array<{ url?: string }> }> | undefined)?.[0]?.thumbnails;
      const rawThumb = Array.isArray(thumbArr) && thumbArr.length > 0 ? thumbArr[thumbArr.length - 1]?.url : undefined;
      const firstVideoId = typeof (p.navigationEndpoint as { watchEndpoint?: { videoId?: string } } | undefined)?.watchEndpoint?.videoId === 'string'
        ? (p.navigationEndpoint as { watchEndpoint?: { videoId?: string } }).watchEndpoint?.videoId
        : undefined;

      seen.add(playlistId);
      playlists.push({
        playlistId,
        title,
        author: author.replace(/\s*Â·\s*Playlist.*$/i, '').trim() || 'YouTube',
        trackCount,
        thumbnail: rawThumb ? sanitizeThumb(rawThumb, firstVideoId || '') : firstVideoId ? `https://i.ytimg.com/vi/${firstVideoId}/hqdefault.jpg` : '',
        firstVideoId: firstVideoId && VIDEO_ID_REGEX.test(firstVideoId) ? firstVideoId : undefined,
      });
      if (playlists.length >= limit) break;
    }

    // Parse newer lockupViewModel playlist cards if legacy list is small
    if (playlists.length < limit) {
      const lockups: Record<string, unknown>[] = [];
      collectObjectsByKey(data, 'lockupViewModel', lockups, limit * 3);
      for (const l of lockups) {
        const contentType = typeof l.contentType === 'string' ? l.contentType : '';
        if (contentType && !contentType.includes('PLAYLIST')) continue;
        const playlistId = typeof l.contentId === 'string' ? l.contentId : '';
        if (!PLAYLIST_ID_REGEX.test(playlistId) || seen.has(playlistId)) continue;

        const meta = (l.metadata as Record<string, unknown> | undefined)?.lockupMetadataViewModel as Record<string, unknown> | undefined;
        const title = typeof (meta?.title as { content?: string } | undefined)?.content === 'string'
          ? (meta?.title as { content: string }).content
          : '';
        if (!title) continue;

        // Grab author & count text safely from metadata rows
        const metaRows = ((meta?.metadata as Record<string, unknown> | undefined)?.contentMetadataViewModel as Record<string, unknown> | undefined)?.metadataRows;
        let author = 'YouTube';
        if (Array.isArray(metaRows) && metaRows[0]) {
          const parts = (metaRows[0] as { metadataParts?: Array<{ text?: { content?: string } }> }).metadataParts;
          const first = parts?.[0]?.text?.content;
          if (typeof first === 'string' && first.trim()) author = first.trim();
        }

        // Pull thumbnail image from nested collectionThumbnailViewModel
        let rawThumb: string | undefined;
        const thumbStr = JSON.stringify(l.contentImage || '');
        const thumbMatch = thumbStr.match(/https:\/\/i\.ytimg\.com\/vi\/([a-zA-Z0-9_-]{11})\/[a-zA-Z0-9_]+\.jpg/);
        let firstVideoId: string | undefined;
        if (thumbMatch) {
          firstVideoId = thumbMatch[1];
          rawThumb = `https://i.ytimg.com/vi/${firstVideoId}/hqdefault.jpg`;
        }

        // Count badge text
        const countMatch = thumbStr.match(/"text":"([^"]*?(?:video|track|lesson)s?)"/i);
        const trackCount = countMatch ? countMatch[1] : 'Playlist';

        seen.add(playlistId);
        playlists.push({
          playlistId,
          title,
          author,
          trackCount,
          thumbnail: rawThumb ? sanitizeThumb(rawThumb, firstVideoId || '') : '',
          firstVideoId,
        });
        if (playlists.length >= limit) break;
      }
    }

    const payload = { playlists: playlists.filter((p) => p.thumbnail || p.firstVideoId), source: 'youtube' as const };
    if (payload.playlists.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  } catch {
    res.json({ playlists: [], source: 'fallback' });
  }
});

// Live YouTube search autocomplete suggestions
app.get('/api/youtube/suggestions', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery || rawQuery.length < 2) {
    res.json({ suggestions: [] });
    return;
  }
  const query = rawQuery.slice(0, 80);
  const cacheKey = `suggest:${query.toLowerCase()}`;
  const cached = getCached<{ suggestions: string[] }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': YT_HEADERS['User-Agent'] },
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) throw new Error('Suggest request failed');
    const parsed = (await resp.json()) as unknown;
    const rawList = Array.isArray(parsed) && Array.isArray(parsed[1]) ? parsed[1] : [];
    const suggestions = rawList
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((s) => s.trim().slice(0, 100))
      .slice(0, 7);

    const payload = { suggestions };
    setCached(cacheKey, payload);
    res.json(payload);
  } catch {
    res.json({ suggestions: [] });
  }
});

// Smart auto-play radio lookup for continuous music playback
app.get('/api/youtube/related', async (req: Request, res: Response) => {
  const excludeId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 60) : '';
  const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 60) : '';

  const seedQuery = [artist, title && artist ? 'similar music' : title, 'audio'].filter(Boolean).join(' ').trim() || 'chill electronic music audio';
  const cacheKey = `related:${seedQuery.toLowerCase()}`;

  try {
    let tracks = getCached<ApiTrack[]>(cacheKey);
    if (!tracks) {
      tracks = await fetchYouTubeSearch(seedQuery, 12);
      if (tracks.length > 0) setCached(cacheKey, tracks);
    }
    const filtered = tracks.filter((t) => t.id !== excludeId && t.durationSeconds >= 60 && t.durationSeconds <= 900);
    res.json({ tracks: filtered.length > 0 ? filtered : tracks.filter((t) => t.id !== excludeId), source: 'youtube' });
  } catch {
    res.json({ tracks: [], source: 'fallback' });
  }
});

// Parse standard LRC synced lyric lines like "[01:23.45] Some lyric line"
interface LyricLine {
  time: number;
  text: string;
}

function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const lineRx = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/;
  for (const raw of lrc.split(/\r?\n/)) {
    const m = raw.trim().match(lineRx);
    if (!m) continue;
    const mins = Number.parseInt(m[1], 10);
    const secs = Number.parseInt(m[2], 10);
    const fracRaw = m[3] || '0';
    const frac = Number.parseInt(fracRaw.padEnd(3, '0').slice(0, 3), 10) / 1000;
    const text = m[4].trim();
    if (!text) continue;
    lines.push({ time: mins * 60 + secs + frac, text });
  }
  return lines.sort((a, b) => a.time - b.time);
}

// Live synced lyrics lookup via LRCLIB (free, no key required)
app.get('/api/lyrics', async (req: Request, res: Response) => {
  const rawTitle = typeof req.query.title === 'string' ? req.query.title.trim() : '';
  const rawArtist = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
  const rawDuration = typeof req.query.duration === 'string' ? Number.parseFloat(req.query.duration) : 0;

  if (!rawTitle) {
    res.json({ synced: [], plain: '', instrumental: false, source: 'none' });
    return;
  }

  const title = rawTitle.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s*\[[^\]]*\]\s*/g, ' ').trim().slice(0, 100);
  const artist = rawArtist.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim().slice(0, 80);
  const cacheKey = `lyrics:${artist.toLowerCase()}:${title.toLowerCase()}`;

  interface LyricsPayload {
    synced: LyricLine[];
    plain: string;
    instrumental: boolean;
    source: 'lrclib' | 'none';
  }

  const cached = getCached<LyricsPayload>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    let match: { syncedLyrics?: string; plainLyrics?: string; instrumental?: boolean } | null = null;

    // 1. Exact lookup when artist & title are known
    if (artist && !/^youtube/i.test(artist)) {
      const params = new URLSearchParams({
        track_name: title,
        artist_name: artist,
      });
      if (Number.isFinite(rawDuration) && rawDuration > 15 && rawDuration < 1200) {
        params.set('duration', String(Math.round(rawDuration)));
      }
      const getResp = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
        headers: { 'User-Agent': 'ZloopMusicPlayer/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (getResp.ok) {
        match = (await getResp.json()) as { syncedLyrics?: string; plainLyrics?: string; instrumental?: boolean };
      }
    }

    // 2. Fallback to fuzzy search
    if (!match || (!match.syncedLyrics && !match.plainLyrics && !match.instrumental)) {
      const q = [artist && !/^youtube/i.test(artist) ? artist : '', title].filter(Boolean).join(' ').trim();
      const searchResp = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, {
        headers: { 'User-Agent': 'ZloopMusicPlayer/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (searchResp.ok) {
        const list = (await searchResp.json()) as Array<{
          syncedLyrics?: string;
          plainLyrics?: string;
          instrumental?: boolean;
          duration?: number;
        }>;
        if (Array.isArray(list) && list.length > 0) {
          // Prefer entries with synced lyrics and closest duration
          const sorted = [...list].sort((a, b) => {
            const syncScore = (b.syncedLyrics ? 1 : 0) - (a.syncedLyrics ? 1 : 0);
            if (syncScore !== 0) return syncScore;
            if (rawDuration > 0 && a.duration && b.duration) {
              return Math.abs(a.duration - rawDuration) - Math.abs(b.duration - rawDuration);
            }
            return 0;
          });
          match = sorted[0];
        }
      }
    }

    if (match) {
      const synced = typeof match.syncedLyrics === 'string' ? parseLrc(match.syncedLyrics) : [];
      const plain = typeof match.plainLyrics === 'string' ? match.plainLyrics.trim() : '';
      const payload: LyricsPayload = {
        synced,
        plain,
        instrumental: Boolean(match.instrumental),
        source: synced.length > 0 || plain || match.instrumental ? 'lrclib' : 'none',
      };
      setCached(cacheKey, payload);
      res.json(payload);
      return;
    }

    const empty: LyricsPayload = { synced: [], plain: '', instrumental: false, source: 'none' };
    setCached(cacheKey, empty);
    res.json(empty);
  } catch {
    res.json({ synced: [], plain: '', instrumental: false, source: 'none' });
  }
});

// Artist / channel profile aggregation via live YouTube search
app.get('/api/youtube/artist', async (req: Request, res: Response) => {
  const rawName = typeof req.query.name === 'string' ? req.query.name.trim() : '';
  if (!rawName) {
    res.status(400).json({ error: 'Artist name is required' });
    return;
  }
  const name = rawName.slice(0, 80);
  const cacheKey = `artist:${name.toLowerCase()}`;
  const cached = getCached<{
    name: string;
    banner: string;
    tracks: ApiTrack[];
    playlists: ApiPlaylistSummary[];
    source: 'youtube';
  }>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const [tracks, playlistsRes] = await Promise.all([
      fetchYouTubeSearch(`${name} official audio songs`, 16),
      (async (): Promise<ApiPlaylistSummary[]> => {
        try {
          const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} playlist mix`)}&sp=EgIQAw%253D%253D`;
          const resp = await fetch(url, {
            headers: YT_HEADERS,
            signal: AbortSignal.timeout(7000),
          });
          if (!resp.ok) return [];
          const html = await resp.text();
          const data = extractYtInitialData(html);
          if (!data) return [];
          const out: ApiPlaylistSummary[] = [];
          const seen = new Set<string>();
          const lockups: Record<string, unknown>[] = [];
          collectObjectsByKey(data, 'lockupViewModel', lockups, 12);
          for (const l of lockups) {
            const ct = typeof l.contentType === 'string' ? l.contentType : '';
            if (ct && !ct.includes('PLAYLIST')) continue;
            const pid = typeof l.contentId === 'string' ? l.contentId : '';
            if (!PLAYLIST_ID_REGEX.test(pid) || seen.has(pid)) continue;
            const meta = (l.metadata as Record<string, unknown> | undefined)?.lockupMetadataViewModel as Record<string, unknown> | undefined;
            const title = typeof (meta?.title as { content?: string } | undefined)?.content === 'string'
              ? (meta?.title as { content: string }).content
              : '';
            if (!title) continue;
            const thumbStr = JSON.stringify(l.contentImage || '');
            const thumbMatch = thumbStr.match(/https:\/\/i\.ytimg\.com\/vi\/([a-zA-Z0-9_-]{11})\/[a-zA-Z0-9_]+\.jpg/);
            const firstVideoId = thumbMatch?.[1];
            if (!firstVideoId) continue;
            seen.add(pid);
            out.push({
              playlistId: pid,
              title,
              author: name,
              trackCount: 'Playlist',
              thumbnail: `https://i.ytimg.com/vi/${firstVideoId}/hqdefault.jpg`,
              firstVideoId,
            });
            if (out.length >= 6) break;
          }
          return out;
        } catch {
          return [];
        }
      })(),
    ]);

    const payload = {
      name,
      banner: tracks[0]?.thumbnail || playlistsRes[0]?.thumbnail || '',
      tracks,
      playlists: playlistsRes,
      source: 'youtube' as const,
    };
    if (tracks.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  } catch {
    res.json({ name, banner: '', tracks: [], playlists: [], source: 'fallback' });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: disableHmr
        ? [
            {
              name: 'disable-hmr-ws-client',
              enforce: 'post',
              transform(code, id) {
                if (id.includes('vite/dist/client/client.mjs')) {
                  return {
                    code: code.replace(
                      'transport.connect(createHMRHandler(handleMessage));',
                      '/* WebSocket HMR disabled in preview environment */',
                    ),
                    map: null,
                  };
                }
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        ...(disableHmr
          ? { hmr: false, ws: false, watch: null }
          : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Zloop server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;

