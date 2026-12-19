import { memo, useState, useRef, useEffect } from 'react';
import {
  Heart,
  ListEnd,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Share2,
  Trash2,
  CornerDownRight,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { Artwork } from './Artwork';
import { EqualizerBars } from './EqualizerBars';

interface TrackRowProps {
  track: Track;
  index?: number;
  contextQueue?: Track[];
  showIndex?: boolean;
  onRemoveFromPlaylist?: () => void;
  compact?: boolean;
}

export const TrackRow = memo(function TrackRow({
  track,
  index,
  contextQueue,
  showIndex = true,
  onRemoveFromPlaylist,
  compact = false,
}: TrackRowProps) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    isLiked,
    toggleLike,
    addToQueue,
    playlists,
    addTrackToPlaylist,
    createPlaylist,
    shareTrack,
    openArtist,
  } = usePlayer();

  const [menuOpen, setMenuOpen] = useState(false);
  const [playlistSubmenu, setPlaylistSubmenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCurrent = currentTrack?.id === track.id;
  const liked = isLiked(track.id);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setPlaylistSubmenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const handleRowClick = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, contextQueue, typeof index === 'number' && contextQueue ? index : undefined);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 px-2.5 sm:px-3 ${
        compact ? 'py-2' : 'py-2.5'
      } rounded-xl transition-all duration-300 ${
        isCurrent
          ? isPlaying
            ? 'bg-[#1ED760]/[0.09] shadow-[inset_0_0_0_1px_rgba(30,215,96,0.28)]'
            : 'bg-white/[0.06]'
          : 'hover:bg-white/[0.04]'
      }`}
    >
      {/* Track Number / Equalizer / Play Trigger */}
      {showIndex && (
        <button
          type="button"
          onClick={handleRowClick}
          className="hidden sm:flex w-7 h-7 shrink-0 items-center justify-center text-xs font-mono-num text-[#8A8F9B] hover:text-white cursor-pointer"
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          {isCurrent ? (
            <span className="group-hover:hidden">
              <EqualizerBars active={isPlaying} />
            </span>
          ) : (
            <span className="group-hover:hidden">{typeof index === 'number' ? index + 1 : '·'}</span>
          )}
          <span className="hidden group-hover:flex items-center justify-center text-white">
            {isCurrent && isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
          </span>
        </button>
      )}

      {/* Artwork + Main clickable title area */}
      <button
        type="button"
        onClick={handleRowClick}
        className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1ED760] rounded-lg"
      >
        <div className="relative shrink-0">
          <Artwork
            src={track.thumbnail}
            alt={`${track.title} by ${track.artist}`}
            className={compact ? 'w-10 h-10' : 'w-11 h-11'}
            rounded="rounded-lg"
          />
          {isCurrent && (
            <div className="sm:hidden absolute inset-0 bg-black/55 rounded-lg flex items-center justify-center">
              <EqualizerBars active={isPlaying} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-medium truncate leading-tight ${
              isCurrent ? 'text-[#1ED760]' : 'text-[#F3F4F6]'
            }`}
          >
            {track.title}
          </p>
          <p className="text-xs text-[#9CA3AF] truncate mt-0.5 leading-tight">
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
              className="hover:text-white hover:underline cursor-pointer"
            >
              {track.artist}
            </span>
            {track.views && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-white/25">
                  ·
                </span>
                <span>{track.views}</span>
              </>
            )}
          </p>
        </div>
      </button>

      {/* Duration (desktop/tablet) */}
      <span className="hidden md:inline-block w-14 text-right text-xs font-mono-num text-[#8A8F9B] shrink-0">
        {track.duration || '—'}
      </span>

      {/* Like button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleLike(track);
        }}
        className={`flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full transition-colors cursor-pointer ${
          liked ? 'text-[#1ED760]' : 'text-[#8A8F9B] hover:text-white sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
        }`}
        aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
      >
        <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
      </button>

      {/* Context Menu */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
            setPlaylistSubmenu(false);
          }}
          className="flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-[#8A8F9B] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label={`More actions for ${track.title}`}
        >
          <MoreHorizontal size={18} />
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-11 z-40 w-52 rounded-xl bg-[#181A1F] border border-white/10 shadow-2xl py-1.5 text-sm text-[#E5E7EB]"
            role="menu"
          >
            <button
              type="button"
              onClick={() => {
                addToQueue(track, true);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-white/[0.06] text-left cursor-pointer"
              role="menuitem"
            >
              <CornerDownRight size={15} className="text-[#9CA3AF]" />
              <span>Play next</span>
            </button>
            <button
              type="button"
              onClick={() => {
                addToQueue(track, false);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-white/[0.06] text-left cursor-pointer"
              role="menuitem"
            >
              <ListEnd size={15} className="text-[#9CA3AF]" />
              <span>Add to queue</span>
            </button>

            <button
              type="button"
              onClick={() => {
                shareTrack(track);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-white/[0.06] text-left cursor-pointer"
              role="menuitem"
            >
              <Share2 size={15} className="text-[#9CA3AF]" />
              <span>Copy share link</span>
            </button>

            <div className="my-1 border-t border-white/[0.08]" />

            <button
              type="button"
              onClick={() => setPlaylistSubmenu((s) => !s)}
              className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-white/[0.06] text-left cursor-pointer"
              role="menuitem"
            >
              <span className="flex items-center gap-2.5">
                <ListPlus size={15} className="text-[#9CA3AF]" />
                <span>Add to playlist</span>
              </span>
              <span className="text-xs text-[#8A8F9B]">{playlistSubmenu ? '−' : '+'}</span>
            </button>

            {playlistSubmenu && (
              <div className="bg-[#111214] mx-1.5 my-1 rounded-lg py-1 max-h-40 overflow-y-auto border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    createPlaylist(`${track.title.slice(0, 22)} Mix`, '', [track]);
                    setMenuOpen(false);
                    setPlaylistSubmenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#1ED760] hover:bg-white/[0.06] cursor-pointer"
                >
                  <Plus size={13} />
                  <span>New playlist with track</span>
                </button>
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      addTrackToPlaylist(pl.id, track);
                      setMenuOpen(false);
                      setPlaylistSubmenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-[#D1D5DB] hover:bg-white/[0.06] truncate cursor-pointer"
                  >
                    {pl.name}
                  </button>
                ))}
              </div>
            )}

            {onRemoveFromPlaylist && (
              <>
                <div className="my-1 border-t border-white/[0.08]" />
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFromPlaylist();
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-400 hover:bg-rose-500/10 text-left cursor-pointer"
                  role="menuitem"
                >
                  <Trash2 size={15} />
                  <span>Remove from playlist</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
