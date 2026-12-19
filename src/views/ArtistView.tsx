import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Play, Shuffle, User } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { ArtistProfileResponse } from '../types/music';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';

interface ArtistViewProps {
  artistName: string;
  onBack: () => void;
  onOpenPlaylist: (playlistId: string) => void;
}

export function ArtistView({ artistName, onBack, onOpenPlaylist }: ArtistViewProps) {
  const { playTrack } = usePlayer();
  const [profile, setProfile] = useState<ArtistProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setProfile(null);

    fetch(`/api/youtube/artist?name=${encodeURIComponent(artistName)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((json: ArtistProfileResponse) => setProfile(json))
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setProfile({ name: artistName, banner: '', tracks: [], playlists: [], source: 'fallback' });
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
  }, [artistName]);

  const handlePlayAll = () => {
    if (profile && profile.tracks.length > 0) {
      playTrack(profile.tracks[0], profile.tracks, 0);
    }
  };

  const handleShuffle = () => {
    if (!profile || profile.tracks.length === 0) return;
    const shuffled = [...profile.tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled, 0);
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

      {/* Artist Hero */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-6">
        {profile?.banner ? (
          <Artwork
            src={profile.banner}
            alt={artistName}
            className="w-32 h-32 sm:w-40 sm:h-40 shadow-2xl border border-white/10 shrink-0"
            rounded="rounded-full"
            sizeHint="lg"
          />
        ) : (
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-[#111214] border border-white/10 flex items-center justify-center text-white/30 shrink-0">
            <User size={44} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#1ED760] mb-1">Artist / Channel</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight truncate">
            {artistName}
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-2 font-mono-num">
            {loading
              ? 'Loading YouTube discography...'
              : `${profile?.tracks.length || 0} tracks · ${profile?.playlists.length || 0} playlists`}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 mt-5">
            <button
              type="button"
              disabled={!profile || profile.tracks.length === 0}
              onClick={handlePlayAll}
              className="h-11 px-5 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] disabled:opacity-40 text-[#060708] text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Play size={16} fill="currentColor" />
              <span>Play top songs</span>
            </button>
            <button
              type="button"
              disabled={!profile || profile.tracks.length === 0}
              onClick={handleShuffle}
              className="h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-40 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
            >
              <Shuffle size={15} />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 py-12 text-sm text-[#A0A4AD]">
          <Loader2 size={20} className="animate-spin text-[#1ED760]" />
          <span>Finding top tracks and mixes by {artistName}...</span>
        </div>
      ) : (
        <>
          {/* Top Tracks */}
          <section>
            <h2 className="font-display text-lg font-semibold text-white mb-3">Popular Tracks</h2>
            {profile && profile.tracks.length > 0 ? (
              <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
                {profile.tracks.map((track, idx) => (
                  <TrackRow key={`${track.id}-${idx}`} track={track} index={idx} contextQueue={profile.tracks} />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center rounded-2xl bg-[#111214] border border-white/[0.06] text-sm text-[#9CA3AF]">
                No YouTube tracks found for {artistName} right now.
              </div>
            )}
          </section>

          {/* Artist Playlists & Mixes */}
          {profile && profile.playlists.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold text-white mb-4">Playlists & Mixes</h2>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.playlists.map((pl) => (
                  <button
                    key={pl.playlistId}
                    type="button"
                    onClick={() => onOpenPlaylist(`yt:${pl.playlistId}`)}
                    className="group surface-card-interactive flex flex-col p-3 rounded-2xl text-left cursor-pointer"
                  >
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#181A1F] mb-3">
                      <Artwork
                        src={pl.thumbnail}
                        alt={pl.title}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                        rounded="rounded-xl"
                        sizeHint="md"
                      />
                      <span className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-[#1ED760] text-[#060708] shadow-xl flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                        <Play size={15} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white line-clamp-1">{pl.title}</p>
                    <p className="text-xs text-[#8E929B] mt-1 truncate">{pl.trackCount}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
