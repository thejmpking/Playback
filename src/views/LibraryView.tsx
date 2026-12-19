import { Heart, Link2, ListMusic, Plus } from 'lucide-react';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';
import { IcerodeAd } from '../components/IcerodeAd';

interface LibraryViewProps {
  onOpenPlaylist: (playlistId: string) => void;
  onOpenCreatePlaylist: () => void;
}

export function LibraryView({ onOpenPlaylist, onOpenCreatePlaylist }: LibraryViewProps) {
  const { playlists, likedTracks, history, clearHistory, setIsAddModalOpen } = usePlayer();

  return (
    <div className="space-y-9 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Your Library</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Saved locally in your browser. Import any public YouTube playlist or create your own mixes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-medium text-white flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Link2 size={15} />
            <span>Import YouTube</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreatePlaylist}
            className="h-10 px-4 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] text-[#060708] text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus size={16} />
            <span>New Playlist</span>
          </button>
        </div>
      </div>

      {/* Playlists Grid */}
      <section>
        <h2 className="font-display text-lg font-semibold text-white mb-4">Playlists</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {/* Liked Tracks Card */}
          <button
            type="button"
            onClick={() => onOpenPlaylist('liked')}
            className="flex items-center gap-4 p-3.5 rounded-2xl bg-gradient-to-br from-[#1ED760]/20 via-[#191B23] to-[#111214] border border-[#1ED760]/25 hover:border-[#1ED760]/45 text-left transition-colors cursor-pointer"
          >
            <div className="w-14 h-14 rounded-xl bg-[#1ED760] text-[#060708] flex items-center justify-center shrink-0">
              <Heart size={24} fill="currentColor" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold text-white truncate">Liked Tracks</p>
              <p className="text-xs text-[#D1D5DB] mt-0.5 font-mono-num">
                {likedTracks.length} {likedTracks.length === 1 ? 'track' : 'tracks'}
              </p>
            </div>
          </button>

          {/* Custom User Playlists */}
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onOpenPlaylist(pl.id)}
              className="surface-card-interactive flex items-center gap-4 p-3.5 rounded-2xl text-left cursor-pointer"
            >
              {pl.coverUrl || pl.tracks[0]?.thumbnail ? (
                <Artwork
                  src={pl.coverUrl || pl.tracks[0]?.thumbnail}
                  alt={pl.name}
                  className="w-14 h-14"
                  rounded="rounded-xl"
                  sizeHint="md"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-white/[0.06] text-[#9CA3AF] flex items-center justify-center shrink-0">
                  <ListMusic size={22} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-semibold text-white truncate">{pl.name}</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">
                  <span className="font-mono-num">{pl.tracks.length} tracks</span>
                  {pl.description && (
                    <>
                      <span aria-hidden="true" className="mx-1.5 text-white/25">
                        ·
                      </span>
                      <span>{pl.description}</span>
                    </>
                  )}
                </p>
              </div>
            </button>
          ))}

          {/* Curated collections quick access */}
          {CURATED_PLAYLISTS.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onOpenPlaylist(pl.id)}
              className="surface-card-interactive flex items-center gap-4 p-3.5 rounded-2xl text-left cursor-pointer"
            >
              <Artwork src={pl.coverUrl} alt={pl.name} className="w-14 h-14" rounded="rounded-xl" sizeHint="md" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-semibold text-white truncate">{pl.name}</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">
                  <span>Curated</span>
                  <span aria-hidden="true" className="mx-1.5 text-white/25">
                    ·
                  </span>
                  <span className="font-mono-num">{pl.tracks.length} tracks</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Sponsored Widget */}
      <IcerodeAd variant="strip" />

      {/* Listening History */}
      {history.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-white">Recently Played</h2>
            <button
              type="button"
              onClick={clearHistory}
              className="text-xs font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              Clear history
            </button>
          </div>
          <div className="surface-card rounded-2xl divide-y divide-white/[0.05] px-1 sm:px-2 py-1">
            {history.slice(0, 10).map((track, idx) => (
              <TrackRow key={`lib-hist-${track.id}`} track={track} index={idx} contextQueue={history} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
