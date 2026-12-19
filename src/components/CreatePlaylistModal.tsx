import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

interface CreatePlaylistModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (playlistId: string) => void;
}

export function CreatePlaylistModal({ open, onClose, onCreated }: CreatePlaylistModalProps) {
  const { createPlaylist } = usePlayer();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createPlaylist(name, description);
    setName('');
    setDescription('');
    onClose();
    if (onCreated) onCreated(created.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create playlist"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#13151A] border border-white/12 shadow-[0_28px_72px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto -mt-2 mb-4" />
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-white">New Playlist</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playlist-name" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Name
            </label>
            <input
              id="playlist-name"
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late Night Coding"
              className="w-full h-11 px-3.5 rounded-xl bg-[#060708] border border-white/10 focus:border-[#1ED760] focus:outline-none text-sm text-white placeholder:text-[#6B7280]"
            />
          </div>

          <div>
            <label htmlFor="playlist-desc" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Description (optional)
            </label>
            <input
              id="playlist-desc"
              type="text"
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ambient electronics and calm beats"
              className="w-full h-11 px-3.5 rounded-xl bg-[#060708] border border-white/10 focus:border-[#1ED760] focus:outline-none text-sm text-white placeholder:text-[#6B7280]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-medium text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="h-10 px-5 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] disabled:opacity-45 text-[#060708] text-sm font-semibold cursor-pointer"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
