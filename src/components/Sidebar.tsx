import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Heart,
  Home,
  Library,
  Link2,
  ListMusic,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
} from 'lucide-react';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { ViewTab } from '../types/music';
import { Artwork } from './Artwork';

interface SidebarProps {
  activeView: ViewTab;
  activePlaylistId: string | null;
  expanded: boolean;
  onToggleExpand: () => void;
  onNavigate: (view: ViewTab, playlistId?: string | null) => void;
  onOpenCreatePlaylist: () => void;
}

export function BrandMark({ size = 36 }: { size?: number }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const leftPupilRef = useRef<HTMLSpanElement>(null);
  const rightPupilRef = useRef<HTMLSpanElement>(null);
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const maxOffset = Math.max(2, size * 0.068);
    let rafId = 0;
    let latestX = 0;
    let latestY = 0;

    const applyPupils = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = latestX - cx;
      const dy = latestY - cy;
      const dist = Math.hypot(dx, dy);
      const tx = dist < 1 ? 0 : (dx / dist) * Math.min(1, dist / 140) * maxOffset;
      const ty = dist < 1 ? 0 : (dy / dist) * Math.min(1, dist / 140) * maxOffset;
      const transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      if (leftPupilRef.current) leftPupilRef.current.style.transform = transform;
      if (rightPupilRef.current) rightPupilRef.current.style.transform = transform;
    };

    const onPointerMove = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(applyPupils);
    };

    const onPointerLeave = () => {
      if (leftPupilRef.current) leftPupilRef.current.style.transform = 'translate3d(0, 0, 0)';
      if (rightPupilRef.current) rightPupilRef.current.style.transform = 'translate3d(0, 0, 0)';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const blinkInterval = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, 4600);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.clearInterval(blinkInterval);
    };
  }, [size]);

  const eyeW = Math.round(size * 0.28);
  const eyeH = Math.round(size * 0.31);
  const pupilSize = Math.max(4, Math.round(size * 0.145));

  return (
    <span
      ref={containerRef}
      className="inline-flex items-center justify-center rounded-full bg-[#1ED760] shrink-0 shadow-[0_0_20px_rgba(30,215,96,0.34),inset_0_-2px_5px_rgba(0,0,0,0.18)] select-none"
      style={{ width: size, height: size, gap: `${Math.max(2, Math.round(size * 0.08))}px` }}
      aria-label="Zloop Home"
    >
      {[leftPupilRef, rightPupilRef].map((pupilRef, eye) => (
        <span
          key={eye}
          className="relative flex items-center justify-center rounded-full bg-white overflow-hidden transition-transform duration-100"
          style={{
            width: eyeW,
            height: eyeH,
            transform: blinking ? 'scaleY(0.12)' : 'scaleY(1)',
          }}
        >
          <span
            ref={pupilRef}
            className="rounded-full bg-[#060708] will-change-transform"
            style={{
              width: pupilSize,
              height: pupilSize,
              transform: 'translate3d(0, 0, 0)',
            }}
          />
        </span>
      ))}
    </span>
  );
}

function RailTooltip({ text, show }: { text: string; show: boolean }) {
  if (!show) return null;
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-[#14171D] border border-white/12 shadow-[0_12px_28px_rgba(0,0,0,0.65)] text-[11.5px] font-medium text-white whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150"
    >
      {text}
    </span>
  );
}

export function Sidebar({
  activeView,
  activePlaylistId,
  expanded,
  onToggleExpand,
  onNavigate,
  onOpenCreatePlaylist,
}: SidebarProps) {
  const { setIsAddModalOpen, playlists, likedTracks } = usePlayer();

  const navItems: Array<{
    id: string;
    label: string;
    badge?: number;
    icon: typeof Home;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: activeView === 'home' && !activePlaylistId,
      onClick: () => onNavigate('home', null),
    },
    {
      id: 'search',
      label: 'Discover',
      icon: Compass,
      active: activeView === 'search' || activeView === 'artist',
      onClick: () => onNavigate('search', null),
    },
    {
      id: 'library',
      label: 'Library',
      icon: Library,
      active: activeView === 'library',
      onClick: () => onNavigate('library', null),
    },
    {
      id: 'liked',
      label: 'Liked Tracks',
      badge: likedTracks.length > 0 ? likedTracks.length : undefined,
      icon: Heart,
      active: activeView === 'playlist' && activePlaylistId === 'liked',
      onClick: () => onNavigate('playlist', 'liked'),
    },
  ];

  const quickPlaylists = [
    ...playlists.map((pl) => ({
      id: pl.id,
      name: pl.name,
      cover: pl.coverUrl || pl.tracks[0]?.thumbnail || '',
      count: pl.tracks.length,
    })),
    ...CURATED_PLAYLISTS.map((pl) => ({
      id: pl.id,
      name: pl.name,
      cover: pl.coverUrl,
      count: pl.tracks.length,
    })),
  ].slice(0, expanded ? 8 : 5);

  return (
    <aside
      aria-label="Sidebar navigation"
      className={`hidden lg:flex fixed top-3 left-3 bottom-[94px] z-20 flex-col rounded-[20px] bg-[#0B0D12]/88 backdrop-blur-xl border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_48px_rgba(0,0,0,0.65)] transition-[width] duration-200 ease-out pt-4 pb-3 ${
        expanded ? 'w-[228px] px-3' : 'w-[68px] items-center px-2.5'
      }`}
    >
      {/* Brand header (green circle with mouse-tracking eyes) */}
      <div
        className={`flex items-center mb-5 shrink-0 ${
          expanded ? 'justify-between px-1.5' : 'justify-center'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigate('home', null)}
          className="flex items-center gap-2.5 cursor-pointer transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1ED760] rounded-full"
          aria-label="Zloop Home"
        >
          <BrandMark size={38} />
          {expanded && (
            <div className="text-left leading-none">
              <p className="font-display text-[15px] font-bold tracking-tight text-white">
                Zloop
              </p>
              <p className="text-[10.5px] text-[#7E8390] mt-0.5 font-medium">Music Player</p>
            </div>
          )}
        </button>

        {expanded && (
          <button
            type="button"
            onClick={onToggleExpand}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7E8390] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>

      {/* Primary navigation */}
      <nav className={`flex flex-col gap-1 w-full shrink-0 ${expanded ? '' : 'items-center'}`} aria-label="Main navigation">
        {navItems.map(({ id, label, badge, icon: Icon, active, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            aria-label={label}
            className={`group relative h-10 rounded-xl flex items-center transition-all duration-150 cursor-pointer ${
              expanded ? 'w-full px-3 gap-3 justify-start' : 'w-11 justify-center'
            } ${
              active
                ? 'text-white bg-white/[0.095] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-[#868B96] hover:text-white hover:bg-white/[0.055]'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className={`absolute top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-[#1ED760] shadow-[0_0_12px_rgba(30,215,96,0.85)] ${
                  expanded ? '-left-3' : '-left-2.5'
                }`}
              />
            )}
            <Icon
              size={19}
              strokeWidth={active ? 2.2 : 1.8}
              className={`shrink-0 ${active && id === 'liked' ? 'text-[#1ED760]' : active ? 'text-white' : ''}`}
              fill={(id === 'liked' || id === 'home') && active ? 'currentColor' : 'none'}
            />
            {expanded && (
              <>
                <span className="text-[13px] font-medium truncate flex-1 text-left">{label}</span>
                {badge !== undefined && (
                  <span className="text-[11px] font-mono-num text-[#8E929B] shrink-0">
                    {badge}
                  </span>
                )}
              </>
            )}
            <RailTooltip
              text={badge !== undefined ? `${label} · ${badge}` : label}
              show={!expanded}
            />
          </button>
        ))}
      </nav>

      {/* Hairline Divider */}
      <div className={`my-3 h-px bg-white/[0.07] shrink-0 ${expanded ? 'w-full' : 'w-7'}`} />

      {/* Quick Action: Import YouTube URL */}
      <div className={`flex flex-col gap-1 w-full shrink-0 ${expanded ? '' : 'items-center'}`}>
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          aria-label="Play YouTube URL"
          className={`group relative h-10 rounded-xl flex items-center text-[#868B96] hover:text-[#1ED760] hover:bg-[#1ED760]/[0.09] transition-colors cursor-pointer ${
            expanded ? 'w-full px-3 gap-3 justify-start' : 'w-11 justify-center'
          }`}
        >
          <Link2 size={18} strokeWidth={1.85} className="shrink-0" />
          {expanded && <span className="text-[13px] font-medium truncate">Import URL</span>}
          <RailTooltip text="Play or import YouTube URL" show={!expanded} />
        </button>

        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          aria-label="Create new playlist"
          className={`group relative h-10 rounded-xl flex items-center text-[#868B96] hover:text-white hover:bg-white/[0.055] transition-colors cursor-pointer ${
            expanded ? 'w-full px-3 gap-3 justify-start' : 'w-11 justify-center'
          }`}
        >
          <Plus size={18} strokeWidth={2} className="shrink-0" />
          {expanded && <span className="text-[13px] font-medium truncate">New Playlist</span>}
          <RailTooltip text="New Playlist" show={!expanded} />
        </button>
      </div>

      {/* Hairline Divider */}
      <div className={`my-3 h-px bg-white/[0.07] shrink-0 ${expanded ? 'w-full' : 'w-7'}`} />

      {/* Quick Playlist Jumpers */}
      {expanded && (
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B707B] shrink-0">
          Playlists
        </p>
      )}
      <div
        className={`flex-1 min-h-0 flex flex-col gap-1.5 w-full ${
          expanded ? 'overflow-y-auto no-scrollbar pr-0.5' : 'items-center overflow-visible'
        }`}
      >
        {quickPlaylists.map((pl) => {
          const isCurrent = activeView === 'playlist' && activePlaylistId === pl.id;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => onNavigate('playlist', pl.id)}
              aria-label={`Open playlist ${pl.name}`}
              className={`group relative flex items-center rounded-xl transition-all duration-150 cursor-pointer shrink-0 ${
                expanded
                  ? `w-full p-1.5 gap-2.5 text-left ${
                      isCurrent
                        ? 'bg-[#1ED760]/[0.12] text-white'
                        : 'text-[#B4B9C4] hover:bg-white/[0.055] hover:text-white'
                    }`
                  : `w-10 h-10 justify-center ${
                      isCurrent
                        ? 'ring-2 ring-[#1ED760] shadow-[0_0_14px_rgba(30,215,96,0.35)]'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`
              }`}
            >
              {isCurrent && !expanded && (
                <span
                  aria-hidden="true"
                  className="absolute -left-3 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-[#1ED760] shadow-[0_0_10px_rgba(30,215,96,0.85)]"
                />
              )}
              {pl.cover ? (
                <Artwork
                  src={pl.cover}
                  alt={pl.name}
                  className={expanded ? 'w-9 h-9 shrink-0' : 'w-10 h-10'}
                  rounded="rounded-[10px]"
                  sizeHint="sm"
                />
              ) : (
                <span
                  className={`${
                    expanded ? 'w-9 h-9' : 'w-10 h-10'
                  } rounded-[10px] bg-white/[0.07] text-[#9CA3AF] flex items-center justify-center shrink-0`}
                >
                  <ListMusic size={15} />
                </span>
              )}
              {expanded && (
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[12.5px] font-medium truncate leading-tight ${
                      isCurrent ? 'text-[#1ED760]' : 'text-white'
                    }`}
                  >
                    {pl.name}
                  </p>
                  <p className="text-[10.5px] text-[#7E8390] font-mono-num truncate mt-0.5">
                    {pl.count} tracks
                  </p>
                </div>
              )}
              <RailTooltip text={`${pl.name} · ${pl.count} tracks`} show={!expanded} />
            </button>
          );
        })}
      </div>

      {/* Expand rail button (when collapsed) */}
      {!expanded && (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label="Expand sidebar"
          className="group relative mt-2 w-10 h-9 rounded-xl flex items-center justify-center text-[#6F7480] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
        >
          <PanelLeftOpen size={16} />
          <RailTooltip text="Expand sidebar" show />
        </button>
      )}
    </aside>
  );
}
