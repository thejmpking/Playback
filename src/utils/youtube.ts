export const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
export const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;

/**
 * Extracts a YouTube video ID from a URL or raw 11-character ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (VIDEO_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    return seg && VIDEO_ID_REGEX.test(seg) ? seg : null;
  }

  if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = parsed.searchParams.get('v');
    if (vParam && VIDEO_ID_REGEX.test(vParam)) return vParam;

    const parts = parsed.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v') && parts[1]) {
      return VIDEO_ID_REGEX.test(parts[1]) ? parts[1] : null;
    }
  }

  return null;
}

/**
 * Extracts a YouTube playlist ID from a URL if present.
 */
export function extractYouTubePlaylistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '');
    if (host !== 'youtube.com' && host !== 'music.youtube.com' && host !== 'youtu.be') {
      return null;
    }
    const listParam = parsed.searchParams.get('list');
    if (listParam && PLAYLIST_ID_REGEX.test(listParam) && !listParam.startsWith('RD')) {
      return listParam;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Parses raw YouTube video titles into clean artist + track title metadata.
 */
export function cleanTrackMetadata(rawTitle: string, channelName: string): { title: string; artist: string } {
  const noisePatterns = [
    /\s*\((official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|visualizer|hd|4k|hq|mv|audio|explicit|clean|remastered(\s*\d{4})?|full\s*album|prod\.?[^)]*)\)/gi,
    /\s*\[(official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|visualizer|hd|4k|hq|mv|audio|explicit|clean|remastered(\s*\d{4})?|prod\.?[^\]]*)\]/gi,
    /\s*\|\s*(official\s*(music\s*)?video|official\s*audio|colors|npr music.*|tiny desk.*)/gi,
    /\s*【[^】]*】/g,
  ];

  let cleaned = rawTitle.trim();
  for (const rx of noisePatterns) {
    cleaned = cleaned.replace(rx, '');
  }
  cleaned = cleaned.replace(/\s+/g, ' ').replace(/\s*[-–—|]+\s*$/, '').trim();

  const cleanChannel = channelName
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s*Official$/i, '')
    .trim() || 'YouTube Audio';

  // Split "Artist - Title" if present
  const splitMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (splitMatch && splitMatch[1].length <= 48 && splitMatch[2].length >= 2) {
    return {
      artist: splitMatch[1].trim(),
      title: splitMatch[2].trim(),
    };
  }

  return {
    title: cleaned || rawTitle.trim(),
    artist: cleanChannel,
  };
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function parseDurationToSeconds(text: string): number {
  if (!text) return 0;
  const parts = text.trim().split(':').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

export function safeThumbnailUrl(url: string | undefined, videoId: string): string {
  if (url) {
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'i.ytimg.com' ||
          parsed.hostname === 'img.youtube.com' ||
          parsed.hostname.endsWith('.ggpht.com'))
      ) {
        return url;
      }
    } catch {
      // fall through to deterministic YouTube thumbnail
    }
  }
  if (VIDEO_ID_REGEX.test(videoId)) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  return '';
}

export function looksLikeYouTubeInput(input: string): boolean {
  const t = input.trim();
  if (extractYouTubeVideoId(t) || extractYouTubePlaylistId(t)) return true;
  return /(?:youtube\.com|youtu\.be|music\.youtube\.com)/i.test(t);
}
