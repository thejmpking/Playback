import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CURATED_TRACKS } from '../data/catalog';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Playlist, RepeatMode, SleepTimerOption, Track } from '../types/music';
import { cleanTrackMetadata, extractYouTubePlaylistId, extractYouTubeVideoId, formatTime } from '../utils/youtube';

interface YTPlayerInstance {
  loadVideoById: (options: string | { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (options: string | { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVolume: () => number;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  getPlayerState: () => number;
  getVideoData?: () => { video_id?: string; title?: string; author?: string };
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    config: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface PlayerSettings {
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoPlayRadio: boolean;
  playbackRate: number;
  backgroundPlay: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  tone?: 'neutral' | 'accent' | 'error';
}

interface PlayerContextValue {
  // Core playback state
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoPlayRadio: boolean;
  playbackRate: number;
  showVideo: boolean;
  isNowPlayingOpen: boolean;
  isQueueOpen: boolean;
  isAddModalOpen: boolean;
  sleepTimer: SleepTimerOption;
  sleepSecondsLeft: number | null;
  isRadioLoading: boolean;
  apiReady: boolean;
  backgroundPlay: boolean;

  // Library & history
  playlists: Playlist[];
  likedTracks: Track[];
  history: Track[];
  recentSearches: string[];
  requestedArtist: { name: string; seq: number } | null;
  toast: ToastMessage | null;

  // Anchor ref for seamless persistent YouTube video iframe placement
  setVideoAnchor: (el: HTMLElement | null) => void;
  videoAnchorRect: DOMRect | null;

  // Playback actions
  playTrack: (track: Track, newQueue?: Track[], startIndex?: number) => void;
  playFromQueue: (index: number) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  seekRelative: (delta: number) => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleAutoPlayRadio: () => void;
  setPlaybackRate: (rate: number) => void;
  toggleBackgroundPlay: () => void;
  setShowVideo: (show: boolean | ((prev: boolean) => boolean)) => void;
  setIsNowPlayingOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsQueueOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsAddModalOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setSleepTimer: (minutes: SleepTimerOption) => void;

  // Queue actions
  addToQueue: (track: Track, playNext?: boolean) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;

  // YouTube smart link resolver
  playOrImportYouTubeInput: (rawInput: string) => Promise<{ ok: boolean; type?: 'video' | 'playlist'; message: string }>;

  // Library actions
  isLiked: (trackId: string) => boolean;
  toggleLike: (track: Track) => void;
  createPlaylist: (name: string, description?: string, initialTracks?: Track[]) => Playlist;
  renamePlaylist: (id: string, name: string, description?: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  clearHistory: () => void;
  shareTrack: (track: Track) => void;
  openArtist: (artistName: string) => void;
  showToast: (text: string, tone?: 'neutral' | 'accent' | 'error') => void;
}

interface PlaybackProgressValue {
  currentTime: number;
  duration: number;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
const PlaybackProgressContext = createContext<PlaybackProgressValue>({ currentTime: 0, duration: 0 });

const DEFAULT_SETTINGS: PlayerSettings = {
  volume: 85,
  muted: false,
  shuffle: false,
  repeatMode: 'off',
  autoPlayRadio: true,
  playbackRate: 1,
  backgroundPlay: true,
};

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previous) previous();
      if (window.YT) resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useLocalStorage<PlayerSettings>('cadence_settings_v1', DEFAULT_SETTINGS);
  const [playlists, setPlaylists] = useLocalStorage<Playlist[]>('cadence_playlists_v1', []);
  const [likedTracks, setLikedTracks] = useLocalStorage<Track[]>('cadence_liked_v1', []);
  const [history, setHistory] = useLocalStorage<Track[]>('cadence_history_v1', []);
  const [recentSearches, setRecentSearches] = useLocalStorage<string[]>('cadence_recent_searches_v1', []);
  const [requestedArtist, setRequestedArtist] = useState<{ name: string; seq: number } | null>(null);
  const [savedSession, setSavedSession] = useLocalStorage<{ queue: Track[]; index: number } | null>(
    'cadence_last_session_v1',
    null,
  );

  const [queue, setQueue] = useState<Track[]>(() =>
    savedSession && savedSession.queue.length > 0 ? savedSession.queue : CURATED_TRACKS.slice(0, 6),
  );
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (savedSession && savedSession.queue.length > 0) {
      return Math.min(Math.max(savedSession.index, 0), savedSession.queue.length - 1);
    }
    return 0;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sleepTimer, setSleepTimerState] = useState<SleepTimerOption>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [isRadioLoading, setIsRadioLoading] = useState(false);
  const [apiReady, setApiReady] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [videoAnchor, setVideoAnchorState] = useState<HTMLElement | null>(null);
  const [videoAnchorRect, setVideoAnchorRect] = useState<DOMRect | null>(null);

  const playerRef = useRef<YTPlayerInstance | null>(null);
  const pendingLoadRef = useRef<{ videoId: string; autoPlay: boolean } | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const failedIdsRef = useRef<Set<string>>(new Set());
  const shouldKeepPlayingRef = useRef(false);
  const backgroundResumeTimerRef = useRef<number | null>(null);

  // Keep fresh refs for callbacks fired by YouTube IFrame API
  const queueRef = useRef(queue);
  const indexRef = useRef(currentIndex);
  const settingsRef = useRef(settings);
  const sleepTimerRef = useRef(sleepTimer);
  const historyRef = useRef(history);
  const currentTimeRef = useRef(currentTime);
  const durationRef = useRef(duration);

  queueRef.current = queue;
  indexRef.current = currentIndex;
  settingsRef.current = settings;
  sleepTimerRef.current = sleepTimer;
  historyRef.current = history;
  currentTimeRef.current = currentTime;
  durationRef.current = duration;

  const currentTrack = queue[currentIndex] || null;
  const currentTrackRef = useRef<Track | null>(currentTrack);
  currentTrackRef.current = currentTrack;

  const showToast = useCallback((text: string, tone: 'neutral' | 'accent' | 'error' = 'neutral') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setToast({ id, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  // Persist compact session snapshot when queue or index changes
  useEffect(() => {
    if (queue.length > 0) {
      setSavedSession({ queue: queue.slice(0, 60), index: Math.min(currentIndex, queue.length - 1) });
    }
  }, [queue, currentIndex, setSavedSession]);

  // Measure the visible video anchor element for seamless iframe docking
  const setVideoAnchor = useCallback((el: HTMLElement | null) => {
    setVideoAnchorState(el);
  }, []);

  useEffect(() => {
    if (!videoAnchor) {
      setVideoAnchorRect(null);
      return;
    }
    const update = () => {
      const rect = videoAnchor.getBoundingClientRect();
      setVideoAnchorRect(rect.width > 10 && rect.height > 10 ? rect : null);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(videoAnchor);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [videoAnchor]);

  const recordHistory = useCallback(
    (track: Track) => {
      setHistory((prev) => {
        const filtered = prev.filter((t) => t.id !== track.id);
        return [{ ...track, addedAt: Date.now() }, ...filtered].slice(0, 50);
      });
    },
    [setHistory],
  );

  const loadVideoInPlayer = useCallback((track: Track, autoPlay: boolean) => {
    setCurrentTime(0);
    setDuration(track.durationSeconds || 0);
    shouldKeepPlayingRef.current = autoPlay;
    const player = playerRef.current;
    if (!player) {
      pendingLoadRef.current = { videoId: track.id, autoPlay };
      return;
    }
    try {
      if (autoPlay) {
        setIsBuffering(true);
        player.loadVideoById({ videoId: track.id, startSeconds: 0 });
      } else {
        player.cueVideoById({ videoId: track.id, startSeconds: 0 });
      }
      player.setPlaybackRate(settingsRef.current.playbackRate);
      if (settingsRef.current.muted) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(settingsRef.current.volume);
      }
    } catch {
      pendingLoadRef.current = { videoId: track.id, autoPlay };
    }
  }, []);

  // Automatically fetch related music videos when reaching end of queue
  const fetchAndPlayRelated = useCallback(
    async (seedTrack: Track | null) => {
      setIsRadioLoading(true);
      try {
        const params = new URLSearchParams();
        if (seedTrack) {
          params.set('id', seedTrack.id);
          params.set('artist', seedTrack.artist);
          params.set('title', seedTrack.title);
        }
        const resp = await fetch(`/api/youtube/related?${params.toString()}`);
        const json = (await resp.json()) as { tracks?: Track[] };
        const existingIds = new Set([
          ...queueRef.current.map((t) => t.id),
          ...historyRef.current.slice(0, 12).map((t) => t.id),
          ...failedIdsRef.current,
        ]);
        const fresh = (json.tracks || []).filter((t) => !existingIds.has(t.id));

        if (fresh.length > 0) {
          const nextIdx = queueRef.current.length;
          setQueue((prev) => [...prev, ...fresh.slice(0, 5)]);
          setCurrentIndex(nextIdx);
          recordHistory(fresh[0]);
          loadVideoInPlayer(fresh[0], true);
          showToast(`Auto-playing similar music: ${fresh[0].title}`, 'accent');
          return true;
        }
      } catch {
        // fall through to curated fallback
      } finally {
        setIsRadioLoading(false);
      }

      // Curated fallback so continuous music playback never stalls
      const existing = new Set([...queueRef.current.map((t) => t.id), ...failedIdsRef.current]);
      const fallbackPool = CURATED_TRACKS.filter((t) => !existing.has(t.id));
      const pick = fallbackPool[0] || CURATED_TRACKS.find((t) => t.id !== seedTrack?.id && !failedIdsRef.current.has(t.id));
      if (pick) {
        const nextIdx = queueRef.current.length;
        setQueue((prev) => [...prev, pick]);
        setCurrentIndex(nextIdx);
        recordHistory(pick);
        loadVideoInPlayer(pick, true);
        showToast(`Auto-playing: ${pick.title}`);
        return true;
      }
      return false;
    },
    [loadVideoInPlayer, recordHistory, showToast],
  );

  const advanceNextRef = useRef<(fromEnded?: boolean) => void>(() => {});

  advanceNextRef.current = (fromEnded = false) => {
    const q = queueRef.current;
    const idx = indexRef.current;
    const { repeatMode, shuffle, autoPlayRadio } = settingsRef.current;

    if (fromEnded && sleepTimerRef.current === -1) {
      setSleepTimerState(0);
      setSleepSecondsLeft(null);
      playerRef.current?.pauseVideo();
      setIsPlaying(false);
      showToast('Sleep timer paused playback at end of track.');
      return;
    }

    if (fromEnded && repeatMode === 'one' && q[idx]) {
      playerRef.current?.seekTo(0, true);
      playerRef.current?.playVideo();
      return;
    }

    if (q.length === 0) return;

    if (shuffle && q.length > 1) {
      let nextIdx = idx;
      for (let attempt = 0; attempt < 6; attempt++) {
        const cand = Math.floor(Math.random() * q.length);
        if (cand !== idx && !failedIdsRef.current.has(q[cand].id)) {
          nextIdx = cand;
          break;
        }
      }
      if (nextIdx !== idx) {
        setCurrentIndex(nextIdx);
        recordHistory(q[nextIdx]);
        loadVideoInPlayer(q[nextIdx], true);
        return;
      }
    }

    if (idx + 1 < q.length) {
      const nextIdx = idx + 1;
      setCurrentIndex(nextIdx);
      recordHistory(q[nextIdx]);
      loadVideoInPlayer(q[nextIdx], true);
      return;
    }

    if (repeatMode === 'all') {
      setCurrentIndex(0);
      recordHistory(q[0]);
      loadVideoInPlayer(q[0], true);
      return;
    }

    if (autoPlayRadio) {
      void fetchAndPlayRelated(q[idx] || null);
      return;
    }

    setIsPlaying(false);
  };

  // Initialize single persistent YouTube IFrame player instance
  useEffect(() => {
    let cancelled = false;

    void loadYouTubeIframeAPI().then((YT) => {
      if (cancelled || playerRef.current) return;
      const mountEl = document.getElementById('zloop-yt-player');
      if (!mountEl) return;

      const initialTrack = queueRef.current[indexRef.current];
      const player = new YT.Player(mountEl, {
        width: '100%',
        height: '100%',
        videoId: initialTrack?.id || CURATED_TRACKS[0].id,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          enablejsapi: 1,
          fs: 1,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1, // Crucial for mobile inline playback
          rel: 0,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            playerRef.current = e.target;
            setApiReady(true);
            e.target.setVolume(settingsRef.current.volume);
            if (settingsRef.current.muted) e.target.mute();
            e.target.setPlaybackRate(settingsRef.current.playbackRate);

            if (pendingLoadRef.current) {
              const { videoId, autoPlay } = pendingLoadRef.current;
              pendingLoadRef.current = null;
              if (autoPlay) {
                e.target.loadVideoById({ videoId, startSeconds: 0 });
              } else {
                e.target.cueVideoById({ videoId, startSeconds: 0 });
              }
            }
          },
          onStateChange: (e) => {
            if (cancelled) return;
            const state = e.data;
            if (state === YT.PlayerState.PLAYING) {
              consecutiveErrorsRef.current = 0;
              shouldKeepPlayingRef.current = true;
              setIsPlaying(true);
              setIsBuffering(false);
              const d = e.target.getDuration?.() || 0;
              if (d > 0) {
                setDuration(d);
                // Sync duration onto current track if it was unknown (e.g., pasted URL)
                const active = currentTrackRef.current;
                if (active && active.durationSeconds === 0) {
                  const formatted = formatTime(d);
                  setQueue((prev) =>
                    prev.map((t) => (t.id === active.id ? { ...t, duration: formatted, durationSeconds: Math.floor(d) } : t)),
                  );
                }
              }
              // Enrich generic title if YouTube API knows the real title
              const vd = e.target.getVideoData?.();
              const active = currentTrackRef.current;
              if (vd?.title && active && active.title.startsWith('YouTube Track (')) {
                const { title, artist } = cleanTrackMetadata(vd.title, vd.author || active.artist);
                setQueue((prev) =>
                  prev.map((t) => (t.id === active.id ? { ...t, title, artist, rawTitle: vd.title } : t)),
                );
              }
            } else if (state === YT.PlayerState.PAUSED) {
              setIsBuffering(false);
              if (shouldKeepPlayingRef.current && settingsRef.current.backgroundPlay && document.visibilityState !== 'visible') {
                window.setTimeout(() => {
                  try {
                    if (shouldKeepPlayingRef.current && settingsRef.current.backgroundPlay && document.visibilityState !== 'visible') {
                      playerRef.current?.playVideo();
                    }
                  } catch {
                    // ignore background resume errors
                  }
                }, 250);
                return;
              }
              setIsPlaying(false);
            } else if (state === YT.PlayerState.BUFFERING) {
              setIsBuffering(true);
            } else if (state === YT.PlayerState.ENDED) {
              setIsBuffering(false);
              advanceNextRef.current(true);
            }
          },
          onError: () => {
            if (cancelled) return;
            const failed = currentTrackRef.current;
            if (failed) failedIdsRef.current.add(failed.id);
            setIsBuffering(false);
            consecutiveErrorsRef.current += 1;
            if (consecutiveErrorsRef.current <= 4) {
              showToast('Video blocked for embedded playback — skipping to next', 'error');
              advanceNextRef.current(false);
            } else {
              setIsPlaying(false);
              consecutiveErrorsRef.current = 0;
              showToast('Playback stopped: unable to load stream. Try another track.', 'error');
            }
          },
        },
      });
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // Smooth progress polling while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const t = player.getCurrentTime?.() || 0;
        const d = player.getDuration?.() || 0;
        setCurrentTime(t);
        if (d > 0) setDuration(d);
      } catch {
        // player not ready
      }
    }, 350);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  // Keep playback alive when app is backgrounded / screen is off (PWA/mobile best-effort)
  useEffect(() => {
    const clearResumeTimer = () => {
      if (backgroundResumeTimerRef.current !== null) {
        window.clearInterval(backgroundResumeTimerRef.current);
        backgroundResumeTimerRef.current = null;
      }
    };

    const tryResume = () => {
      if (!shouldKeepPlayingRef.current || !settingsRef.current.backgroundPlay) return;
      const player = playerRef.current;
      if (!player) return;
      try {
        const state = player.getPlayerState?.();
        if (state !== 1 && state !== 3) {
          player.playVideo();
        }
      } catch {
        // ignore resume errors
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (isPlaying) shouldKeepPlayingRef.current = true;
        if (shouldKeepPlayingRef.current && settingsRef.current.backgroundPlay) {
          clearResumeTimer();
          tryResume();
          backgroundResumeTimerRef.current = window.setInterval(tryResume, 4000);
        }
      } else {
        clearResumeTimer();
        if (shouldKeepPlayingRef.current) tryResume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearResumeTimer();
    };
  }, [isPlaying]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepTimer <= 0) {
      if (sleepTimer === 0) setSleepSecondsLeft(null);
      return;
    }
    const id = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          shouldKeepPlayingRef.current = false;
          playerRef.current?.pauseVideo();
          setIsPlaying(false);
          setSleepTimerState(0);
          showToast('Sleep timer ended — playback paused.');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimer, showToast]);

  // OS Media Session API integration (lock screen, AirPods, media keys)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: 'Zloop',
        artwork: currentTrack.thumbnail
          ? [
              { src: currentTrack.thumbnail, sizes: '480x360', type: 'image/jpeg' },
            ]
          : [],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // ignore unsupported metadata
    }
  }, [currentTrack, isPlaying]);

  const playTrack = useCallback(
    (track: Track, newQueue?: Track[], startIndex?: number) => {
      consecutiveErrorsRef.current = 0;
      if (newQueue && newQueue.length > 0) {
        const idx = typeof startIndex === 'number' ? startIndex : Math.max(0, newQueue.findIndex((t) => t.id === track.id));
        setQueue(newQueue);
        setCurrentIndex(idx);
        recordHistory(track);
        loadVideoInPlayer(track, true);
        return;
      }

      const existingIdx = queueRef.current.findIndex((t) => t.id === track.id);
      if (existingIdx >= 0) {
        setCurrentIndex(existingIdx);
        recordHistory(track);
        loadVideoInPlayer(track, true);
      } else {
        const insertAt = Math.min(indexRef.current + 1, queueRef.current.length);
        const updated = [...queueRef.current];
        updated.splice(insertAt, 0, track);
        setQueue(updated);
        setCurrentIndex(insertAt);
        recordHistory(track);
        loadVideoInPlayer(track, true);
      }
    },
    [loadVideoInPlayer, recordHistory],
  );

  const playFromQueue = useCallback(
    (index: number) => {
      const target = queueRef.current[index];
      if (!target) return;
      consecutiveErrorsRef.current = 0;
      setCurrentIndex(index);
      recordHistory(target);
      loadVideoInPlayer(target, true);
    },
    [loadVideoInPlayer, recordHistory],
  );

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!currentTrackRef.current) return;
    if (!player) {
      shouldKeepPlayingRef.current = true;
      pendingLoadRef.current = { videoId: currentTrackRef.current.id, autoPlay: true };
      return;
    }
    try {
      const state = player.getPlayerState?.();
      if (state === 1 || state === 3) {
        shouldKeepPlayingRef.current = false;
        player.pauseVideo();
      } else {
        shouldKeepPlayingRef.current = true;
        player.playVideo();
      }
    } catch {
      loadVideoInPlayer(currentTrackRef.current, true);
    }
  }, [loadVideoInPlayer]);

  const nextTrack = useCallback(() => {
    advanceNextRef.current(false);
  }, []);

  const prevTrack = useCallback(() => {
    const player = playerRef.current;
    if (currentTimeRef.current > 4 && player) {
      player.seekTo(0, true);
      setCurrentTime(0);
      return;
    }
    const q = queueRef.current;
    if (q.length === 0) return;
    const prevIdx = indexRef.current > 0 ? indexRef.current - 1 : q.length - 1;
    setCurrentIndex(prevIdx);
    recordHistory(q[prevIdx]);
    loadVideoInPlayer(q[prevIdx], true);
  }, [loadVideoInPlayer, recordHistory]);

  const seekTo = useCallback((seconds: number) => {
    const dur = durationRef.current;
    const clamped = Math.max(0, Math.min(seconds, dur || seconds));
    setCurrentTime(clamped);
    try {
      playerRef.current?.seekTo(clamped, true);
    } catch {
      // ignore
    }
  }, []);

  const seekRelative = useCallback(
    (delta: number) => {
      seekTo((playerRef.current?.getCurrentTime?.() || currentTimeRef.current) + delta);
    },
    [seekTo],
  );

  // Bind Media Session action handlers
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => { shouldKeepPlayingRef.current = true; playerRef.current?.playVideo(); }],
      ['pause', () => { shouldKeepPlayingRef.current = false; playerRef.current?.pauseVideo(); }],
      ['nexttrack', () => advanceNextRef.current(false)],
      ['previoustrack', () => prevTrack()],
      ['seekbackward', () => seekRelative(-10)],
      ['seekforward', () => seekRelative(10)],
      ['seekto', (details) => { if (typeof details.seekTime === 'number') seekTo(details.seekTime); }],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // unsupported action
      }
    }
  }, [prevTrack, seekRelative, seekTo]);

  const setVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      setSettings((prev) => ({ ...prev, volume: clamped, muted: clamped === 0 }));
      try {
        if (clamped === 0) {
          playerRef.current?.mute();
        } else {
          playerRef.current?.unMute();
          playerRef.current?.setVolume(clamped);
        }
      } catch {
        // ignore
      }
    },
    [setSettings],
  );

  const toggleMute = useCallback(() => {
    setSettings((prev) => {
      const nextMuted = !prev.muted;
      try {
        if (nextMuted) {
          playerRef.current?.mute();
        } else {
          playerRef.current?.unMute();
          playerRef.current?.setVolume(prev.volume > 0 ? prev.volume : 70);
        }
      } catch {
        // ignore
      }
      return { ...prev, muted: nextMuted };
    });
  }, [setSettings]);

  const toggleShuffle = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.shuffle;
      showToast(next ? 'Shuffle enabled' : 'Shuffle off');
      return { ...prev, shuffle: next };
    });
  }, [setSettings, showToast]);

  const cycleRepeat = useCallback(() => {
    setSettings((prev) => {
      const order: RepeatMode[] = ['off', 'all', 'one'];
      const next = order[(order.indexOf(prev.repeatMode) + 1) % order.length];
      const label = next === 'off' ? 'Repeat off' : next === 'all' ? 'Repeat queue' : 'Repeat track';
      showToast(label);
      return { ...prev, repeatMode: next };
    });
  }, [setSettings, showToast]);

  const toggleAutoPlayRadio = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.autoPlayRadio;
      showToast(next ? 'Auto-play similar tracks enabled' : 'Auto-play similar tracks off');
      return { ...prev, autoPlayRadio: next };
    });
  }, [setSettings, showToast]);

  const setPlaybackRate = useCallback(
    (rate: number) => {
      setSettings((prev) => ({ ...prev, playbackRate: rate }));
      try {
        playerRef.current?.setPlaybackRate(rate);
      } catch {
        // ignore
      }
      showToast(`Speed set to ${rate}×`);
    },
    [setSettings, showToast],
  );

  const toggleBackgroundPlay = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.backgroundPlay;
      showToast(next ? 'Background play enabled' : 'Background play off');
      return { ...prev, backgroundPlay: next };
    });
  }, [setSettings, showToast]);

  const setSleepTimer = useCallback(
    (minutes: SleepTimerOption) => {
      setSleepTimerState(minutes);
      if (minutes > 0) {
        setSleepSecondsLeft(minutes * 60);
        showToast(`Sleep timer set for ${minutes} minutes`);
      } else if (minutes === -1) {
        setSleepSecondsLeft(null);
        showToast('Will pause at end of current track');
      } else {
        setSleepSecondsLeft(null);
        showToast('Sleep timer cleared');
      }
    },
    [showToast],
  );

  const addToQueue = useCallback(
    (track: Track, playNext = false) => {
      setQueue((prev) => {
        const filtered = prev.filter((t, i) => !(t.id === track.id && i !== indexRef.current));
        if (playNext) {
          const insertAt = Math.min(indexRef.current + 1, filtered.length);
          filtered.splice(insertAt, 0, track);
          return filtered;
        }
        return [...filtered, track];
      });
      showToast(playNext ? `Playing next: ${track.title}` : `Added to queue: ${track.title}`);
    },
    [showToast],
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      if (index < indexRef.current) {
        setCurrentIndex((ci) => Math.max(0, ci - 1));
      } else if (index === indexRef.current) {
        const nextIdx = Math.min(index, next.length - 1);
        setCurrentIndex(nextIdx);
        loadVideoInPlayer(next[nextIdx], isPlaying);
      }
      return next;
    });
  }, [isPlaying, loadVideoInPlayer]);

  const moveQueueItem = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setQueue((prev) => {
      if (toIndex < 0 || toIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      if (fromIndex === indexRef.current) {
        setCurrentIndex(toIndex);
      } else if (fromIndex < indexRef.current && toIndex >= indexRef.current) {
        setCurrentIndex((ci) => ci - 1);
      } else if (fromIndex > indexRef.current && toIndex <= indexRef.current) {
        setCurrentIndex((ci) => ci + 1);
      }
      return copy;
    });
  }, []);

  const clearQueue = useCallback(() => {
    const active = currentTrackRef.current;
    if (!active) return;
    setQueue([active]);
    setCurrentIndex(0);
    showToast('Cleared upcoming tracks');
  }, [showToast]);

  // Library actions
  const isLiked = useCallback((trackId: string) => likedTracks.some((t) => t.id === trackId), [likedTracks]);

  const toggleLike = useCallback(
    (track: Track) => {
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast('Removed from Liked Tracks');
          return prev.filter((t) => t.id !== track.id);
        }
        showToast('Saved to Liked Tracks', 'accent');
        return [{ ...track, addedAt: Date.now() }, ...prev];
      });
    },
    [setLikedTracks, showToast],
  );

  const createPlaylist = useCallback(
    (name: string, description = '', initialTracks: Track[] = []): Playlist => {
      const playlist: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim().slice(0, 60) || 'Untitled Playlist',
        description: description.trim().slice(0, 160),
        coverUrl: initialTracks[0]?.thumbnail,
        tracks: initialTracks,
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [playlist, ...prev]);
      showToast(`Created playlist "${playlist.name}"`, 'accent');
      return playlist;
    },
    [setPlaylists, showToast],
  );

  const renamePlaylist = useCallback(
    (id: string, name: string, description?: string) => {
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                name: name.trim().slice(0, 60) || p.name,
                description: typeof description === 'string' ? description.trim().slice(0, 160) : p.description,
              }
            : p,
        ),
      );
      showToast('Playlist updated');
    },
    [setPlaylists, showToast],
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      showToast('Playlist deleted');
    },
    [setPlaylists, showToast],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.tracks.some((t) => t.id === track.id)) {
            showToast(`Already in "${p.name}"`);
            return p;
          }
          showToast(`Added to "${p.name}"`, 'accent');
          return {
            ...p,
            coverUrl: p.coverUrl || track.thumbnail,
            tracks: [...p.tracks, { ...track, addedAt: Date.now() }],
          };
        }),
      );
    },
    [setPlaylists, showToast],
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => (p.id === playlistId ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p)),
      );
      showToast('Removed track from playlist');
    },
    [setPlaylists, showToast],
  );

  // Resolve any pasted YouTube video URL, ID, or playlist URL and play/import automatically
  const playOrImportYouTubeInput = useCallback(
    async (rawInput: string): Promise<{ ok: boolean; type?: 'video' | 'playlist'; message: string }> => {
      const playlistId = extractYouTubePlaylistId(rawInput);
      const videoId = extractYouTubeVideoId(rawInput);

      // Prefer playlist import if user pasted a standalone playlist link (no explicit video ID)
      if (playlistId && !videoId) {
        try {
          const resp = await fetch(`/api/youtube/playlist?list=${encodeURIComponent(playlistId)}`);
          const json = (await resp.json()) as { title?: string; tracks?: Track[]; message?: string };
          if (json.tracks && json.tracks.length > 0) {
            const imported = createPlaylist(
              json.title || 'Imported YouTube Playlist',
              `Imported ${json.tracks.length} tracks from YouTube`,
              json.tracks.map((t) => ({ ...t, source: 'imported' as const })),
            );
            playTrack(imported.tracks[0], imported.tracks, 0);
            return {
              ok: true,
              type: 'playlist',
              message: `Imported "${imported.name}" (${imported.tracks.length} tracks) and started playing.`,
            };
          }
          return {
            ok: false,
            message: json.message || 'Could not load tracks from that playlist. Make sure it is public.',
          };
        } catch {
          return { ok: false, message: 'Unable to reach YouTube to import that playlist.' };
        }
      }

      if (videoId) {
        try {
          const resp = await fetch(`/api/youtube/info?id=${encodeURIComponent(videoId)}`);
          const json = (await resp.json()) as { track?: Track };
          const track: Track = json.track || {
            id: videoId,
            title: `YouTube Track (${videoId})`,
            artist: 'YouTube Audio',
            duration: '0:00',
            durationSeconds: 0,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            source: 'youtube',
          };
          playTrack(track);
          showToast(`Playing from YouTube: ${track.title}`, 'accent');
          return { ok: true, type: 'video', message: `Now playing "${track.title}"` };
        } catch {
          const fallback: Track = {
            id: videoId,
            title: `YouTube Track (${videoId})`,
            artist: 'YouTube Audio',
            duration: '0:00',
            durationSeconds: 0,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            source: 'youtube',
          };
          playTrack(fallback);
          return { ok: true, type: 'video', message: 'Started streaming video audio.' };
        }
      }

      return { ok: false, message: 'Paste a valid YouTube video URL, playlist URL, or 11-character video ID.' };
    },
    [createPlaylist, playTrack, showToast],
  );

  const addRecentSearch = useCallback(
    (query: string) => {
      const clean = query.trim().slice(0, 80);
      if (!clean) return;
      setRecentSearches((prev) => {
        const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
        return [clean, ...filtered].slice(0, 10);
      });
    },
    [setRecentSearches],
  );

  const removeRecentSearch = useCallback(
    (query: string) => {
      setRecentSearches((prev) => prev.filter((item) => item.toLowerCase() !== query.toLowerCase()));
    },
    [setRecentSearches],
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    showToast('Recent searches cleared');
  }, [setRecentSearches, showToast]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Listening history cleared');
  }, [setHistory, showToast]);

  const shareTrack = useCallback(
    (track: Track) => {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('track', track.id);
      const shareText = url.toString();
      if (navigator.share && /iphone|ipad|ipod|android/i.test(navigator.userAgent)) {
        navigator
          .share({ title: `${track.title} — ${track.artist}`, url: shareText })
          .catch(() => {
            // user cancelled native share
          });
        return;
      }
      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(shareText)
          .then(() => showToast('Shareable track link copied', 'accent'))
          .catch(() => showToast('Could not copy link', 'error'));
      } else {
        showToast('Share link ready in address bar', 'accent');
      }
    },
    [showToast],
  );

  const openArtist = useCallback((artistName: string) => {
    const clean = artistName.trim();
    if (!clean) return;
    setIsNowPlayingOpen(false);
    setRequestedArtist({ name: clean, seq: Date.now() });
  }, []);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (e.shiftKey) nextTrack();
          else seekRelative(10);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (e.shiftKey) prevTrack();
          else seekRelative(-10);
          break;
        case 'KeyM':
          toggleMute();
          break;
        case 'KeyL':
          if (currentTrackRef.current) toggleLike(currentTrackRef.current);
          break;
        case 'KeyV':
          setShowVideo((v) => !v);
          break;
        case 'KeyQ':
          setIsQueueOpen((q) => !q);
          break;
        case 'KeyS':
          toggleShuffle();
          break;
        case 'KeyR':
          cycleRepeat();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleRepeat, nextTrack, prevTrack, seekRelative, toggleLike, toggleMute, togglePlay, toggleShuffle]);

  const progressValue = useMemo<PlaybackProgressValue>(
    () => ({ currentTime, duration }),
    [currentTime, duration],
  );

  const playerValue = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      volume: settings.volume,
      isMuted: settings.muted,
      shuffle: settings.shuffle,
      repeatMode: settings.repeatMode,
      autoPlayRadio: settings.autoPlayRadio,
      playbackRate: settings.playbackRate,
      backgroundPlay: settings.backgroundPlay,
      showVideo,
      isNowPlayingOpen,
      isQueueOpen,
      isAddModalOpen,
      sleepTimer,
      sleepSecondsLeft,
      isRadioLoading,
      apiReady,
      playlists,
      likedTracks,
      history,
      recentSearches,
      requestedArtist,
      toast,
      setVideoAnchor,
      videoAnchorRect,
      playTrack,
      playFromQueue,
      togglePlay,
      nextTrack,
      prevTrack,
      seekTo,
      seekRelative,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleAutoPlayRadio,
      setPlaybackRate,
      toggleBackgroundPlay,
      setShowVideo,
      setIsNowPlayingOpen,
      setIsQueueOpen,
      setIsAddModalOpen,
      setSleepTimer,
      addToQueue,
      removeFromQueue,
      moveQueueItem,
      clearQueue,
      playOrImportYouTubeInput,
      isLiked,
      toggleLike,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      addRecentSearch,
      removeRecentSearch,
      clearRecentSearches,
      clearHistory,
      shareTrack,
      openArtist,
      showToast,
    }),
    [
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      settings,
      showVideo,
      isNowPlayingOpen,
      isQueueOpen,
      isAddModalOpen,
      sleepTimer,
      sleepSecondsLeft,
      isRadioLoading,
      apiReady,
      playlists,
      likedTracks,
      history,
      recentSearches,
      requestedArtist,
      toast,
      setVideoAnchor,
      videoAnchorRect,
      playTrack,
      playFromQueue,
      togglePlay,
      nextTrack,
      prevTrack,
      seekTo,
      seekRelative,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleAutoPlayRadio,
      setPlaybackRate,
      setSleepTimer,
      addToQueue,
      removeFromQueue,
      moveQueueItem,
      clearQueue,
      playOrImportYouTubeInput,
      isLiked,
      toggleLike,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      addRecentSearch,
      removeRecentSearch,
      clearRecentSearches,
      clearHistory,
      shareTrack,
      openArtist,
      showToast,
    ],
  );

  return (
    <PlayerContext.Provider value={playerValue}>
      <PlaybackProgressContext.Provider value={progressValue}>
        {children}
      </PlaybackProgressContext.Provider>
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}

export function usePlaybackProgress(): PlaybackProgressValue {
  return useContext(PlaybackProgressContext);
}
