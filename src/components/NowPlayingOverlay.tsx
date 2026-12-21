import { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  Gauge,
  Heart,
  ListMusic,
  Loader2,
  MonitorSmartphone,
  Moon,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Video,
  Volume2,
  VolumeX,
  Music2,
  X,
} from 'lucide-react';
import { useRef } from 'react';
import { usePlaybackProgress, usePlayer } from '../context/PlayerContext';
import { useArtworkPalette } from '../hooks/useArtworkPalette';
import type { SleepTimerOption } from '../types/music';
import { formatTime, safeThumbnailUrl } from '../utils/youtube';
import { Artwork } from './Artwork';
import { LyricsPanel } from './LyricsPanel';

const SLEEP_OPTIONS: Array<{ label: string; value: SleepTimerOption }> = [
  { label: 'Off', value: 0 },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '45m', value: 45 },
  { label: '60m', value: 60 },
  { label: 'Track end', value: -1 },
];

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const SPECTRUM_BARS = [
  { duration: '0.62s', delay: '0.00s', height: '100%', anim: 'eq-bar-a' },
  { duration: '0.78s', delay: '0.12s', height: '82%', anim: 'eq-bar-b' },
  { duration: '0.54s', delay: '0.05s', height: '94%', anim: 'eq-bar-c' },
  { duration: '0.88s', delay: '0.20s', height: '72%', anim: 'eq-bar-a' },
  { duration: '0.66s', delay: '0.16s', height: '100%', anim: 'eq-bar-b' },
  { duration: '0.74s', delay: '0.08s', height: '88%', anim: 'eq-bar-c' },
  { duration: '0.60s', delay: '0.26s', height: '76%', anim: 'eq-bar-a' },
  { duration: '0.82s', delay: '0.14s', height: '96%', anim: 'eq-bar-b' },
  { duration: '0.58s', delay: '0.22s', height: '68%', anim: 'eq-bar-c' },
  { duration: '0.76s', delay: '0.04s', height: '92%', anim: 'eq-bar-a' },
  { duration: '0.64s', delay: '0.18s', height: '84%', anim: 'eq-bar-b' },
  { duration: '0.86s', delay: '0.10s', height: '100%', anim: 'eq-bar-c' },
  { duration: '0.56s', delay: '0.24s', height: '74%', anim: 'eq-bar-a' },
  { duration: '0.72s', delay: '0.06s', height: '90%', anim: 'eq-bar-b' },
  { duration: '0.68s', delay: '0.19s', height: '80%', anim: 'eq-bar-c' },
  { duration: '0.80s', delay: '0.11s', height: '95%', anim: 'eq-bar-a' },
];

export function NowPlayingOverlay() {
  const { currentTime, duration } = usePlaybackProgress();
  const {
    currentTrack,
    queue,
    currentIndex,
    isPlaying,
    isBuffering,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    autoPlayRadio,
    playbackRate,
    backgroundPlay,
    showVideo,
    isNowPlayingOpen,
    sleepTimer,
    sleepSecondsLeft,
    isRadioLoading,
    setIsNowPlayingOpen,
    setShowVideo,
    setVideoAnchor,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleAutoPlayRadio,
    toggleBackgroundPlay,
    setPlaybackRate,
    setSleepTimer,
    playFromQueue,
    isLiked,
    toggleLike,
    shareTrack,
    openArtist,
  } = usePlayer();

  const palette = useArtworkPalette(currentTrack?.thumbnail);
  const [mobileTab, setMobileTab] = useState<'controls' | 'lyrics' | 'queue'>('controls');
  const [desktopSideTab, setDesktopSideTab] = useState<'queue' | 'lyrics'>('lyrics');
  const [utilityMenu, setUtilityMenu] = useState<'none' | 'sleep' | 'speed'>('none');
  const touchStartYRef = useRef<number | null>(null);

  const anchorCallback = useCallback(
    (el: HTMLElement | null) => {
      if (isNowPlayingOpen) setVideoAnchor(el);
      else setVideoAnchor(null);
    },
    [isNowPlayingOpen, setVideoAnchor],
  );

  useEffect(() => {
    if (!isNowPlayingOpen) {
      setVideoAnchor(null);
      setUtilityMenu('none');
    }
  }, [isNowPlayingOpen, setVideoAnchor]);

  useEffect(() => {
    if (!isNowPlayingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNowPlayingOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isNowPlayingOpen, setIsNowPlayingOpen]);

  if (!isNowPlayingOpen || !currentTrack) return null;

  const isLive = currentTrack.duration === 'LIVE' && duration === 0;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isLiked(currentTrack.id);
  const upcoming = queue.slice(currentIndex + 1);
  const safeAmbientUrl = safeThumbnailUrl(currentTrack.thumbnail, currentTrack.id);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#08090B] animate-sheet-up overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
    >
      {/* Dynamic Ambient Cover + Animated Floating Glow */}
      {safeAmbientUrl && (
        <div
          className={`pointer-events-none absolute inset-0 blur-3xl scale-125 transition-opacity duration-700 ${
            isPlaying ? 'opacity-30' : 'opacity-18'
          }`}
          style={{
            backgroundImage: `url("${safeAmbientUrl}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}
      <div
        className={`pointer-events-none absolute -top-28 left-1/6 w-[560px] h-[560px] rounded-full transition-opacity duration-700 ${
          isPlaying ? 'opacity-55 ambient-orb-2' : 'opacity-22'
        }`}
        style={{
          background: `radial-gradient(circle, rgba(${palette.primary}, 0.50) 0%, rgba(${palette.secondary}, 0.20) 44%, rgba(0,0,0,0) 72%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#08090B]/60 via-[#08090B]/82 to-[#08090B]" />

      {/* Subtle mobile grab handle hinting swipe-down to dismiss */}
      <div className="sm:hidden relative z-10 flex justify-center pt-[calc(env(safe-area-inset-top,0px)+0.55rem)]">
        <span className="w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />
      </div>

      {/* Top Overlay Header (supports mobile swipe-down to dismiss) */}
      <div
        className="relative z-10 flex items-center justify-between px-4 sm:px-8 pt-2 sm:pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-2 min-h-[58px] sm:min-h-[64px] shrink-0"
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartYRef.current === null) return;
          const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
          if (endY - touchStartYRef.current > 65) {
            setIsNowPlayingOpen(false);
          }
          touchStartYRef.current = null;
        }}
      >
        <button
          type="button"
          onClick={() => setIsNowPlayingOpen(false)}
          className="flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-full text-[#D1D5DB] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          aria-label="Close now playing view"
        >
          <ChevronDown size={24} />
        </button>

        {/* Audio / Video Segmented Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.08] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setShowVideo(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !showVideo ? 'bg-[#1ED760] text-[#060708]' : 'text-[#D1D5DB] hover:text-white'
            }`}
          >
            <Music2 size={13} />
            <span>Audio</span>
          </button>
          <button
            type="button"
            onClick={() => setShowVideo(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showVideo ? 'bg-[#1ED760] text-[#060708]' : 'text-[#D1D5DB] hover:text-white'
            }`}
          >
            <Video size={13} />
            <span>Video</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shareTrack(currentTrack)}
            className="flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Share track link"
            title="Copy shareable link"
          >
            <Share2 size={18} />
          </button>
          <button
            type="button"
            onClick={() => setIsNowPlayingOpen(false)}
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row lg:items-center lg:gap-12 px-5 sm:px-8 lg:px-14 pb-6 lg:pb-10 max-w-7xl mx-auto w-full overflow-y-auto lg:overflow-hidden">
        <div className="flex flex-col flex-1 min-w-0 justify-center lg:max-w-[640px] mx-auto w-full">
          {/* Media Stage with Animated Breathing Halo & Spinning Vinyl Edge */}
          <div className="w-full flex flex-col items-center justify-center my-4 lg:my-0 lg:mb-6">
            <div className="relative flex items-center justify-center w-full">
              {!showVideo && isPlaying && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[420px] sm:h-[420px] rounded-full animate-play-halo"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(30,215,96,0.42) 0%, rgba(16,185,129,0.16) 55%, transparent 75%)',
                  }}
                />
              )}

              <div
                className={`relative w-full overflow-hidden rounded-2xl ring-1 ring-inset ring-white/15 shadow-2xl transition-all duration-300 ${
                  showVideo
                    ? 'aspect-video bg-black max-w-[640px]'
                    : `aspect-square max-w-[290px] sm:max-w-[330px] lg:max-w-[360px] bg-[#111214] ${
                        isPlaying ? 'scale-[1.02] shadow-[0_28px_72px_rgba(0,0,0,0.65)]' : 'scale-[0.98]'
                      }`
                }`}
              >
                <div ref={anchorCallback} className="w-full h-full">
                  {!showVideo && (
                    <Artwork
                      src={currentTrack.thumbnail}
                      alt={`${currentTrack.title} cover art`}
                      className={`w-full h-full ${isPlaying ? 'scale-105' : 'scale-100'} transition-transform duration-700`}
                      rounded="rounded-2xl"
                      sizeHint="lg"
                    />
                  )}
                </div>

                {/* Live Dancing Spectrum Visualizer Overlay in Audio Mode */}
                {!showVideo && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-10 pb-3 px-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-center gap-1.5 h-20">
                    {SPECTRUM_BARS.map((bar, idx) => (
                      <span
                        key={idx}
                        className="spectrum-bar w-1.5 rounded-full bg-[#1ED760]"
                        style={{
                          height: bar.height,
                          opacity: isPlaying ? 0.92 : 0.25,
                          transform: isPlaying ? undefined : 'scaleY(0.18)',
                          animation: isPlaying
                            ? `${bar.anim} ${bar.duration} ease-in-out ${bar.delay} infinite`
                            : 'none',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Controls / Lyrics / Queue Switcher */}
          <div className="flex lg:hidden items-center justify-center gap-6 mb-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMobileTab('controls')}
              className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                mobileTab === 'controls' ? 'text-white border-[#1ED760]' : 'text-[#8A8F9B] border-transparent'
              }`}
            >
              Player
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('lyrics')}
              className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                mobileTab === 'lyrics' ? 'text-white border-[#1ED760]' : 'text-[#8A8F9B] border-transparent'
              }`}
            >
              Lyrics
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('queue')}
              className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                mobileTab === 'queue' ? 'text-white border-[#1ED760]' : 'text-[#8A8F9B] border-transparent'
              }`}
            >
              Up Next ({upcoming.length})
            </button>
          </div>

          {/* Mobile Synced Lyrics View */}
          {mobileTab === 'lyrics' && (
            <div className="lg:hidden flex-1 min-h-[260px] max-h-[380px] rounded-2xl bg-[#111214]/75 border border-white/[0.08] overflow-hidden mb-3 flex flex-col">
              <LyricsPanel className="flex-1 min-h-0" />
            </div>
          )}

          {/* Mobile Queue View */}
          {mobileTab === 'queue' && (
            <div className="lg:hidden flex-1 min-h-[220px] max-h-[340px] overflow-y-auto space-y-1 pr-1 mb-2">
              {upcoming.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#9CA3AF]">
                  <p>No more tracks queued.</p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {autoPlayRadio
                      ? 'Auto-play will queue similar YouTube music automatically.'
                      : 'Enable Auto-play to keep music going.'}
                  </p>
                </div>
              ) : (
                upcoming.map((track, i) => (
                  <button
                    key={`${track.id}-${currentIndex + 1 + i}`}
                    type="button"
                    onClick={() => playFromQueue(currentIndex + 1 + i)}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.06] text-left cursor-pointer"
                  >
                    <Artwork src={track.thumbnail} alt={track.title} className="w-10 h-10" rounded="rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F3F4F6] truncate">{track.title}</p>
                      <p className="text-xs text-[#9CA3AF] truncate">{track.artist}</p>
                    </div>
                    <span className="text-xs font-mono-num text-[#8A8F9B] shrink-0">{track.duration}</span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Track Info + Controls */}
          <div className={`${mobileTab !== 'controls' ? 'hidden lg:block' : 'block'}`}>
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-white truncate">
                  {currentTrack.title}
                </h2>
                <p className="text-sm text-[#9CA3AF] truncate mt-1">
                  <button
                    type="button"
                    onClick={() => openArtist(currentTrack.artist)}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    {currentTrack.artist}
                  </button>
                  {sleepSecondsLeft !== null && (
                    <>
                      <span className="mx-1.5 text-white/25">Â·</span>
                      <span className="text-[#1ED760] font-mono-num">
                        Sleep {formatTime(sleepSecondsLeft)}
                      </span>
                    </>
                  )}
                  {sleepTimer === -1 && (
                    <>
                      <span className="mx-1.5 text-white/25">Â·</span>
                      <span className="text-[#1ED760]">Sleep at track end</span>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleLike(currentTrack)}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                  liked ? 'text-[#1ED760] bg-[#1ED760]/12' : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.08]'
                }`}
                aria-label={liked ? 'Unlike track' : 'Like track'}
              >
                <Heart size={22} fill={liked ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Scrubber with shimmering emerald bar */}
            <div className="mb-5">
              <div className="relative h-5 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="relative h-full bg-[#1ED760] rounded-full overflow-hidden"
                    style={{ width: `${isLive ? 100 : progressPct}%` }}
                  >
                    {isPlaying && (
                      <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent animate-progress-shimmer" />
                    )}
                  </div>
                </div>
                {!isLive && (
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={Math.min(currentTime, duration || 100)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="studio-slider absolute inset-0 w-full h-full opacity-100"
                    aria-label="Seek track"
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-xs font-mono-num text-[#9CA3AF] mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{isLive ? 'LIVE' : formatTime(duration)}</span>
              </div>
            </div>

            {/* Primary Transport with pulsing halo */}
            <div className="flex items-center justify-between max-w-[380px] mx-auto mb-6">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                  shuffle ? 'text-[#1ED760]' : 'text-[#9CA3AF] hover:text-white'
                }`}
                aria-label="Toggle shuffle"
              >
                <Shuffle size={20} />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                aria-label="Previous track"
              >
                <SkipBack size={26} fill="currentColor" />
              </button>

              <div className="relative flex items-center justify-center">
                {isPlaying && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#1ED760]/60 animate-play-halo pointer-events-none"
                  />
                )}
                <button
                  type="button"
                  onClick={togglePlay}
                  className="relative w-16 h-16 rounded-full bg-[#1ED760] hover:bg-[#3BE477] text-[#060708] flex items-center justify-center shadow-xl shadow-[#1ED760]/30 active:scale-95 transition-transform cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isBuffering ? (
                    <Loader2 size={26} className="animate-spin" />
                  ) : isPlaying ? (
                    <Pause size={26} fill="currentColor" />
                  ) : (
                    <Play size={26} fill="currentColor" className="ml-1" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={nextTrack}
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                aria-label="Next track"
              >
                <SkipForward size={26} fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                  repeatMode !== 'off' ? 'text-[#1ED760]' : 'text-[#9CA3AF] hover:text-white'
                }`}
                aria-label={`Repeat mode ${repeatMode}`}
              >
                {repeatMode === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
              </button>
            </div>

            {/* Utility Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleAutoPlayRadio}
                  className={`px-3 h-9 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoPlayRadio
                      ? 'bg-[#1ED760]/15 text-[#1ED760]'
                      : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <Radio size={14} />
                  <span>Auto-play</span>
                </button>

                <button
                  type="button"
                  onClick={toggleBackgroundPlay}
                  className={`px-3 h-9 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    backgroundPlay
                      ? 'bg-[#1ED760]/15 text-[#1ED760]'
                      : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <MonitorSmartphone size={14} />
                  <span>Background</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUtilityMenu((m) => (m === 'speed' ? 'none' : 'speed'))}
                  className={`px-3 h-9 rounded-lg text-xs font-mono-num flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    utilityMenu === 'speed' || playbackRate !== 1
                      ? 'bg-white/12 text-white'
                      : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <Gauge size={14} />
                  <span>{playbackRate}Ã—</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUtilityMenu((m) => (m === 'sleep' ? 'none' : 'sleep'))}
                  className={`px-3 h-9 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    utilityMenu === 'sleep' || sleepTimer !== 0
                      ? 'bg-white/12 text-white'
                      : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <Moon size={14} />
                  <span>Sleep</span>
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-2 text-[#9CA3AF] hover:text-white cursor-pointer"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="studio-slider w-24 h-4 accent-[#1ED760]"
                  aria-label="Volume"
                />
              </div>
            </div>

            {utilityMenu === 'speed' && (
              <div className="mt-3 p-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center gap-1.5 flex-wrap">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setPlaybackRate(rate);
                      setUtilityMenu('none');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono-num cursor-pointer transition-colors ${
                      playbackRate === rate
                        ? 'bg-[#1ED760] text-[#060708] font-medium'
                        : 'text-[#D1D5DB] hover:bg-white/[0.08]'
                    }`}
                  >
                    {rate}Ã—
                  </button>
                ))}
              </div>
            )}

            {utilityMenu === 'sleep' && (
              <div className="mt-3 p-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center gap-1.5 flex-wrap">
                {SLEEP_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setSleepTimer(opt.value);
                      setUtilityMenu('none');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      sleepTimer === opt.value
                        ? 'bg-[#1ED760] text-[#060708]'
                        : 'text-[#D1D5DB] hover:bg-white/[0.08]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Right Panel: Synced Lyrics / Up Next Queue */}
        <aside className="hidden lg:flex flex-col w-[360px] xl:w-[400px] h-[calc(100%-32px)] rounded-2xl bg-[#111214]/86 backdrop-blur-md border border-white/[0.08] overflow-hidden shrink-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.05]">
              <button
                type="button"
                onClick={() => setDesktopSideTab('lyrics')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  desktopSideTab === 'lyrics' ? 'bg-[#1ED760] text-[#060708]' : 'text-[#A0A4AD] hover:text-white'
                }`}
              >
                Lyrics
              </button>
              <button
                type="button"
                onClick={() => setDesktopSideTab('queue')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  desktopSideTab === 'queue' ? 'bg-[#1ED760] text-[#060708]' : 'text-[#A0A4AD] hover:text-white'
                }`}
              >
                <ListMusic size={13} />
                <span>Up Next</span>
              </button>
            </div>
            <span className="text-xs font-mono-num text-[#8A8F9B]">
              {desktopSideTab === 'queue' ? `${upcoming.length}` : 'Synced'}
            </span>
          </div>

          {desktopSideTab === 'lyrics' ? (
            <LyricsPanel className="flex-1 min-h-0" />
          ) : (
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {isRadioLoading && (
                <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-[#1ED760]">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Finding similar music on YouTube...</span>
                </div>
              )}
              {upcoming.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 text-sm text-[#9CA3AF]">
                  <Radio size={26} className="text-white/25 mb-3" />
                  <p className="text-white/90 font-medium">Queue ends after this track</p>
                  <p className="text-xs text-[#8A8F9B] mt-1">
                    {autoPlayRadio
                      ? 'Auto-play will automatically pick related YouTube tracks next.'
                      : 'Turn on Auto-play for continuous music.'}
                  </p>
                </div>
              ) : (
                upcoming.map((track, idx) => (
                  <button
                    key={`${track.id}-${currentIndex + 1 + idx}`}
                    type="button"
                    onClick={() => playFromQueue(currentIndex + 1 + idx)}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                  >
                    <Artwork src={track.thumbnail} alt={track.title} className="w-10 h-10" rounded="rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F3F4F6] truncate">{track.title}</p>
                      <p className="text-xs text-[#9CA3AF] truncate">{track.artist}</p>
                    </div>
                    <span className="text-xs font-mono-num text-[#8A8F9B] shrink-0">{track.duration}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

