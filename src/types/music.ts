export interface Track {
  id: string; // video id
  title: string; // Cleaned track title
  rawTitle?: string; // Original source title
  artist: string; // Cleaned artist or channel name
  duration: string; // Formatted e.g. "3:42"
  durationSeconds: number;
  thumbnail: string;
  views?: string;
  addedAt?: number;
  source?: 'curated' | 'remote' | 'imported';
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
  source: 'remote' | 'fallback';
  message?: string;
}

export interface PlaylistImportResponse {
  playlistId: string;
  title: string;
  author: string;
  tracks: Track[];
  source: 'remote' | 'fallback';
  message?: string;
}

export interface PlaylistSummary {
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
  playlists: PlaylistSummary[];
  source: 'remote' | 'fallback';
}

