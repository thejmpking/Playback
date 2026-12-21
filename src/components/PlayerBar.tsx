import {
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { usePlaybackProgress, usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/links';
import { Artwork } from './Artwork';
import { EqualizerBars } from './EqualizerBars';

export function PlayerBar({ sidebarExpanded = false }: { sidebarExpanded?: boolean }) {
  const { currentTime, duration } = usePlaybackProgress();
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const [scrubHover, setScrubHover] = useState<{ pct: number; time: number } | null>(null);
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    autoPlayRadio,
    showVideo,
    isQueueOpen,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleAutoPlayRadio,
    setShowVideo,
    setIsQueueOpen,
    setIsNowPlayingOpen,
    isLiked,
    toggleLike,
    openArtist,
  } = usePlayer();

  const isLive = currentTrack?.duration === 'LIVE' && duration === 0;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = currentTrack ? isLiked(currentTrack.id) : false;

  if (!currentTrack) return null;

  const handleScrubMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLive || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setScrubHover({ pct: pct * 100, time: pct * duration });
  };

  return (
    <>
      {/* MOBILE FLOATING MINI-PLAYER CARD (pairs with floating bottom nav dock) */}
      <div
        className="lg:hidden fixed left-0 right-0 bottom-[calc(max(env(safe-area-inset-bottom,0px),8px)+72px)] z-30 px-2.5"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchRef.current) return;
          const t = e.changedTouches[0];
          if (t) {
            const dx = t.clientX - touchRef.current.x;
            const dy = t.clientY - touchRef.current.y;
            if (Math.abs(dy) > 42 && dy < 0 && Math.abs(dy) > Math.abs(dx)) {
              setIsNowPlayingOpen(true);
            } else if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              if (dx < 0) nextTrack();
              else prevTrack();
            }
          }
          touchRef.current = null;
        }}
      >
        <div className={`rgb-flame-card ${isPlaying ? '' : 'rgb-flame-paused'}`}>
          <div className="relative overflow-hidden rounded-[18px] bg-[#0B0D12]/96 backdrop-blur-xl shadow-[0_18px_44px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.09)]">
            <div className="flex items-center gap-3 h-[62px] px-2.5">
              <button
                type="button"
                onClick={() => setIsNowPlayingOpen(true)}
                className="flex flex-1 min-w-0 items-center gap-3 text-left h-full cursor-pointer active:opacity-80 transition-opacity"
                aria-label="Open full music player"
              >
                <div className="relative shrink-0">
                  <Artwork
                    src={currentTrack.thumbnail}
                    alt={currentTrack.title}
                    className="w-11 h-11 ring-1 ring-white/10 shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
                    rounded="rounded-[12px]"
                  />
                  {isPlaying && (
                    <div className="absolute inset-0 bg-black/42 rounded-[12px] flex items-center justify-center">
                      <EqualizerBars active={isPlaying} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold tracking-[-0.015em] text-white truncate leading-tight">
                    {currentTrack.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                    <span className="text-[11.5px] text-[#9CA3AF] truncate leading-tight">
                      {currentTrack.artist}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5563] text-[10px] shrink-0">
                      â€¢
                    </span>
                    {isLive ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-rose-400 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                        LIVE
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-mono-num text-[#71717A] shrink-0">
                        {formatTime(currentTime)}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack)}
                  className={`flex items-center justify-center w-9 h-9 rounded-xl transition-colors active:scale-90 cursor-pointer ${
                    liked
                      ? 'text-[#1ED760] bg-[#1ED760]/14'
                      : 'text-[#9CA3AF] hover:text-white active:bg-white/10'
                  }`}
                  aria-label={liked ? 'Unlike track' : 'Like track'}
                >
                  <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
                </button>

                <div className="relative shrink-0">
                  {isPlaying && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[13px] bg-[#1ED760]/50 animate-play-halo pointer-events-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="relative flex items-center justify-center w-10 h-10 rounded-[13px] bg-white text-[#060708] shadow-[0_6px_18px_rgba(255,255,255,0.2)] active:scale-92 transition-transform shrink-0 cursor-pointer"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isBuffering ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : isPlaying ? (
                      <Pause size={16} fill="currentColor" />
                    ) : (
                      <Play size={16} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={nextTrack}
                  className="flex items-center justify-center w-8 h-9 rounded-xl text-[#D1D5DB] hover:text-white active:bg-white/10 active:scale-90 transition-all cursor-pointer"
                  aria-label="Next track"
                >
                  <SkipForward size={16} fill="currentColor" />
                </button>
              </div>
            </div>

            {/* Bottom progress line with soft glowing tip */}
            <div className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-white/[0.07] overflow-hidden">
              <div
                className="relative h-full bg-[#1ED760] transition-all duration-300"
                style={{ width: `${isLive ? 100 : progressPct}%` }}
              >
                {isPlaying && (
                  <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent animate-progress-shimmer" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP REDESIGNED DUAL-ISLAND CONSOLE */}
      <footer
        className={`hidden lg:flex fixed bottom-3 left-0 right-0 z-40 pointer-events-none px-4 transition-[padding] duration-200 lg:pr-5 ${
          sidebarExpanded ? 'lg:pl-[252px]' : 'lg:pl-[92px]'
        }`}
        aria-label="Music player controls"
      >
        <div className="w-full max-w-[1220px] mx-auto flex items-center gap-3 pointer-events-auto">
          {/* ISLAND 1: Hero Currently Playing Song Card with RGB Flaming Stroke */}
          <div
            className={`w-[244px] xl:w-[304px] shrink-0 rgb-flame-card ${
              isPlaying ? '' : 'rgb-flame-paused'
            }`}
          >
            <div className="flex items-center gap-3 h-[66px] rounded-[18px] bg-[#0B0D12]/96 backdrop-blur-xl px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.085),0_18px_44px_rgba(0,0,0,0.7)]">
              <button
                type="button"
                onClick={() => setIsNowPlayingOpen(true)}
                className="group relative shrink-0 cursor-pointer rounded-[12px] overflow-hidden ring-1 ring-white/12 shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
                aria-label="Expand now playing view"
              >
                <Artwork
                  src={currentTrack.thumbnail}
                  alt={currentTrack.title}
                  className="w-[48px] h-[48px] transition-transform duration-300 group-hover:scale-105"
                  rounded="rounded-[12px]"
                />
                {isPlaying && (
                  <span className="absolute inset-0 bg-black/38 flex items-center justify-center group-hover:opacity-0 transition-opacity">
                    <EqualizerBars active={isPlaying} />
                  </span>
                )}
                <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Maximize2 size={15} />
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsNowPlayingOpen(true)}
                  className="block max-w-full text-[13.5px] font-semibold tracking-[-0.015em] text-white hover:text-[#1ED760] transition-colors truncate text-left cursor-pointer leading-snug"
                >
                  {currentTrack.title}
                </button>
                <button
                  type="button"
                  onClick={() => openArtist(currentTrack.artist)}
                  className="flex items-center gap-1.5 max-w-full text-[11.5px] text-[#9CA3AF] hover:text-white hover:underline mt-0.5 text-left cursor-pointer leading-snug"
                >
                  {isLive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                  )}
                  <span className="truncate">{currentTrack.artist}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleLike(currentTrack)}
                className={`flex items-center justify-center w-8 h-8 rounded-xl shrink-0 transition-colors cursor-pointer ${
                  liked
                    ? 'text-[#1ED760] bg-[#1ED760]/14 hover:bg-[#1ED760]/22'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.08]'
                }`}
                aria-label={liked ? 'Unlike track' : 'Like track'}
                title="Like (L)"
              >
                <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* ISLAND 2: Sculpted Single-Row Hardware Control & Timeline Console */}
          <div className="flex-1 min-w-0 h-[70px] rounded-[20px] bg-[#0B0D12]/90 backdrop-blur-xl border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.085),0_20px_50px_rgba(0,0,0,0.72)] px-3.5 xl:px-4 flex items-center gap-3.5 xl:gap-5">
            {/* Transport Cluster */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-colors cursor-pointer ${
                  shuffle
                    ? 'text-[#1ED760] bg-[#1ED760]/12'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.07]'
                }`}
                title="Shuffle (S)"
                aria-label="Toggle shuffle"
              >
                <Shuffle size={14} />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                className="flex items-center justify-center w-8 h-8 rounded-xl text-[#E5E7EB] hover:text-white hover:bg-white/[0.08] active:scale-92 transition-all cursor-pointer"
                title="Previous (Shift+Left)"
                aria-label="Previous track"
              >
                <SkipBack size={16} fill="currentColor" />
              </button>

              <div className="relative flex items-center justify-center mx-1">
                {isPlaying && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[14px] bg-[#1ED760]/45 animate-play-halo pointer-events-none"
                  />
                )}
                <button
                  type="button"
                  onClick={togglePlay}
                  className="relative w-11 h-11 rounded-[14px] bg-white hover:scale-[1.04] text-[#060708] flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-[0_8px_24px_rgba(255,255,255,0.2)]"
                  title="Play / Pause (Space)"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isBuffering ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : isPlaying ? (
                    <Pause size={18} fill="currentColor" />
                  ) : (
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={nextTrack}
                className="flex items-center justify-center w-8 h-8 rounded-xl text-[#E5E7EB] hover:text-white hover:bg-white/[0.08] active:scale-92 transition-all cursor-pointer"
                title="Next (Shift+Right)"
                aria-label="Next track"
              >
                <SkipForward size={16} fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-colors cursor-pointer ${
                  repeatMode !== 'off'
                    ? 'text-[#1ED760] bg-[#1ED760]/12'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.07]'
                }`}
                title={`Repeat: ${repeatMode} (R)`}
                aria-label={`Repeat mode ${repeatMode}`}
              >
                {repeatMode === 'one' ? <Repeat1 size={14} /> : <Repeat size={14} />}
              </button>
            </div>

            <span aria-hidden="true" className="w-px h-7 bg-white/[0.08] shrink-0" />

            {/* Inline Expansive Timeline Scrubber with Hover Time Preview */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="w-10 text-right text-[11.5px] font-mono-num text-[#E5E7EB] shrink-0">
                {formatTime(currentTime)}
              </span>

              <div
                className="group relative flex-1 h-7 flex items-center cursor-pointer"
                onPointerMove={handleScrubMove}
                onPointerLeave={() => setScrubHover(null)}
              >
                {/* Floating Hover Timestamp Tooltip */}
                {scrubHover && !isLive && (
                  <div
                    className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#181B22] border border-white/15 shadow-xl text-[10.5px] font-mono-num text-white pointer-events-none whitespace-nowrap"
                    style={{ left: `${scrubHover.pct}%` }}
                  >
                    {formatTime(scrubHover.time)}
                  </div>
                )}

                <div className="w-full h-[5px] group-hover:h-[7px] rounded-full bg-white/[0.12] overflow-hidden transition-[height] duration-150">
                  <div
                    className="relative h-full bg-gradient-to-r from-[#16a34a] via-[#1ED760] to-[#6ee7b7] rounded-full overflow-hidden shadow-[0_0_12px_rgba(30,215,96,0.5)]"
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
                    className="studio-slider-dock absolute inset-0 w-full h-full"
                    aria-label="Seek track position"
                  />
                )}
              </div>

              {isLive ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-[10px] font-semibold tracking-wider text-rose-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  LIVE
                </span>
              ) : (
                <span className="w-10 text-[11.5px] font-mono-num text-[#8E929B] shrink-0">
                  {formatTime(duration)}
                </span>
              )}
            </div>

            <span aria-hidden="true" className="w-px h-7 bg-white/[0.08] shrink-0" />

            {/* Utilities & Precision Volume Cluster */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleAutoPlayRadio}
                className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors cursor-pointer ${
                  autoPlayRadio
                    ? 'text-[#1ED760] bg-[#1ED760]/12 ring-1 ring-[#1ED760]/25 hover:bg-[#1ED760]/18'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.07]'
                }`}
                title={`Auto-play similar tracks: ${autoPlayRadio ? 'On' : 'Off'}`}
                aria-label="Toggle auto-play similar tracks"
              >
                <Radio size={15} />
              </button>

              <button
                type="button"
                onClick={() => setShowVideo((v) => !v)}
                className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors cursor-pointer ${
                  showVideo
                    ? 'text-[#1ED760] bg-[#1ED760]/12 ring-1 ring-[#1ED760]/25 hover:bg-[#1ED760]/18'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.07]'
                }`}
                title="Toggle video mode (V)"
                aria-label="Toggle video mode"
              >
                <Video size={15} />
              </button>

              <button
                type="button"
                onClick={() => setIsQueueOpen((q) => !q)}
                className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors cursor-pointer ${
                  isQueueOpen
                    ? 'text-[#1ED760] bg-[#1ED760]/12 ring-1 ring-[#1ED760]/25 hover:bg-[#1ED760]/18'
                    : 'text-[#8E929B] hover:text-white hover:bg-white/[0.07]'
                }`}
                title="Play queue (Q)"
                aria-label="Toggle play queue"
              >
                <ListMusic size={15} />
              </button>

              <button
                type="button"
                onClick={() => setIsNowPlayingOpen(true)}
                className="flex items-center justify-center w-8 h-8 rounded-xl text-[#8E929B] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
                title="Expand full player"
                aria-label="Expand full player"
              >
                <Maximize2 size={14} />
              </button>

              <div className="group/vol flex items-center gap-1.5 pl-1 ml-0.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex items-center justify-center w-8 h-8 rounded-xl text-[#9CA3AF] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
                  title={`Volume: ${isMuted ? 0 : volume}% (M)`}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <div className="group relative w-[68px] xl:w-[86px] h-5 flex items-center cursor-pointer">
                  <div className="w-full h-[4px] group-hover:h-[6px] rounded-full bg-white/[0.14] overflow-hidden transition-[height] duration-150">
                    <div
                      className="h-full bg-white group-hover:bg-[#1ED760] rounded-full transition-colors"
                      style={{ width: `${isMuted ? 0 : volume}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="studio-slider-dock absolute inset-0 w-full h-full"
                    aria-label="Volume"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

