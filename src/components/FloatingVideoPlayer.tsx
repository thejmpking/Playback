import { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

/**
 * Corner-docked floating mini video window shown when Video mode is ON
 * while browsing outside the full Now Playing overlay.
 * Docks the single persistent playback frame without interrupting playback.
 */
export function FloatingVideoPlayer() {
  const {
    currentTrack,
    isPlaying,
    showVideo,
    isNowPlayingOpen,
    isQueueOpen,
    setShowVideo,
    setIsNowPlayingOpen,
    setVideoAnchor,
    togglePlay,
  } = usePlayer();

  const [expanded, setExpanded] = useState(false);

  const visible = Boolean(showVideo && !isNowPlayingOpen && currentTrack);

  const anchorRef = useCallback(
    (el: HTMLDivElement | null) => {
      if (visible && el) {
        setVideoAnchor(el);
      } else if (!isNowPlayingOpen) {
        setVideoAnchor(null);
      }
    },
    [visible, isNowPlayingOpen, setVideoAnchor],
  );

  // Re-sync anchor rect whenever size or queue drawer shifts
  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 180);
    return () => window.clearTimeout(t);
  }, [visible, expanded, isQueueOpen]);

  if (!visible || !currentTrack) return null;

  return (
    <div
      className={`fixed z-40 rounded-2xl overflow-hidden bg-[#0E1013] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-all duration-200 ${
        isQueueOpen ? 'right-3 lg:right-[356px]' : 'right-3 lg:right-5'
      } bottom-[128px] lg:bottom-[102px] ${
        expanded ? 'w-[300px] sm:w-[400px]' : 'w-[220px] sm:w-[280px]'
      }`}
      role="region"
      aria-label="Floating video player"
    >
      {/* Top micro toolbar */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0A0B0D]/95 border-b border-white/[0.08]">
        <p className="text-[11px] font-medium text-white/90 truncate flex-1">{currentTrack.title}</p>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            className="w-6 h-6 rounded-md flex items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="hidden sm:flex w-6 h-6 rounded-md items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label={expanded ? 'Smaller video' : 'Larger video'}
            title={expanded ? 'Compact' : 'Larger'}
          >
            {expanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>
          <button
            type="button"
            onClick={() => setIsNowPlayingOpen(true)}
            className="px-1.5 h-6 rounded-md text-[10px] font-semibold text-[#1ED760] hover:bg-[#1ED760]/12 cursor-pointer"
            aria-label="Open full player"
          >
            Full
          </button>
          <button
            type="button"
            onClick={() => setShowVideo(false)}
            className="w-6 h-6 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close mini video"
            title="Switch to audio only"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Video anchor slot â€” persistent PlaybackStage positions directly over this rect */}
      <div ref={anchorRef} className="w-full aspect-video bg-black" />
    </div>
  );
}

