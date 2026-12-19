import { Compass, Heart, Home, Library, Link2 } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { ViewTab } from '../types/music';

interface MobileNavProps {
  activeView: ViewTab;
  activePlaylistId: string | null;
  onNavigate: (view: ViewTab, playlistId?: string | null) => void;
}

export function MobileNav({ activeView, activePlaylistId, onNavigate }: MobileNavProps) {
  const { setIsAddModalOpen, likedTracks } = usePlayer();

  const isHomeActive = activeView === 'home';
  const isSearchActive = activeView === 'search' || activeView === 'artist';
  const isLibraryActive =
    activeView === 'library' || (activeView === 'playlist' && activePlaylistId !== 'liked');
  const isLikedActive = activeView === 'playlist' && activePlaylistId === 'liked';

  // Grid index (0, 1, [2 = action button], 3, 4) for the sliding active pill
  const activeSlot = isHomeActive
    ? 0
    : isSearchActive
      ? 1
      : isLibraryActive
        ? 3
        : isLikedActive
          ? 4
          : -1;

  const likedCount = likedTracks.length;
  const likedLabel = likedCount > 99 ? '99+' : String(likedCount);

  return (
    <>
      {/* Soft bottom fade scrim so scrolled content dissolves cleanly behind the floating mobile docks */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none fixed left-0 right-0 bottom-0 h-28 z-20 bg-gradient-to-t from-[#050607]/95 via-[#050607]/55 to-transparent"
      />

      <nav
        className="lg:hidden fixed bottom-[max(env(safe-area-inset-bottom,0px),8px)] left-2.5 right-2.5 z-30 h-[62px] rounded-[20px] bg-[#0B0D12]/90 backdrop-blur-xl border border-white/[0.1] shadow-[0_18px_46px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] p-1.5"
        aria-label="Mobile navigation"
      >
        <div className="relative grid grid-cols-5 items-center h-full">
          {/* Silky GPU-sliding active tab highlight pill */}
          {activeSlot >= 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/5 px-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translate3d(${activeSlot * 100}%, 0, 0)` }}
            >
              <span className="relative flex w-full h-full rounded-[14px] bg-gradient-to-b from-[#1ED760]/[0.18] to-[#1ED760]/[0.06] border border-[#1ED760]/25 shadow-[inset_0_1px_0_rgba(110,231,183,0.28),0_4px_14px_rgba(30,215,96,0.18)]">
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-[2px] rounded-b-full bg-[#1ED760] shadow-[0_0_8px_rgba(30,215,96,0.9)]" />
              </span>
            </span>
          )}

          {/* Slot 0: Home */}
          <button
            type="button"
            onClick={() => onNavigate('home', null)}
            aria-current={isHomeActive ? 'page' : undefined}
            className={`relative z-10 flex flex-col items-center justify-center h-full rounded-[14px] gap-0.5 transition-all cursor-pointer active:scale-90 ${
              isHomeActive ? 'text-[#1ED760]' : 'text-[#8E939E] hover:text-white'
            }`}
          >
            <Home
              size={19}
              strokeWidth={isHomeActive ? 2.25 : 1.8}
              fill={isHomeActive ? 'currentColor' : 'none'}
              className={isHomeActive ? '-translate-y-[0.5px] transition-transform' : 'transition-transform'}
            />
            <span className={`text-[10px] tracking-tight ${isHomeActive ? 'font-semibold' : 'font-medium'}`}>
              Home
            </span>
          </button>

          {/* Slot 1: Discover */}
          <button
            type="button"
            onClick={() => onNavigate('search', null)}
            aria-current={isSearchActive ? 'page' : undefined}
            className={`relative z-10 flex flex-col items-center justify-center h-full rounded-[14px] gap-0.5 transition-all cursor-pointer active:scale-90 ${
              isSearchActive ? 'text-[#1ED760]' : 'text-[#8E939E] hover:text-white'
            }`}
          >
            <Compass
              size={19}
              strokeWidth={isSearchActive ? 2.25 : 1.8}
              className={isSearchActive ? '-translate-y-[0.5px] transition-transform' : 'transition-transform'}
            />
            <span className={`text-[10px] tracking-tight ${isSearchActive ? 'font-semibold' : 'font-medium'}`}>
              Discover
            </span>
          </button>

          {/* Slot 2: Center Quick Import YouTube URL action */}
          <div className="relative z-10 flex items-center justify-center h-full">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              aria-label="Play or import YouTube URL"
              className="flex items-center justify-center w-11 h-11 rounded-[15px] bg-[#1ED760] text-[#05120A] shadow-[0_6px_18px_rgba(30,215,96,0.38),inset_0_1px_0_rgba(255,255,255,0.45)] active:scale-90 transition-transform cursor-pointer"
            >
              <Link2 size={19} strokeWidth={2.3} />
            </button>
          </div>

          {/* Slot 3: Library */}
          <button
            type="button"
            onClick={() => onNavigate('library', null)}
            aria-current={isLibraryActive ? 'page' : undefined}
            className={`relative z-10 flex flex-col items-center justify-center h-full rounded-[14px] gap-0.5 transition-all cursor-pointer active:scale-90 ${
              isLibraryActive ? 'text-[#1ED760]' : 'text-[#8E939E] hover:text-white'
            }`}
          >
            <Library
              size={19}
              strokeWidth={isLibraryActive ? 2.25 : 1.8}
              className={isLibraryActive ? '-translate-y-[0.5px] transition-transform' : 'transition-transform'}
            />
            <span className={`text-[10px] tracking-tight ${isLibraryActive ? 'font-semibold' : 'font-medium'}`}>
              Library
            </span>
          </button>

          {/* Slot 4: Liked */}
          <button
            type="button"
            onClick={() => onNavigate('playlist', 'liked')}
            aria-current={isLikedActive ? 'page' : undefined}
            className={`relative z-10 flex flex-col items-center justify-center h-full rounded-[14px] gap-0.5 transition-all cursor-pointer active:scale-90 ${
              isLikedActive ? 'text-[#1ED760]' : 'text-[#8E939E] hover:text-white'
            }`}
          >
            <span className="relative flex items-center justify-center">
              <Heart
                size={19}
                strokeWidth={isLikedActive ? 2.25 : 1.8}
                fill={isLikedActive ? 'currentColor' : 'none'}
                className={isLikedActive ? '-translate-y-[0.5px] transition-transform' : 'transition-transform'}
              />
              {likedCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold font-mono-num flex items-center justify-center leading-none ${
                    isLikedActive
                      ? 'bg-[#1ED760] text-[#05120A]'
                      : 'bg-[#1F242D] text-[#D1D5DB] border border-white/15'
                  }`}
                >
                  {likedLabel}
                </span>
              )}
            </span>
            <span className={`text-[10px] tracking-tight ${isLikedActive ? 'font-semibold' : 'font-medium'}`}>
              Liked
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
