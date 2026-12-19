import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus, Check, Heart, ListMusic, Loader2, Play, Shuffle, Trash2 } from 'lucide-react';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Playlist, PlaylistImportResponse } from '../types/music';
import { formatTime } from '../utils/youtube';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';

interface PlaylistDetailViewProps {
  playlistId: string;
  onBack: () => void;
  onSavedPlaylist?: (savedPlaylistId: string) => void;
}

export function PlaylistDetailView({ playlistId, onBack, onSavedPlaylist }: PlaylistDetailViewProps) {
  const { playlists, likedTracks, playTrack, createPlaylist, removeTrackFromPlaylist, deletePlaylist, showToast } =
    usePlayer();

  const isRemoteYouTube = playlistId.startsWith('yt:');
  const remoteListId = isRemoteYouTube ? playlistId.slice(3) : '';
  const isLikedView = playlistId === 'liked';
  const curated = CURATED_PLAYLISTS.find((p) => p.id === playlistId);
  const custom = playlists.find((p) => p.id === playlistId);

  const [remotePlaylist, setRemotePlaylist] = useState<Playlist | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (!isRemoteYouTube || !remoteListId) {
      setRemotePlaylist(null);
      setRemoteError(null);
      return;
    }
    const ctrl = new AbortController();
    setRemoteLoading(true);
    setRemoteError(null);
    setSavedFlag(false);

    fetch(`/api/youtube/playlist?list=${encodeURIComponent(remoteListId)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data: PlaylistImportResponse) => {
        if (data.tracks && data.tracks.length > 0) {
          setRemotePlaylist({
            id: playlistId,
            name: data.title || 'YouTube Playlist',
            description: `Public YouTube playlist by ${data.author || 'YouTube'}.`,
            coverUrl: data.tracks[0]?.thumbnail,
            tracks: data.tracks.map((t) => ({ ...t, source: 'imported' as const })),
            createdAt: Date.now(),
            isSystem: true,
          });
        } else {
          setRemoteError(data.message || 'This YouTube playlist could not be loaded or may be private.');
        }
      })
      .catch(() => {
        setRemoteError('Unable to reach YouTube to load this playlist right now.');
      })
      .finally(() => {
        setRemoteLoading(false);
      });

    return () => ctrl.abort();
  }, [isRemoteYouTube, remoteListId, playlistId]);

  const playlist: Playlist | null = isRemoteYouTube
    ? remotePlaylist
    : isLikedView
      ? {
          id: 'liked',
          name: 'Liked Tracks',
          description: 'Songs and YouTube videos you saved for quick replay.',
          tracks: likedTracks,
          createdAt: 0,
          isSystem: true,
        }
      : curated || custom || null;

  if (remoteLoading) {
    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-white cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-3 py-12 text-sm text-[#A0A4AD]">
          <Loader2 size={20} className="animate-spin text-[#1ED760]" />
          <span>Loading playlist tracks from YouTube...</span>
        </div>
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="py-16 text-center">
        <p className="text-base text-white font-medium">{remoteError || 'Playlist not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 rounded-xl bg-white/[0.08] text-sm text-white hover:bg-white/[0.14] cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  const totalSeconds = playlist.tracks.reduce((acc, t) => acc + (t.durationSeconds || 0), 0);
  const isCustomEditable = Boolean(custom && !custom.isSystem);

  const handlePlayAll = () => {
    if (playlist.tracks.length > 0) {
      playTrack(playlist.tracks[0], playlist.tracks, 0);
    }
  };

  const handleShufflePlay = () => {
    if (playlist.tracks.length === 0) return;
    const shuffled = [...playlist.tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled, 0);
  };

  const handleSaveToLibrary = () => {
    if (!playlist || playlist.tracks.length === 0 || savedFlag) return;
    const saved = createPlaylist(playlist.name, playlist.description, playlist.tracks);
    setSavedFlag(true);
    showToast(`Saved "${saved.name}" to your Library`, 'accent');
    if (onSavedPlaylist) onSavedPlaylist(saved.id);
  };

  return (
    <div className="space-y-8 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Back</span>
      </button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-6">
        {isLikedView ? (
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl bg-gradient-to-br from-[#1ED760] to-[#0B7A33] text-[#060708] flex items-center justify-center shrink-0 shadow-2xl">
            <Heart size={56} fill="currentColor" />
          </div>
        ) : playlist.coverUrl || playlist.tracks[0]?.thumbnail ? (
          <Artwork
            src={playlist.coverUrl || playlist.tracks[0]?.thumbnail}
            alt={playlist.name}
            className="w-36 h-36 sm:w-44 sm:h-44 shadow-2xl border border-white/10"
            rounded="rounded-2xl"
            sizeHint="lg"
          />
        ) : (
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl bg-[#111214] border border-white/10 text-white/30 flex items-center justify-center shrink-0">
            <ListMusic size={44} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#1ED760] mb-1">
            {isRemoteYouTube
              ? 'YouTube Playlist'
              : isLikedView
                ? 'Saved Collection'
                : playlist.isSystem
                  ? 'Curated Session'
                  : 'Playlist'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-[#9CA3AF] mt-2 max-w-xl">{playlist.description}</p>
          )}
          <p className="text-xs text-[#9CA3AF] mt-3 font-mono-num">
            <span>
              {playlist.tracks.length} {playlist.tracks.length === 1 ? 'track' : 'tracks'}
            </span>
            {totalSeconds > 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-white/25">
                  ·
                </span>
                <span>{formatTime(totalSeconds)}</span>
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 mt-5">
            <button
              type="button"
              disabled={playlist.tracks.length === 0}
              onClick={handlePlayAll}
              className="h-11 px-5 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] disabled:opacity-40 text-[#060708] text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Play size={16} fill="currentColor" />
              <span>Play all</span>
            </button>
            <button
              type="button"
              disabled={playlist.tracks.length === 0}
              onClick={handleShufflePlay}
              className="h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-40 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
            >
              <Shuffle size={15} />
              <span>Shuffle</span>
            </button>

            {isRemoteYouTube && (
              <button
                type="button"
                onClick={handleSaveToLibrary}
                disabled={savedFlag}
                className="h-11 px-4 rounded-xl bg-[#111214] border border-white/15 hover:border-[#1ED760]/60 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
              >
                {savedFlag ? <Check size={15} className="text-[#1ED760]" /> : <BookmarkPlus size={15} />}
                <span>{savedFlag ? 'Saved' : 'Save to Library'}</span>
              </button>
            )}

            {isCustomEditable && (
              <button
                type="button"
                onClick={() => {
                  deletePlaylist(playlist.id);
                  onBack();
                }}
                className="h-11 px-4 rounded-xl text-rose-400 hover:bg-rose-500/10 text-sm font-medium flex items-center gap-2 cursor-pointer"
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tracks List */}
      {playlist.tracks.length === 0 ? (
        <div className="py-14 text-center rounded-2xl bg-[#111214] border border-white/[0.06]">
          <ListMusic size={28} className="mx-auto text-white/25 mb-3" />
          <p className="text-sm font-medium text-white">No tracks here yet</p>
          <p className="text-xs text-[#8A8F9B] mt-1">
            {isLikedView
              ? 'Tap the heart icon on any track to save it here.'
              : 'Use the menu on any search result to add tracks to this playlist.'}
          </p>
        </div>
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
          {playlist.tracks.map((track, idx) => (
            <TrackRow
              key={`${playlist.id}-${track.id}-${idx}`}
              track={track}
              index={idx}
              contextQueue={playlist.tracks}
              onRemoveFromPlaylist={
                isCustomEditable ? () => removeTrackFromPlaylist(playlist.id, track.id) : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
