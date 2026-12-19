import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Clock, Link2, ListMusic, Loader2, Play, Search, X } from 'lucide-react';
import { CURATED_TRACKS, SEARCH_GENRE_CHIPS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { SearchResponse, Track, YouTubePlaylistSummary } from '../types/music';
import { looksLikeYouTubeInput } from '../utils/youtube';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';
import { IcerodeAd } from '../components/IcerodeAd';

interface SearchViewProps {
  incomingSearch?: { q: string; genre?: string; tab?: 'tracks' | 'playlists'; seq: number } | null;
  onOpenPlaylist: (playlistId: string) => void;
}

export function SearchView({ incomingSearch, onOpenPlaylist }: SearchViewProps) {
  const {
    playTrack,
    playOrImportYouTubeInput,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
  } = usePlayer();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'tracks' | 'playlists'>('tracks');
  const [results, setResults] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<YouTubePlaylistSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isUrlInput = looksLikeYouTubeInput(query);

  // Live autocomplete inside SearchView input
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || looksLikeYouTubeInput(trimmed)) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const resp = await fetch(`/api/youtube/suggestions?q=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        });
        const json = (await resp.json()) as { suggestions?: string[] };
        setSuggestions(json.suggestions || []);
      } catch {
        // ignore abort
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const runSearch = useCallback(
    async (searchText: string, genreLabel?: string, searchMode: 'tracks' | 'playlists' = 'tracks') => {
      const trimmed = searchText.trim();
      if (!trimmed) return;

      setShowSuggest(false);

      if (looksLikeYouTubeInput(trimmed)) {
        setLoading(true);
        setNotice(null);
        const res = await playOrImportYouTubeInput(trimmed);
        setLoading(false);
        setNotice(res.message);
        if (res.ok) setQuery('');
        return;
      }

      setLoading(true);
      setHasSearched(true);
      setActiveGenre(genreLabel || null);
      setMode(searchMode);
      setNotice(null);
      addRecentSearch(genreLabel || trimmed);

      try {
        if (searchMode === 'playlists') {
          const resp = await fetch(`/api/youtube/playlists?q=${encodeURIComponent(trimmed)}&limit=12`);
          const json = (await resp.json()) as { playlists?: YouTubePlaylistSummary[] };
          setPlaylists(json.playlists || []);
          if (!json.playlists || json.playlists.length === 0) {
            setNotice('No public YouTube playlists found for that search. Try a broader genre keyword.');
          }
        } else {
          const resp = await fetch(`/api/youtube/search?q=${encodeURIComponent(trimmed)}&limit=18`);
          const json = (await resp.json()) as SearchResponse;
          if (json.tracks && json.tracks.length > 0) {
            setResults(json.tracks);
          } else {
            const lower = trimmed.toLowerCase();
            setResults(
              CURATED_TRACKS.filter(
                (t) => t.title.toLowerCase().includes(lower) || t.artist.toLowerCase().includes(lower),
              ),
            );
            if (json.message) setNotice(json.message);
          }
        }
      } catch {
        setNotice('Unable to reach live YouTube search right now. Paste any YouTube URL to stream directly.');
      } finally {
        setLoading(false);
      }
    },
    [addRecentSearch, playOrImportYouTubeInput],
  );

  // Trigger search automatically when submitted from top bar or Home cards
  useEffect(() => {
    if (!incomingSearch) return;
    setQuery(incomingSearch.genre || incomingSearch.q);
    void runSearch(incomingSearch.q, incomingSearch.genre, incomingSearch.tab || 'tracks');
  }, [incomingSearch, runSearch]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query, undefined, mode);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Discover & Search</h1>
          <p className="text-sm text-[#8E929B] mt-1">
            Search live YouTube tracks and public playlists, or paste a link to stream immediately.
          </p>
        </div>

        {/* Songs / Playlists Segmented Switch */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111214]/88 border border-white/[0.09]">
          <button
            type="button"
            onClick={() => {
              setMode('tracks');
              if (query.trim()) void runSearch(query, activeGenre || undefined, 'tracks');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'tracks' ? 'bg-[#1ED760] text-[#060708]' : 'text-[#A0A4AD] hover:text-white'
            }`}
          >
            Songs
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('playlists');
              if (query.trim()) void runSearch(query, activeGenre || undefined, 'playlists');
              else void runSearch('top music playlist 2026', 'Trending Playlists', 'playlists');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'playlists' ? 'bg-[#1ED760] text-[#060708]' : 'text-[#A0A4AD] hover:text-white'
            }`}
          >
            YouTube Playlists
          </button>
        </div>
      </div>

      {/* Inline search input with autocomplete suggestions */}
      <div className="relative">
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <div className="relative flex-1">
            {isUrlInput ? (
              <Link2 size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1ED760]" />
            ) : (
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E929B]" />
            )}
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => window.setTimeout(() => setShowSuggest(false), 160)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggest(true);
              }}
              placeholder={
                mode === 'playlists'
                  ? 'Search YouTube playlists (e.g. workout hits, chill jazz)...'
                  : 'Search songs, artists, or paste a YouTube link...'
              }
              className="w-full h-12 pl-11 pr-10 rounded-2xl bg-[#111214]/88 border border-white/[0.09] focus:border-[#1ED760]/60 focus:outline-none text-sm text-white placeholder:text-[#6B7280]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8E929B] hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="h-12 px-5 rounded-2xl bg-[#1ED760] hover:bg-[#3BE477] disabled:opacity-45 text-[#060708] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span>{isUrlInput ? 'Play Link' : 'Search'}</span>
          </button>
        </form>

        {showSuggest && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 sm:right-28 top-14 z-40 rounded-2xl bg-[#121316] border border-white/10 shadow-2xl overflow-hidden py-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery(s);
                  void runSearch(s, undefined, mode);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-[#D1D5DB] hover:bg-white/[0.06] hover:text-white text-left cursor-pointer"
              >
                <Search size={13} className="text-[#6F737C]" />
                <span className="truncate">{s}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Genre Discovery Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {SEARCH_GENRE_CHIPS.map((chip) => {
          const isActive = activeGenre === chip.label;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setQuery(chip.label);
                void runSearch(chip.query, chip.label, mode);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1ED760] text-[#060708]'
                  : 'bg-[#111214] text-[#D1D5DB] border border-white/[0.08] hover:bg-white/[0.08]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#111214] border border-white/10 text-xs text-[#D1D5DB]">
          {notice}
        </div>
      )}

      {loading ? (
        mode === 'playlists' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="surface-card rounded-2xl p-3">
                <div className="aspect-video w-full rounded-xl skeleton-shimmer mb-3" />
                <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded skeleton-shimmer mt-2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="surface-card rounded-2xl divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 px-3 py-2.5">
                <div className="w-7 h-3 hidden sm:block rounded skeleton-shimmer" />
                <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
                  <div className="h-3 w-1/3 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        )
      ) : hasSearched ? (
        mode === 'playlists' ? (
          playlists.length > 0 ? (
            <section>
              <h2 className="font-display text-lg font-semibold text-white mb-4">
                {activeGenre || `YouTube playlists for “${query}”`}
                <span className="text-xs font-mono-num text-[#8E929B] font-normal ml-2">
                  {playlists.length} playlists
                </span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {playlists.map((pl) => (
                  <button
                    key={pl.playlistId}
                    type="button"
                    onClick={() => onOpenPlaylist(`yt:${pl.playlistId}`)}
                    className="group surface-card-interactive flex flex-col p-3 rounded-2xl text-left cursor-pointer"
                  >
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#181A1F] mb-3">
                      <Artwork
                        src={pl.thumbnail}
                        alt={pl.title}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                        rounded="rounded-xl"
                        sizeHint="md"
                      />
                      <span className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-[#1ED760] text-[#060708] shadow-xl flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                        <Play size={15} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white line-clamp-1">{pl.title}</p>
                    <p className="text-xs text-[#8E929B] mt-1 truncate">
                      <span>{pl.author}</span>
                      <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
                      <span>{pl.trackCount}</span>
                    </p>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="py-16 text-center rounded-2xl bg-[#111214] border border-white/[0.06]">
              <ListMusic size={28} className="mx-auto text-white/25 mb-3" />
              <p className="text-sm font-medium text-white">No playlists matched</p>
              <p className="text-xs text-[#8E929B] mt-1">Try searching for a genre or mood keyword.</p>
            </div>
          )
        ) : results.length > 0 ? (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-white">
                {activeGenre ? activeGenre : `Results for “${query || 'search'}”`}
                <span className="text-xs font-mono-num text-[#8E929B] font-normal ml-2">
                  {results.length} tracks
                </span>
              </h2>
              <button
                type="button"
                onClick={() => playTrack(results[0], results, 0)}
                className="px-3.5 py-1.5 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] text-xs font-semibold text-[#060708] flex items-center gap-1.5 cursor-pointer"
              >
                <Play size={13} fill="currentColor" />
                <span>Play all</span>
              </button>
            </div>
            <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
              {results.map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} contextQueue={results} />
              ))}
            </div>
          </section>
        ) : (
          <div className="py-16 text-center rounded-2xl bg-[#111214] border border-white/[0.06]">
            <Search size={28} className="mx-auto text-white/25 mb-3" />
            <p className="text-sm font-medium text-white">No tracks matched your search</p>
            <p className="text-xs text-[#8E929B] mt-1">
              Try a different song title or paste a direct YouTube video link.
            </p>
          </div>
        )
      ) : (
        <div className="space-y-8">
          {recentSearches.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <Clock size={16} className="text-[#1ED760]" />
                  <span>Recent Searches</span>
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#111214] border border-white/[0.08] pl-3 pr-1.5 py-1.5 text-xs text-[#E5E7EB]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        void runSearch(term, undefined, mode);
                      }}
                      className="hover:text-[#1ED760] transition-colors cursor-pointer"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecentSearch(term)}
                      className="p-0.5 rounded text-[#6F737C] hover:text-white cursor-pointer"
                      aria-label={`Remove ${term}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-display text-lg font-semibold text-white mb-3">Quick Picks</h2>
            <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
              {CURATED_TRACKS.slice(0, 8).map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} contextQueue={CURATED_TRACKS} />
              ))}
            </div>
          </section>

          <IcerodeAd variant="strip" />
        </div>
      )}
    </div>
  );
}
