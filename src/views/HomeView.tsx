import { useCallback, useEffect, useMemo, useState } from 'react';
import { Headphones, Heart, Play, RefreshCw } from 'lucide-react';
import { CURATED_PLAYLISTS, CURATED_TRACKS, HERO_BANNER_IMAGE } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Playlist, Track, YouTubePlaylistSummary } from '../types/music';
import { Artwork } from '../components/Artwork';
import { EqualizerBars } from '../components/EqualizerBars';
import { TrackRow } from '../components/TrackRow';
import { IcerodeAd } from '../components/IcerodeAd';

interface HomeViewProps {
  onOpenPlaylist: (playlistId: string) => void;
  onQuickSearch: (label: string, query: string, tab?: 'tracks' | 'playlists') => void;
}

const TRENDING_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pop', label: 'Pop' },
  { id: 'hiphop', label: 'Hip-Hop' },
  { id: 'electronic', label: 'Electronic' },
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'southindian', label: 'South Indian' },
];

const SOUTH_INDIAN_TRACKS_QUERY = 'south indian tamil telugu malayalam kannada hit songs official audio';
const SOUTH_INDIAN_PLAYLISTS_QUERY = 'south indian tamil telugu hits playlist';

const SOUTH_INDIAN_CHIPS = [
  { label: 'Tamil Hits', query: 'tamil hit songs official audio' },
  { label: 'Telugu Hits', query: 'telugu hit songs official audio' },
  { label: 'Malayalam Hits', query: 'malayalam hit songs official audio' },
  { label: 'Kannada Hits', query: 'kannada hit songs official audio' },
];

const SUGGESTED_MIXES = [
  {
    id: 'mix-south',
    title: 'South Indian',
    subtitle: 'Tamil, Telugu & more',
    query: SOUTH_INDIAN_TRACKS_QUERY,
    gradient: 'from-[#D97706] via-[#7C2D12] to-[#1C0F0A]',
    accentText: 'SOUTH',
    cover: '',
  },
  {
    id: 'mix-rnb',
    title: 'R&B Mix',
    subtitle: 'Smooth vocals & grooves',
    query: 'r&b chill smooth vocals playlist audio',
    gradient: 'from-[#2D3140] via-[#1C1E26] to-[#111216]',
    accentText: 'R&B',
    cover: CURATED_PLAYLISTS[0].coverUrl,
  },
  {
    id: 'mix-lofi',
    title: 'Lo-Fi Mix',
    subtitle: 'Warm tape & study beats',
    query: 'lofi hip hop chill study beats',
    gradient: 'from-[#0E4A36] via-[#122620] to-[#0E1211]',
    accentText: 'LO-FI',
    cover: CURATED_PLAYLISTS[1].coverUrl,
  },
  {
    id: 'mix-synth',
    title: 'Synthwave',
    subtitle: 'Midnight electronic drives',
    query: 'synthwave retrowave electronic mix',
    gradient: 'from-[#183E5A] via-[#131D2B] to-[#0C0F14]',
    accentText: 'SYNTH',
    cover: CURATED_PLAYLISTS[3].coverUrl,
  },
  {
    id: 'mix-pop',
    title: 'Pop Mix',
    subtitle: 'Fresh hits & upbeat hooks',
    query: 'top pop music hits official audio',
    gradient: 'from-[#E85D3F] via-[#8F291A] to-[#230E0B]',
    accentText: 'POP',
    cover: '',
  },
  {
    id: 'mix-indie',
    title: 'Acoustic',
    subtitle: 'Guitar, piano & calm',
    query: 'indie acoustic folk chill songs',
    gradient: 'from-[#4E3B6B] via-[#241E30] to-[#100E14]',
    accentText: 'INDIE',
    cover: CURATED_PLAYLISTS[2].coverUrl,
  },
  {
    id: 'mix-house',
    title: 'Deep House',
    subtitle: 'Melodic energy & bass',
    query: 'deep house melodic electronic mix',
    gradient: 'from-[#1ED760]/70 via-[#124B30] to-[#0B1712]',
    accentText: 'HOUSE',
    cover: '',
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HomeView({ onOpenPlaylist, onQuickSearch }: HomeViewProps) {
  const { currentTrack, history, likedTracks, isPlaying, playTrack, togglePlay, isLiked, toggleLike, openArtist } =
    usePlayer();

  const greeting = useMemo(() => getGreeting(), []);

  // Live Trending Music state
  const [trendingCategory, setTrendingCategory] = useState('all');
  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  // Live YouTube Playlists state
  const [ytPlaylists, setYtPlaylists] = useState<YouTubePlaylistSummary[]>([]);
  const [playlistsLoading, setPlaylistsLoading] = useState(true);

  // South Indian song and playlist recommendations
  const [southIndianTracks, setSouthIndianTracks] = useState<Track[]>([]);
  const [southIndianPlaylists, setSouthIndianPlaylists] = useState<YouTubePlaylistSummary[]>([]);
  const [southIndianLoading, setSouthIndianLoading] = useState(true);

  // Automatic personalized suggestions based on active/recent/liked track
  const seedTrack = currentTrack || history[0] || likedTracks[0] || CURATED_TRACKS[3];
  const [autoSuggestions, setAutoSuggestions] = useState<Track[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  // Fetch Trending YouTube Music
  useEffect(() => {
    const ctrl = new AbortController();
    setTrendingLoading(true);
    fetch(`/api/youtube/trending?category=${encodeURIComponent(trendingCategory)}&limit=6`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((data: { tracks?: Track[] }) => {
        if (data.tracks && data.tracks.length > 0) {
          setTrendingTracks(data.tracks);
        } else {
          setTrendingTracks(CURATED_TRACKS.slice(3, 8));
        }
      })
      .catch(() => {
        setTrendingTracks(CURATED_TRACKS.slice(3, 8));
      })
      .finally(() => {
        setTrendingLoading(false);
      });
    return () => ctrl.abort();
  }, [trendingCategory]);

  // Fetch live public YouTube Music Playlists
  useEffect(() => {
    const ctrl = new AbortController();
    setPlaylistsLoading(true);
    fetch('/api/youtube/playlists?q=top+music+playlist+2026&limit=8', { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data: { playlists?: YouTubePlaylistSummary[] }) => {
        setYtPlaylists(data.playlists || []);
      })
      .catch(() => {
        setYtPlaylists([]);
      })
      .finally(() => {
        setPlaylistsLoading(false);
      });
    return () => ctrl.abort();
  }, []);

  // Fetch South Indian songs and playlists
  useEffect(() => {
    const ctrl = new AbortController();
    setSouthIndianLoading(true);
    const trackParams = new URLSearchParams({ q: SOUTH_INDIAN_TRACKS_QUERY, limit: '6' });
    const playlistParams = new URLSearchParams({ q: SOUTH_INDIAN_PLAYLISTS_QUERY, limit: '4' });

    Promise.all([
      fetch(`/api/youtube/search?${trackParams.toString()}`, { signal: ctrl.signal }).then((r) => r.json()),
      fetch(`/api/youtube/playlists?${playlistParams.toString()}`, { signal: ctrl.signal }).then((r) => r.json()),
    ])
      .then(([trackData, playlistData]: [ { tracks?: Track[] }, { playlists?: YouTubePlaylistSummary[] } ]) => {
        setSouthIndianTracks(trackData.tracks || []);
        setSouthIndianPlaylists(playlistData.playlists || []);
      })
      .catch(() => {
        setSouthIndianTracks([]);
        setSouthIndianPlaylists([]);
      })
      .finally(() => {
        setSouthIndianLoading(false);
      });

    return () => ctrl.abort();
  }, []);

  // Fetch automatic personalized recommendations from YouTube
  const fetchSuggestions = useCallback(async (seed: Track | null) => {
    if (!seed) return;
    setSuggestionsLoading(true);
    try {
      const params = new URLSearchParams({
        id: seed.id,
        artist: seed.artist,
        title: seed.title,
      });
      const resp = await fetch(`/api/youtube/related?${params.toString()}`);
      const data = (await resp.json()) as { tracks?: Track[] };
      if (data.tracks && data.tracks.length > 0) {
        setAutoSuggestions(data.tracks.slice(0, 6));
      } else {
        setAutoSuggestions(CURATED_TRACKS.filter((t) => t.id !== seed.id).slice(0, 6));
      }
    } catch {
      setAutoSuggestions(CURATED_TRACKS.filter((t) => t.id !== seed.id).slice(0, 6));
    } finally {
      setSuggestionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSuggestions(seedTrack);
  }, [seedTrack?.id, fetchSuggestions]);

  const dailyMix = CURATED_PLAYLISTS[1];
  const selectedAlbum = CURATED_PLAYLISTS[0];
  const visibleTrending = trendingTracks.length > 0 ? trendingTracks.slice(0, 5) : CURATED_TRACKS.slice(3, 8);
  const resumeItems = history.slice(0, 4);

  const vibrantCards: Array<{
    playlist: Playlist;
    bgClass: string;
    label: string;
    sublabel: string;
  }> = [
    {
      playlist: CURATED_PLAYLISTS[0],
      bgClass: 'bg-gradient-to-br from-[#FB9BB8] via-[#E986A7] to-[#B95276]',
      label: 'Midnight Mix',
      sublabel: 'Just relax and listen',
    },
    {
      playlist: CURATED_PLAYLISTS[3],
      bgClass: 'bg-gradient-to-br from-[#2CE36C] via-[#17B850] to-[#0B7B34]',
      label: 'Pulse Mix',
      sublabel: 'High-energy anthems',
    },
    {
      playlist: CURATED_PLAYLISTS[2],
      bgClass: 'bg-gradient-to-br from-[#C3B0EE] via-[#9882CE] to-[#65519E]',
      label: 'Acoustic Mix',
      sublabel: 'Warm daylight strings',
    },
  ];

  const handlePlayPlaylist = (e: React.MouseEvent, playlist: Playlist) => {
    e.stopPropagation();
    if (playlist.tracks.length > 0) {
      playTrack(playlist.tracks[0], playlist.tracks, 0);
    }
  };

  return (
    <div className="space-y-10 pb-10">
      {/* Editorial Greeting + Quick Resume Strip (shown when user has history) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {greeting}
            </h1>
            <p className="text-xs sm:text-[13px] text-[#8E929B] mt-0.5">
              Stream live YouTube music, mixes, and synced lyrics seamlessly
            </p>
          </div>
        </div>

        {resumeItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {resumeItems.map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <button
                  key={`resume-${track.id}`}
                  type="button"
                  onClick={() => (isCurrent ? togglePlay() : playTrack(track, history, idx))}
                  className={`group flex items-center gap-3 pr-3 rounded-xl overflow-hidden text-left cursor-pointer transition-all duration-200 ${
                    isCurrent
                      ? 'bg-[#1ED760]/[0.14] border border-[#1ED760]/45 shadow-[0_0_24px_rgba(30,215,96,0.16)]'
                      : 'surface-card-interactive'
                  }`}
                >
                  <div className="relative shrink-0">
                    <Artwork src={track.thumbnail} alt={track.title} className="w-12 h-12" rounded="rounded-none" />
                    {isCurrent && (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <EqualizerBars active={isPlaying} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 py-1.5">
                    <p
                      className={`text-[13px] font-semibold truncate ${
                        isCurrent ? 'text-[#1ED760]' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[#8E929B] truncate">{track.artist}</p>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#1ED760] text-[#060708] flex items-center justify-center shrink-0 opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all shadow-md">
                    <Play size={12} fill="currentColor" className="ml-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ROW 1: Playlist For You (Signature Vibrant Hero Row) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-white tracking-tight">
            Playlist For You
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
          {/* Wide Green Featured Daily Mix */}
          <div
            onClick={() => onOpenPlaylist(dailyMix.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenPlaylist(dailyMix.id);
              }
            }}
            role="button"
            tabIndex={0}
            className="group relative xl:col-span-5 min-h-[214px] sm:min-h-[236px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#23E066] via-[#17BE52] to-[#0A7E33] p-5 sm:p-6 flex flex-col justify-between cursor-pointer ring-1 ring-inset ring-white/25 shadow-[0_20px_50px_-22px_rgba(30,215,96,0.55)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <img
              src={HERO_BANNER_IMAGE}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-0 w-3/5 h-full object-cover opacity-35 mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105"
              style={{
                maskImage: 'linear-gradient(to left, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 100%)',
                WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 100%)',
              }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/28 via-transparent to-white/[0.06]" />

            <div className="relative z-10 max-w-[75%]">
              <p className="text-[10px] font-bold tracking-[0.14em] text-white/85 uppercase">Featured Mix</p>
              <p className="text-xs text-white/95 mt-1.5 line-clamp-2 leading-relaxed">
                Lofi Girl, Studio Analog, Quiet Room and similar YouTube streams
              </p>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-4 mt-4">
              <div>
                <h3 className="font-display text-3xl sm:text-[40px] font-bold text-white leading-none tracking-[-0.03em]">
                  Daily Mix 1
                </h3>
                <div className="flex items-center gap-2 text-xs text-white/90 mt-3">
                  <Heart size={13} fill="currentColor" className="text-white" />
                  <span className="font-mono-num">{dailyMix.tracks.length} YouTube mixes</span>
                  <span aria-hidden="true" className="text-white/50">·</span>
                  <span>Auto-play ready</span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handlePlayPlaylist(e, dailyMix)}
                className="w-12 h-12 rounded-full bg-white text-[#060708] shadow-[0_12px_28px_rgba(0,0,0,0.35)] flex items-center justify-center shrink-0 hover:scale-108 active:scale-95 transition-transform cursor-pointer"
                aria-label="Play Daily Mix 1"
              >
                <Play size={20} fill="currentColor" className="ml-0.5" />
              </button>
            </div>
          </div>

          {/* 3 Vibrant Mix Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {vibrantCards.map(({ playlist, bgClass, label, sublabel }) => (
              <div
                key={playlist.id}
                onClick={() => onOpenPlaylist(playlist.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenPlaylist(playlist.id);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group relative min-h-[214px] sm:min-h-[236px] rounded-2xl overflow-hidden ${bgClass} p-3 flex flex-col justify-end cursor-pointer ring-1 ring-inset ring-white/20 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
              >
                <img
                  src={playlist.coverUrl}
                  alt={playlist.name}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-58 mix-blend-luminosity group-hover:scale-108 transition-transform duration-500 ease-out"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/62 via-black/10 to-white/[0.08]" />

                <div className="relative z-10 flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-black/58 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-white truncate">{label}</p>
                    <p className="text-[11px] text-white/80 truncate">{sublabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handlePlayPlaylist(e, playlist)}
                    className="w-9 h-9 rounded-full bg-white text-[#060708] flex items-center justify-center shrink-0 hover:scale-108 active:scale-95 transition-transform cursor-pointer shadow-lg"
                    aria-label={`Play ${label}`}
                  >
                    <Play size={15} fill="currentColor" className="ml-0.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROW 2: 3-Column Bento Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-7">
        {/* Column 1: Selected Album */}
        <div className="lg:col-span-3 flex flex-col">
          <h2 className="font-display text-lg font-semibold text-white mb-4">Selected Album</h2>
          <div
            onClick={() => onOpenPlaylist(selectedAlbum.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenPlaylist(selectedAlbum.id);
              }
            }}
            role="button"
            tabIndex={0}
            className="group surface-card-interactive p-4 rounded-2xl cursor-pointer flex flex-col flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1ED760]"
          >
            <div className="relative aspect-[16/11] w-full rounded-xl overflow-hidden ring-1 ring-inset ring-white/10 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.85)] mb-4">
              <Artwork
                src={selectedAlbum.coverUrl}
                alt={selectedAlbum.name}
                className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
                rounded="rounded-xl"
                sizeHint="lg"
              />
              <button
                type="button"
                onClick={(e) => handlePlayPlaylist(e, selectedAlbum)}
                className="absolute right-3 bottom-3 w-10 h-10 rounded-full bg-[#1ED760] text-[#060708] shadow-[0_10px_24px_rgba(30,215,96,0.4)] flex items-center justify-center opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                aria-label={`Play ${selectedAlbum.name}`}
              >
                <Play size={16} fill="currentColor" className="ml-0.5" />
              </button>
            </div>

            <h3 className="font-display text-xl xl:text-2xl font-bold text-white tracking-tight">
              {selectedAlbum.name}
            </h3>
            <p className="text-xs text-[#9CA3AF] mt-2 leading-relaxed">
              {selectedAlbum.description} Streams seamlessly from YouTube with continuous auto-play.
            </p>
            <div className="mt-auto pt-4 flex items-center justify-between text-[11px] text-[#A0A4AD] font-mono-num border-t border-white/[0.06]">
              <span>{selectedAlbum.tracks.length} tracks</span>
              <span className="text-[#1ED760] font-medium">Play session →</span>
            </div>
          </div>
        </div>

        {/* Column 2: LIVE Trending Music on YouTube */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg font-semibold text-white">Trending Music</h2>
            <button
              type="button"
              onClick={() => visibleTrending[0] && playTrack(visibleTrending[0], visibleTrending, 0)}
              className="text-xs font-medium text-[#1ED760] hover:text-[#3BE477] transition-colors whitespace-nowrap cursor-pointer"
            >
              Play all
            </button>
          </div>

          {/* Category Filter Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mb-3">
            {TRENDING_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTrendingCategory(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  trendingCategory === tab.id
                    ? 'bg-[#1ED760] text-[#060708] font-semibold shadow-[0_4px_14px_rgba(30,215,96,0.3)]'
                    : 'bg-[#121418] text-[#9CA3AF] border border-white/[0.07] hover:text-white hover:border-white/15'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] flex-1">
            {trendingLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3">
                    <div className="w-5 h-3 rounded skeleton-shimmer shrink-0" />
                    <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
                      <div className="h-2.5 w-1/2 rounded skeleton-shimmer" />
                    </div>
                  </div>
                ))
              : visibleTrending.map((track, idx) => {
                  const isCurrent = currentTrack?.id === track.id;
                  const liked = isLiked(track.id);
                  return (
                    <div
                      key={track.id}
                      className={`group flex items-center gap-3 p-2.5 sm:px-3 transition-colors duration-200 ${
                        isCurrent
                          ? isPlaying
                            ? 'bg-[#1ED760]/[0.11]'
                            : 'bg-white/[0.06]'
                          : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`w-4 text-center text-[11px] font-mono-num shrink-0 ${
                          isCurrent ? 'text-[#1ED760] font-semibold' : 'text-[#636770]'
                        }`}
                      >
                        {idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => (isCurrent ? togglePlay() : playTrack(track, visibleTrending, idx))}
                        className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <Artwork
                            src={track.thumbnail}
                            alt={track.title}
                            className="w-11 h-11 ring-1 ring-inset ring-white/10"
                            rounded="rounded-xl"
                          />
                          {isCurrent && (
                            <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                              <EqualizerBars active={isPlaying} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13px] font-semibold truncate leading-tight ${
                              isCurrent ? 'text-[#1ED760]' : 'text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="flex items-center gap-1.5 text-[11px] text-[#8E929B] mt-1 truncate">
                            <span
                              role="link"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                openArtist(track.artist);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.stopPropagation();
                                  openArtist(track.artist);
                                }
                              }}
                              className="truncate hover:text-white hover:underline"
                            >
                              {track.artist}
                            </span>
                            <span aria-hidden="true" className="text-white/25">·</span>
                            <span className="font-mono-num shrink-0">{track.duration}</span>
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleLike(track)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          liked
                            ? 'text-[#1ED760] bg-[#1ED760]/12'
                            : 'text-[#6F737C] hover:text-white hover:bg-white/[0.08]'
                        }`}
                        aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
                      >
                        <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  );
                })}
          </div>
        </div>

        {/* Column 3: Suggested album for you (3×2 grid) */}
        <div className="lg:col-span-5 flex flex-col">
          <h2 className="font-display text-lg font-semibold text-white mb-4">Suggested album for you</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 flex-1">
            {SUGGESTED_MIXES.map((mix) => (
              <button
                key={mix.id}
                type="button"
                onClick={() => onQuickSearch(mix.title, mix.query, 'tracks')}
                className="group surface-card-interactive flex flex-col p-2.5 rounded-2xl text-left cursor-pointer"
              >
                <div
                  className={`relative aspect-square w-full rounded-xl overflow-hidden bg-gradient-to-br ${mix.gradient} ring-1 ring-inset ring-white/10 mb-2.5 flex items-center justify-center`}
                >
                  {mix.cover ? (
                    <Artwork
                      src={mix.cover}
                      alt={mix.title}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
                      rounded="rounded-xl"
                      sizeHint="md"
                    />
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute -right-6 -top-6 w-24 h-24 rounded-full border-[14px] border-white/15"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -left-5 -bottom-5 w-16 h-16 rounded-full bg-white/10"
                      />
                      <span className="relative z-10 font-display text-xl font-bold tracking-[0.06em] text-white drop-shadow">
                        {mix.accentText}
                      </span>
                    </>
                  )}
                  <span className="absolute right-2 bottom-2 w-8 h-8 rounded-full bg-[#1ED760] text-[#060708] flex items-center justify-center opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-[0_8px_18px_rgba(0,0,0,0.45)]">
                    <Play size={13} fill="currentColor" className="ml-0.5" />
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-white truncate">{mix.title}</p>
                <p className="text-[11px] text-[#8E929B] truncate mt-0.5">{mix.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ROW 2.5: South Indian Picks */}
      <section className="cv-auto space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">South Indian Picks</h2>
            <p className="text-xs text-[#8E929B] mt-0.5">
              Fresh Tamil, Telugu, Malayalam and Kannada songs plus playlist recommendations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SOUTH_INDIAN_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => onQuickSearch(chip.label, chip.query, 'tracks')}
                className="px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#121418] text-[#9CA3AF] border border-white/[0.07] hover:text-white hover:border-white/15 transition-all cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onQuickSearch('South Indian Playlists', SOUTH_INDIAN_PLAYLISTS_QUERY, 'playlists')}
              className="text-xs font-medium text-[#1ED760] hover:text-[#3BE477] transition-colors cursor-pointer"
            >
              Browse playlists →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E929B]">Songs</p>
              {southIndianTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => playTrack(southIndianTracks[0], southIndianTracks, 0)}
                  className="text-xs font-medium text-[#1ED760] hover:text-[#3BE477] transition-colors cursor-pointer"
                >
                  Play all
                </button>
              )}
            </div>

            {southIndianLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
                    <div className="h-2.5 w-1/3 rounded skeleton-shimmer" />
                  </div>
                </div>
              ))
            ) : southIndianTracks.length > 0 ? (
              southIndianTracks.map((track, idx) => (
                <TrackRow key={`south-${track.id}`} track={track} index={idx} contextQueue={southIndianTracks} />
              ))
            ) : (
              <p className="px-4 py-6 text-sm text-[#9CA3AF]">
                Songs are temporarily unavailable. Use the language chips above to search directly.
              </p>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {southIndianLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="surface-card rounded-2xl p-3">
                  <div className="aspect-video w-full rounded-xl skeleton-shimmer mb-3" />
                  <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-2.5 w-1/2 rounded skeleton-shimmer mt-2" />
                </div>
              ))
            ) : southIndianPlaylists.length > 0 ? (
              southIndianPlaylists.map((pl) => (
                <button
                  key={pl.playlistId}
                  type="button"
                  onClick={() => onOpenPlaylist(`yt:${pl.playlistId}`)}
                  className="group surface-card-interactive flex flex-col p-3 rounded-2xl text-left cursor-pointer"
                >
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#181A1F] ring-1 ring-inset ring-white/10 mb-3">
                    <Artwork
                      src={pl.thumbnail}
                      alt={pl.title}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
                      rounded="rounded-xl"
                      sizeHint="md"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent" />
                    <span className="absolute left-2 bottom-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 border border-white/10 text-[10px] font-medium text-white/90 font-mono-num">
                      <Headphones size={10} />
                      <span>{pl.trackCount}</span>
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold text-white line-clamp-1">{pl.title}</p>
                  <p className="text-xs text-[#8E929B] mt-0.5 truncate">{pl.author}</p>
                </button>
              ))
            ) : (
              <div className="surface-card rounded-2xl px-4 py-5 text-sm text-[#9CA3AF] sm:col-span-2">
                No playlists right now. Use “Browse playlists” to find more.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ROW 3: Live YouTube Playlists */}
      <section className="cv-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">YouTube Playlists</h2>
            <p className="text-xs text-[#8E929B] mt-0.5">Live public music collections ready to stream</p>
          </div>
          <button
            type="button"
            onClick={() => onQuickSearch('YouTube Playlists', 'top music playlist 2026', 'playlists')}
            className="text-xs font-medium text-[#1ED760] hover:text-[#3BE477] transition-colors whitespace-nowrap cursor-pointer"
          >
            Browse more →
          </button>
        </div>

        {playlistsLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="surface-card rounded-2xl p-3">
                <div className="aspect-video w-full rounded-xl skeleton-shimmer mb-3" />
                <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
                <div className="h-2.5 w-1/2 rounded skeleton-shimmer mt-2" />
              </div>
            ))}
          </div>
        ) : ytPlaylists.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {ytPlaylists.slice(0, 8).map((pl) => (
              <button
                key={pl.playlistId}
                type="button"
                onClick={() => onOpenPlaylist(`yt:${pl.playlistId}`)}
                className="group surface-card-interactive flex flex-col p-3 rounded-2xl text-left cursor-pointer"
              >
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#181A1F] ring-1 ring-inset ring-white/10 mb-3">
                  <Artwork
                    src={pl.thumbnail}
                    alt={pl.title}
                    className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
                    rounded="rounded-xl"
                    sizeHint="md"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute left-2 bottom-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 border border-white/10 text-[10px] font-medium text-white/90 font-mono-num">
                    <Headphones size={10} />
                    <span>{pl.trackCount}</span>
                  </span>
                  <span className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-[#1ED760] text-[#060708] shadow-[0_10px_24px_rgba(0,0,0,0.5)] flex items-center justify-center opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                    <Play size={15} fill="currentColor" className="ml-0.5" />
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-white line-clamp-1">{pl.title}</p>
                <p className="text-xs text-[#8E929B] mt-0.5 truncate">{pl.author}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="surface-card rounded-2xl px-5 py-6 text-sm text-[#9CA3AF]">
            Live YouTube playlists are temporarily unavailable. Paste any public playlist URL using the link icon in the top bar.
          </div>
        )}
      </section>

      {/* Sponsored Widget: ICERODE Web Hosting */}
      <IcerodeAd variant="banner" />

      {/* ROW 4: Automatic Personalized Suggestions ("Picked For You") */}
      <section className="cv-auto">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">Picked For You</h2>
            <p className="text-xs text-[#8E929B] mt-0.5">
              Automatic YouTube recommendations inspired by{' '}
              <span className="text-white/90 font-medium">{seedTrack.title}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void fetchSuggestions(seedTrack)}
              disabled={suggestionsLoading}
              className="flex items-center gap-1.5 text-xs text-[#A0A4AD] hover:text-white cursor-pointer disabled:opacity-50 transition-colors"
            >
              <RefreshCw size={13} className={suggestionsLoading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            {autoSuggestions.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(autoSuggestions[0], autoSuggestions, 0)}
                className="text-xs font-semibold text-[#1ED760] hover:text-[#3BE477] transition-colors cursor-pointer"
              >
                Play all
              </button>
            )}
          </div>
        </div>

        <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
          {suggestionsLoading && autoSuggestions.length === 0
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="w-7 h-3 hidden sm:block rounded skeleton-shimmer" />
                  <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
                    <div className="h-2.5 w-1/3 rounded skeleton-shimmer" />
                  </div>
                </div>
              ))
            : autoSuggestions.map((track, idx) => (
                <TrackRow key={`auto-${track.id}`} track={track} index={idx} contextQueue={autoSuggestions} />
              ))}
        </div>
      </section>
    </div>
  );
}
