export interface Track {
  id: string; // YouTube 11-char videoId
  title: string; // Cleaned track title
  rawTitle?: string; // Original YouTube title
  artist: string; // Cleaned artist or channel name
  duration: string; // Formatted e.g. "3:42"
  durationSeconds: number;
  thumbnail: string;
  views?: string;
  addedAt?: number;
  source?: 'curated' | 'youtube' | 'imported';
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverUrl?: string;
  tracks: Track[];
  createdAt: number;
  isSystem?: boolean;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type ViewTab = 'home' | 'search' | 'library' | 'playlist' | 'artist';
export type SleepTimerOption = 0 | 15 | 30 | 45 | 60 | -1; // -1 = end of current track

export interface SearchResponse {
  tracks: Track[];
  source: 'youtube' | 'fallback';
  message?: string;
}

export interface PlaylistImportResponse {
  playlistId: string;
  title: string;
  author: string;
  tracks: Track[];
  source: 'youtube' | 'fallback';
  message?: string;
}

export interface YouTubePlaylistSummary {
  playlistId: string;
  title: string;
  author: string;
  trackCount: string;
  thumbnail: string;
  firstVideoId?: string;
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface LyricsResponse {
  synced: LyricLine[];
  plain: string;
  instrumental: boolean;
  source: 'lrclib' | 'none';
}

export interface ArtistProfileResponse {
  name: string;
  banner: string;
  tracks: Track[];
  playlists: YouTubePlaylistSummary[];
  source: 'youtube' | 'fallback';
}
