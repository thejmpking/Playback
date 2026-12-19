import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Music2 } from 'lucide-react';
import { usePlaybackProgress, usePlayer } from '../context/PlayerContext';
import type { LyricsResponse } from '../types/music';

interface LyricsPanelProps {
  className?: string;
}

export function LyricsPanel({ className = '' }: LyricsPanelProps) {
  const { currentTrack, seekTo } = usePlayer();
  const { currentTime } = usePlaybackProgress();
  const [data, setData] = useState<LyricsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [userScrolling, setUserScrolling] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLButtonElement>(null);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!currentTrack) {
      setData(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setData(null);

    const params = new URLSearchParams({
      title: currentTrack.title,
      artist: currentTrack.artist,
    });
    if (currentTrack.durationSeconds > 0) {
      params.set('duration', String(currentTrack.durationSeconds));
    }

    fetch(`/api/lyrics?${params.toString()}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((json: LyricsResponse) => setData(json))
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setData({ synced: [], plain: '', instrumental: false, source: 'none' });
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
  }, [currentTrack?.id, currentTrack?.title, currentTrack?.artist, currentTrack?.durationSeconds]);

  const activeIdx = useMemo(() => {
    if (!data?.synced || data.synced.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < data.synced.length; i++) {
      if (data.synced[i].time <= currentTime + 0.35) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [data?.synced, currentTime]);

  // Smoothly auto-scroll to active synced line unless user is manually browsing
  useEffect(() => {
    if (userScrolling || activeIdx < 0 || !activeLineRef.current || !containerRef.current) return;
    const container = containerRef.current;
    const el = activeLineRef.current;
    const target = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  }, [activeIdx, userScrolling]);

  const handleManualScroll = () => {
    setUserScrolling(true);
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => setUserScrolling(false), 4500);
  };

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center gap-3 py-14 text-sm text-[#9CA3AF] ${className}`}>
        <Loader2 size={20} className="animate-spin text-[#1ED760]" />
        <span>Fetching synced lyrics...</span>
      </div>
    );
  }

  if (data?.instrumental) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 py-16 text-center px-6 ${className}`}>
        <Music2 size={28} className="text-[#1ED760]/70 mb-1" />
        <p className="text-sm font-medium text-white">Instrumental track</p>
        <p className="text-xs text-[#8E929B]">Sit back and enjoy the music.</p>
      </div>
    );
  }

  if (data?.synced && data.synced.length > 0) {
    return (
      <div className={`relative flex flex-col min-h-0 ${className}`}>
        <div
          ref={containerRef}
          onWheel={handleManualScroll}
          onTouchMove={handleManualScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-12 space-y-3.5 no-scrollbar lyrics-fade-mask"
        >
          {data.synced.map((line, idx) => {
            const isActive = idx === activeIdx;
            const isPast = idx < activeIdx;
            return (
              <button
                key={`${idx}-${line.time}`}
                ref={isActive ? activeLineRef : undefined}
                type="button"
                onClick={() => {
                  setUserScrolling(false);
                  seekTo(line.time);
                }}
                className={`block w-full text-left font-display leading-snug transition-all duration-200 cursor-pointer rounded-lg px-2 py-1 ${
                  isActive
                    ? 'text-lg sm:text-[21px] font-bold text-white scale-[1.01] origin-left'
                    : isPast
                      ? 'text-base sm:text-[17px] font-medium text-white/40 hover:text-white/75'
                      : 'text-base sm:text-[17px] font-medium text-white/60 hover:text-white/90'
                }`}
              >
                {line.text}
              </button>
            );
          })}
        </div>

        {userScrolling && activeIdx >= 0 && (
          <button
            type="button"
            onClick={() => {
              setUserScrolling(false);
              if (activeLineRef.current && containerRef.current) {
                const target =
                  activeLineRef.current.offsetTop -
                  containerRef.current.clientHeight / 2 +
                  activeLineRef.current.clientHeight / 2;
                containerRef.current.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
              }
            }}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[#1ED760] text-[#060708] text-xs font-semibold shadow-lg cursor-pointer"
          >
            Sync to playback
          </button>
        )}
      </div>
    );
  }

  if (data?.plain) {
    return (
      <div className={`overflow-y-auto px-5 py-6 text-sm sm:text-[15px] leading-relaxed text-white/80 whitespace-pre-line no-scrollbar ${className}`}>
        {data.plain}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-2 py-16 text-center px-6 ${className}`}>
      <Music2 size={26} className="text-white/25 mb-1" />
      <p className="text-sm font-medium text-white/90">No lyrics found</p>
      <p className="text-xs text-[#8E929B] max-w-[240px]">
        Lyrics aren’t available yet for this upload or live stream.
      </p>
    </div>
  );
}
