import { ArrowDown, ArrowUp, Headphones, Loader2, Radio, Trash2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from './Artwork';
import { EqualizerBars } from './EqualizerBars';
import { IcerodeAd } from './IcerodeAd';

export function QueuePanel() {
  const {
    queue,
    currentIndex,
    isPlaying,
    isQueueOpen,
    autoPlayRadio,
    backgroundPlay,
    isRadioLoading,
    setIsQueueOpen,
    playFromQueue,
    moveQueueItem,
    removeFromQueue,
    clearQueue,
    toggleAutoPlayRadio,
    toggleBackgroundPlay,
  } = usePlayer();

  if (!isQueueOpen) return null;

  const currentTrack = queue[currentIndex];
  const upcoming = queue.slice(currentIndex + 1);

  return (
    <div className="hidden lg:flex fixed top-0 right-0 bottom-[94px] z-[35] w-[340px] flex-col bg-[#090A0D]/92 backdrop-blur-lg border-l border-b border-white/[0.08] rounded-bl-2xl shadow-[-16px_0_48px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between px-5 h-[68px] border-b border-white/[0.07] shrink-0">
        <div>
          <h2 className="font-display text-base font-semibold text-white">Play Queue</h2>
        </div>
        <div className="flex items-center gap-1">
          {upcoming.length > 0 && (
            <button
              type="button"
              onClick={clearQueue}
              className="px-2.5 py-1.5 text-xs text-[#9CA3AF] hover:text-white rounded-lg hover:bg-white/[0.06] cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsQueueOpen(false)}
            className="w-8 h-8 flex items-center justify-center rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close queue"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Now Playing */}
        {currentTrack && (
          <div>
            <p className="px-2 text-xs font-medium text-[#8A8F9B] mb-2">Now playing</p>
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.05]">
              <div className="relative shrink-0">
                <Artwork src={currentTrack.thumbnail} alt={currentTrack.title} className="w-11 h-11" rounded="rounded-lg" />
                <div className="absolute inset-0 bg-black/45 rounded-lg flex items-center justify-center">
                  <EqualizerBars active={isPlaying} />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#1ED760] truncate">{currentTrack.title}</p>
                <p className="text-xs text-[#9CA3AF] truncate">{currentTrack.artist}</p>
              </div>
            </div>
          </div>
        )}

        {/* Next Up */}
        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <p className="text-xs font-medium text-[#8A8F9B]">Next up ({upcoming.length})</p>
          </div>

          {upcoming.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#8A8F9B] rounded-xl bg-white/[0.03] border border-white/[0.06]">
              {autoPlayRadio
                ? 'Zloop will automatically play related YouTube music when this track finishes.'
                : 'Add tracks or enable Auto-play to continue listening.'}
            </div>
          ) : (
            <div className="space-y-0.5">
              {upcoming.map((track, offset) => {
                const absIndex = currentIndex + 1 + offset;
                return (
                  <div
                    key={`${track.id}-${absIndex}`}
                    className="group flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/[0.05] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => playFromQueue(absIndex)}
                      className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <Artwork src={track.thumbnail} alt={track.title} className="w-9 h-9" rounded="rounded-md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-[#F3F4F6] truncate">{track.title}</p>
                        <p className="text-[11px] text-[#9CA3AF] truncate">{track.artist}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        disabled={offset === 0}
                        onClick={() => moveQueueItem(absIndex, absIndex - 1)}
                        className="p-1 text-[#8A8F9B] hover:text-white disabled:opacity-30 cursor-pointer"
                        aria-label="Move up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={offset === upcoming.length - 1}
                        onClick={() => moveQueueItem(absIndex, absIndex + 1)}
                        className="p-1 text-[#8A8F9B] hover:text-white disabled:opacity-30 cursor-pointer"
                        aria-label="Move down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(absIndex)}
                        className="p-1 text-[#8A8F9B] hover:text-rose-400 cursor-pointer"
                        aria-label="Remove from queue"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isRadioLoading && (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-[#1ED760]">
              <Loader2 size={14} className="animate-spin" />
              <span>Loading similar tracks...</span>
            </div>
          )}
        </div>
      </div>

      {/* Sponsored Widget */}
      <div className="px-3 pb-3 shrink-0">
        <IcerodeAd variant="compact" />
      </div>

      {/* Playback options */}
      <div className="px-4 py-3.5 border-t border-white/[0.08] shrink-0 space-y-2">
        <button
          type="button"
          onClick={toggleAutoPlayRadio}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Radio size={16} className={autoPlayRadio ? 'text-[#1ED760]' : 'text-[#8A8F9B]'} />
            <div>
              <p className="text-xs font-medium text-white">Auto-play similar tracks</p>
              <p className="text-[11px] text-[#8A8F9B]">Keep streaming from YouTube</p>
            </div>
          </div>
          <span
            className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
              autoPlayRadio ? 'bg-[#1ED760] justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow" />
          </span>
        </button>

        <button
          type="button"
          onClick={toggleBackgroundPlay}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Headphones size={16} className={backgroundPlay ? 'text-[#1ED760]' : 'text-[#8A8F9B]'} />
            <div>
              <p className="text-xs font-medium text-white">Background play</p>
              <p className="text-[11px] text-[#8A8F9B]">Keep audio going when app is hidden</p>
            </div>
          </div>
          <span
            className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
              backgroundPlay ? 'bg-[#1ED760] justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>
    </div>
  );
}
