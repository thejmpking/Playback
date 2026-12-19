import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Clock, Link2, ListMusic, Radio, Search, SlidersHorizontal, Video, X } from 'lucide-react';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { SEARCH_GENRE_CHIPS } from './data/catalog';
import type { Track, ViewTab } from './types/music';
import { extractYouTubeVideoId, looksLikeYouTubeInput } from './utils/youtube';
import { BrandMark, Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { PlayerBar } from './components/PlayerBar';
import { QueuePanel } from './components/QueuePanel';
import { NowPlayingOverlay } from './components/NowPlayingOverlay';
import { FloatingVideoPlayer } from './components/FloatingVideoPlayer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { AddYouTubeModal } from './components/AddYouTubeModal';
import { CreatePlaylistModal } from './components/CreatePlaylistModal';
import { YouTubeStage } from './components/YouTubeStage';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { LibraryView } from './views/LibraryView';
import { PlaylistDetailView } from './views/PlaylistDetailView';
import { ArtistView } from './views/ArtistView';

function AppShell() {
  const {
    toast,
    isQueueOpen,
    setIsQueueOpen,
    autoPlayRadio,
    toggleAutoPlayRadio,
    showVideo,
    setShowVideo,
    setIsNowPlayingOpen,
    setIsAddModalOpen,
    playOrImportYouTubeInput,
    playTrack,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    requestedArtist,
  } = usePlayer();

  const [activeView, setActiveView] = useState<ViewTab>('home');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [activeArtistName, setActiveArtistName] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('cadence_sidebar_expanded') === 'true';
    } catch {
      return false;
    }
  });
  const toggleSidebarExpanded = () => {
    setSidebarExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('cadence_sidebar_expanded', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const [topSearch, setTopSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState<{
    q: string;
    genre?: string;
    tab?: 'tracks' | 'playlists';
    seq: number;
  } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const deepLinkHandledRef = useRef(false);

  // Live YouTube autocomplete suggestions state
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeSuggestIdx, setActiveSuggestIdx] = useState(-1);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = topSearch.trim();
    if (trimmed.length < 2 || looksLikeYouTubeInput(trimmed)) {
      setSuggestions([]);
      setSuggestOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const resp = await fetch(`/api/youtube/suggestions?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const json = (await resp.json()) as { suggestions?: string[] };
        const list = json.suggestions || [];
        setSuggestions(list);
        setActiveSuggestIdx(-1);
        setSuggestOpen(list.length > 0);
      } catch {
        // ignore abort or transient network error
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [topSearch]);

  // Close popovers on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
        setFiltersOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Push browser history state so Back/Forward navigates views cleanly
  const syncUrl = (view: ViewTab, opts?: { playlist?: string | null; artist?: string | null; q?: string | null }) => {
    const url = new URL(window.location.href);
    url.search = '';
    if (view === 'search') {
      url.searchParams.set('view', 'search');
      if (opts?.q) url.searchParams.set('q', opts.q);
    } else if (view === 'library') {
      url.searchParams.set('view', 'library');
    } else if (view === 'playlist' && opts?.playlist) {
      url.searchParams.set('playlist', opts.playlist);
    } else if (view === 'artist' && opts?.artist) {
      url.searchParams.set('artist', opts.artist);
    }
    window.history.pushState({ view, ...opts }, '', url.toString());
  };

  // Restore view on initial load / browser Back & Forward + shareable ?track=<id> deep-link
  useEffect(() => {
    const applyLocation = (isInitial: boolean) => {
      const params = new URLSearchParams(window.location.search);
      const playlistParam = params.get('playlist');
      const artistParam = params.get('artist');
      const viewParam = params.get('view');
      const qParam = params.get('q');
      const trackParam = params.get('track');

      if (trackParam && isInitial && !deepLinkHandledRef.current) {
        const videoId = extractYouTubeVideoId(trackParam);
        if (videoId) {
          deepLinkHandledRef.current = true;
          fetch(`/api/youtube/info?id=${encodeURIComponent(videoId)}`)
            .then((r) => r.json())
            .then((json: { track?: Track }) => {
              if (json.track) {
                playTrack(json.track);
                setIsNowPlayingOpen(true);
              }
            })
            .catch(() => {
              // ignore network error
            });
        }
      }

      if (playlistParam) {
        setActiveView('playlist');
        setActivePlaylistId(playlistParam);
        setActiveArtistName(null);
      } else if (artistParam) {
        setActiveView('artist');
        setActiveArtistName(artistParam);
        setActivePlaylistId(null);
      } else if (viewParam === 'library') {
        setActiveView('library');
        setActivePlaylistId(null);
        setActiveArtistName(null);
      } else if (viewParam === 'search' || qParam) {
        setActiveView('search');
        setActivePlaylistId(null);
        setActiveArtistName(null);
        if (qParam) {
          setTopSearch(qParam);
          setSubmittedSearch({ q: qParam, seq: Date.now() });
        }
      } else {
        setActiveView('home');
        setActivePlaylistId(null);
        setActiveArtistName(null);
      }
    };

    applyLocation(true);
    const onPopState = () => applyLocation(false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [playTrack, setIsNowPlayingOpen]);

  const handleNavigate = (view: ViewTab, playlistId: string | null = null) => {
    setActiveView(view);
    setActivePlaylistId(playlistId);
    setActiveArtistName(null);
    setFiltersOpen(false);
    setSuggestOpen(false);
    setSearchFocused(false);
    syncUrl(view, { playlist: playlistId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (window.history.state && window.history.length > 1) {
      window.history.back();
    } else {
      handleNavigate('home', null);
    }
  };

  const handleOpenPlaylist = (playlistId: string) => {
    setActiveView('playlist');
    setActivePlaylistId(playlistId);
    setActiveArtistName(null);
    setFiltersOpen(false);
    setSuggestOpen(false);
    setSearchFocused(false);
    syncUrl('playlist', { playlist: playlistId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArtist = (artistName: string) => {
    setActiveView('artist');
    setActiveArtistName(artistName);
    setActivePlaylistId(null);
    setFiltersOpen(false);
    setSuggestOpen(false);
    setSearchFocused(false);
    syncUrl('artist', { artist: artistName });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // React to openArtist() calls triggered from TrackRow, PlayerBar, or NowPlayingOverlay
  useEffect(() => {
    if (!requestedArtist) return;
    handleOpenArtist(requestedArtist.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedArtist?.seq]);

  const triggerSearch = (queryText: string, genre?: string, tab?: 'tracks' | 'playlists') => {
    setFiltersOpen(false);
    setSuggestOpen(false);
    setSearchFocused(false);
    addRecentSearch(genre || queryText);
    setSubmittedSearch({ q: queryText, genre, tab, seq: Date.now() });
    setActiveView('search');
    setActivePlaylistId(null);
    setActiveArtistName(null);
    syncUrl('search', { q: genre || queryText });
  };

  const handleTopSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const chosen = activeSuggestIdx >= 0 && suggestions[activeSuggestIdx] ? suggestions[activeSuggestIdx] : topSearch;
    const trimmed = chosen.trim();
    if (!trimmed) {
      handleNavigate('search', null);
      return;
    }
    if (looksLikeYouTubeInput(trimmed)) {
      setSuggestOpen(false);
      setSearchFocused(false);
      const res = await playOrImportYouTubeInput(trimmed);
      if (res.ok) setTopSearch('');
      return;
    }
    setTopSearch(trimmed);
    triggerSearch(trimmed);
  };

  const handleFilterPick = (label: string, query: string, tab: 'tracks' | 'playlists' = 'tracks') => {
    setTopSearch(label);
    triggerSearch(query, label, tab);
  };

  return (
    <div className="relative min-h-screen bg-[#050607] text-white flex flex-col">
      {/* Offline connectivity indicator */}
      <OfflineBanner />

      {/* Floating ambient gradient lighting backdrop */}
      <AmbientBackdrop />

      {/* Persistent background/docked YouTube IFrame Player */}
      <YouTubeStage />

      {/* Desktop Floating Glass Sidebar Rail */}
      <Sidebar
        activeView={activeView}
        activePlaylistId={activePlaylistId}
        expanded={sidebarExpanded}
        onToggleExpand={toggleSidebarExpanded}
        onNavigate={handleNavigate}
        onOpenCreatePlaylist={() => setCreateModalOpen(true)}
      />

      {/* Main Content Area */}
      <main
        className={`relative z-10 flex-1 transition-[padding] duration-200 ${
          sidebarExpanded ? 'lg:pl-[252px]' : 'lg:pl-[92px]'
        } ${isQueueOpen ? 'lg:pr-[340px]' : ''} pb-[calc(max(env(safe-area-inset-bottom,0px),8px)+156px)] lg:pb-[108px]`}
      >
        {/* Top Bar with live YouTube autocomplete suggestions + Filters popover + Right Utility Island */}
        <header className="px-4 sm:px-6 lg:pr-8 pb-2 pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] lg:pt-7">
          <div className="flex items-center gap-3">
            {/* Mobile Brand Emblem */}
            <button
              type="button"
              onClick={() => handleNavigate('home', null)}
              className="lg:hidden shrink-0 cursor-pointer"
              aria-label="Zloop Home"
            >
              <BrandMark size={34} />
            </button>

            {/* Wide rounded dark search bar with inline Filters trigger & live autocomplete */}
            <div className="relative flex-1 min-w-0" ref={searchBoxRef}>
              <form
                onSubmit={(e) => void handleTopSearchSubmit(e)}
                className="flex items-center h-12 rounded-2xl bg-[#111214]/76 backdrop-blur-xl border border-white/[0.09] focus-within:border-[#1ED760]/60 focus-within:shadow-[0_0_0_3px_rgba(30,215,96,0.12)] transition-all px-4 gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_28px_-14px_rgba(0,0,0,0.75)]"
              >
                <Search size={17} className="text-[#8E929B] shrink-0" />
                <input
                  type="text"
                  value={topSearch}
                  onFocus={() => {
                    setSearchFocused(true);
                    if (suggestions.length > 0 && !filtersOpen) setSuggestOpen(true);
                  }}
                  onChange={(e) => {
                    setTopSearch(e.target.value);
                    if (filtersOpen) setFiltersOpen(false);
                  }}
                  onKeyDown={(e) => {
                    if (!suggestOpen || suggestions.length === 0) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setActiveSuggestIdx((i) => (i + 1) % suggestions.length);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveSuggestIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
                    } else if (e.key === 'Escape') {
                      setSuggestOpen(false);
                      setSearchFocused(false);
                    }
                  }}
                  placeholder="Search songs, playlists, or paste a YouTube link..."
                  className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-[#757982] focus:outline-none"
                  aria-label="Search YouTube music"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSuggestOpen(false);
                    setSearchFocused(false);
                    setFiltersOpen((o) => !o);
                  }}
                  className={`hidden sm:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filtersOpen ? 'bg-white/10 text-white' : 'text-[#A0A4AD] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <SlidersHorizontal size={14} />
                  <span>Filters</span>
                </button>
              </form>

              {/* Recent Searches Dropdown (when focused & query is short) */}
              {searchFocused && !filtersOpen && !suggestOpen && topSearch.trim().length < 2 && recentSearches.length > 0 && (
                <div className="absolute left-0 right-0 top-14 z-50 rounded-2xl bg-[#121316] border border-white/10 shadow-2xl overflow-hidden py-1.5">
                  <div className="flex items-center justify-between px-4 py-1.5 text-[11px] font-medium text-[#8E929B]">
                    <span>Recent searches</span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[#1ED760] hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                  {recentSearches.slice(0, 6).map((term) => (
                    <div
                      key={term}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-[#D1D5DB] hover:bg-white/[0.06]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setTopSearch(term);
                          triggerSearch(term);
                        }}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <Clock size={14} className="text-[#6F737C] shrink-0" />
                        <span className="truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecentSearch(term)}
                        className="p-1 text-[#6F737C] hover:text-white cursor-pointer"
                        aria-label={`Remove ${term}`}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Real-time YouTube Autocomplete Suggestions */}
              {suggestOpen && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-14 z-50 rounded-2xl bg-[#121316] border border-white/10 shadow-2xl overflow-hidden py-1.5">
                  {suggestions.map((s, idx) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setTopSearch(s);
                        triggerSearch(s);
                      }}
                      onMouseEnter={() => setActiveSuggestIdx(idx)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer ${
                        idx === activeSuggestIdx ? 'bg-white/[0.08] text-white' : 'text-[#D1D5DB] hover:bg-white/[0.05]'
                      }`}
                    >
                      <Search size={14} className={idx === activeSuggestIdx ? 'text-[#1ED760]' : 'text-[#6F737C]'} />
                      <span className="truncate flex-1">{s}</span>
                    </button>
                  ))}
                  <div className="mt-1 pt-1 border-t border-white/[0.06] px-2 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => triggerSearch(topSearch, undefined, 'playlists')}
                      className="text-[11px] font-medium text-[#1ED760] hover:underline px-2 py-1.5 cursor-pointer"
                    >
                      Search “{topSearch.trim()}” playlists on YouTube
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Genre & Playlist Filter Popover */}
              {filtersOpen && (
                <div className="absolute right-0 top-14 z-40 w-full sm:w-[440px] rounded-2xl bg-[#141518] border border-white/10 shadow-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[#A0A4AD]">Quick music search</p>
                    <button
                      type="button"
                      onClick={() => {
                        setFiltersOpen(false);
                        setIsAddModalOpen(true);
                      }}
                      className="text-xs font-medium text-[#1ED760] hover:underline cursor-pointer"
                    >
                      Paste YouTube URL
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SEARCH_GENRE_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleFilterPick(chip.label, chip.query, 'tracks')}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-[#1ED760] hover:text-[#060708] text-xs font-medium text-[#E5E7EB] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between">
                    <p className="text-xs text-[#8E929B]">Browse full YouTube playlists</p>
                    <button
                      type="button"
                      onClick={() => handleFilterPick('Music Playlists', 'top music playlist 2026', 'playlists')}
                      className="text-xs font-semibold text-white hover:text-[#1ED760] cursor-pointer"
                    >
                      Explore playlists
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Utility Control Island */}
            <div className="flex items-center gap-1 h-12 px-2 rounded-2xl bg-[#111214]/76 backdrop-blur-xl border border-white/[0.09] shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_28px_-14px_rgba(0,0,0,0.75)]">
              <PWAInstallButton />

              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                title="Paste YouTube video or playlist link"
                aria-label="Paste YouTube link"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#D1D5DB] hover:text-[#1ED760] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Link2 size={17} />
              </button>

              <button
                type="button"
                onClick={toggleAutoPlayRadio}
                title={`Auto-play radio: ${autoPlayRadio ? 'On' : 'Off'}`}
                aria-label="Toggle auto-play similar tracks"
                className={`hidden sm:flex w-9 h-9 rounded-xl items-center justify-center transition-colors cursor-pointer ${
                  autoPlayRadio
                    ? 'text-[#1ED760] bg-[#1ED760]/12'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Radio size={17} />
              </button>

              <button
                type="button"
                onClick={() => setShowVideo((v) => !v)}
                title="Toggle floating mini video mode (V)"
                aria-label="Toggle video mode"
                className={`hidden sm:flex w-9 h-9 rounded-xl items-center justify-center transition-colors cursor-pointer ${
                  showVideo
                    ? 'text-[#1ED760] bg-[#1ED760]/12'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Video size={17} />
              </button>

              <button
                type="button"
                onClick={() => setIsQueueOpen((q) => !q)}
                title="Play queue (Q)"
                aria-label="Toggle play queue"
                className={`hidden lg:flex w-9 h-9 rounded-xl items-center justify-center transition-colors cursor-pointer ${
                  isQueueOpen
                    ? 'text-[#1ED760] bg-[#1ED760]/12'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <ListMusic size={17} />
              </button>

              <button
                type="button"
                onClick={() => setIsNowPlayingOpen(true)}
                title="Open full player"
                aria-label="Open full player"
                className="w-8 h-8 ml-0.5 rounded-lg bg-[#1ED760] text-[#060708] font-display font-bold text-xs flex items-center justify-center hover:bg-[#3BE477] transition-colors cursor-pointer shrink-0"
              >
                C
              </button>
            </div>
          </div>
        </header>

        <div className="px-4 sm:px-6 lg:pr-8 pt-4 max-w-[1600px]">
          {activeView === 'home' && (
            <HomeView
              onOpenPlaylist={handleOpenPlaylist}
              onQuickSearch={(label, query, tab) => handleFilterPick(label, query, tab)}
            />
          )}
          {activeView === 'search' && (
            <SearchView
              incomingSearch={submittedSearch}
              onOpenPlaylist={handleOpenPlaylist}
            />
          )}
          {activeView === 'library' && (
            <LibraryView
              onOpenPlaylist={handleOpenPlaylist}
              onOpenCreatePlaylist={() => setCreateModalOpen(true)}
            />
          )}
          {activeView === 'playlist' && activePlaylistId && (
            <PlaylistDetailView
              playlistId={activePlaylistId}
              onBack={handleBack}
              onSavedPlaylist={(savedId) => handleOpenPlaylist(savedId)}
            />
          )}
          {activeView === 'artist' && activeArtistName && (
            <ArtistView
              artistName={activeArtistName}
              onBack={handleBack}
              onOpenPlaylist={handleOpenPlaylist}
            />
          )}
        </div>
      </main>

      {/* Desktop Right Play Queue Panel */}
      <QueuePanel />

      {/* Floating Mini Video Player (shown while browsing with Video mode ON) */}
      <FloatingVideoPlayer />

      {/* Bottom Player Bar (Desktop) & Mini-Player (Mobile) */}
      <PlayerBar sidebarExpanded={sidebarExpanded} />

      {/* Mobile Fixed Bottom Navigation */}
      <MobileNav
        activeView={activeView}
        activePlaylistId={activePlaylistId}
        onNavigate={handleNavigate}
      />

      {/* Fullscreen Now Playing Sheet */}
      <NowPlayingOverlay />

      {/* Paste YouTube URL / Playlist Import Modal */}
      <AddYouTubeModal />

      {/* Create Playlist Modal */}
      <CreatePlaylistModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={(id) => handleOpenPlaylist(id)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(max(env(safe-area-inset-bottom,0px),8px)+152px)] lg:bottom-[98px] z-[70] max-w-[90vw] px-4 py-2.5 rounded-xl bg-[#16181C] border border-white/15 shadow-2xl text-xs font-medium text-white pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <span
            className={
              toast.tone === 'accent'
                ? 'text-[#1ED760]'
                : toast.tone === 'error'
                  ? 'text-rose-400'
                  : 'text-white'
            }
          >
            {toast.text}
          </span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PlayerProvider>
      <AppShell />
    </PlayerProvider>
  );
}
