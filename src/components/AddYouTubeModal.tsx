import { useState, type FormEvent } from 'react';
import { Link2, Loader2, Play, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

export function AddYouTubeModal() {
  const { isAddModalOpen, setIsAddModalOpen, playOrImportYouTubeInput } = usePlayer();
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  if (!isAddModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || loading) return;
    setLoading(true);
    setFeedback(null);
    const res = await playOrImportYouTubeInput(urlInput);
    setLoading(false);
    setFeedback(res);
    if (res.ok) {
      setUrlInput('');
      window.setTimeout(() => {
        setIsAddModalOpen(false);
        setFeedback(null);
      }, 650);
    }
  };

  const quickExamples = [
    { label: 'Lofi Hip Hop Radio', value: 'https://www.youtube.com/watch?v=rFZHOHl-L8A' },
    { label: 'Synthwave Radio', value: 'https://www.youtube.com/watch?v=4xDzrJKXOOY' },
    { label: '1 A.M Study Session', value: 'https://www.youtube.com/watch?v=lTRiuFIWV54' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Play from YouTube link"
      onClick={() => setIsAddModalOpen(false)}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#13151A] border border-white/12 shadow-[0_28px_72px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto -mt-2 mb-4" />

        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">Play from YouTube</h2>
            <p className="text-sm text-[#9CA3AF] mt-1">
              Paste any YouTube video, music link, or public playlist URL to stream it automatically as music.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(false)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Link2 size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A8F9B]" />
            <input
              type="text"
              autoFocus
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="https://www.youtube.com/watch?v=... or playlist URL"
              className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#060708] border border-white/10 focus:border-[#1ED760] focus:outline-none text-sm text-white placeholder:text-[#6B7280]"
            />
          </div>

          {feedback && (
            <p className={`text-xs ${feedback.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
              {feedback.message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !urlInput.trim()}
            className="w-full h-12 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] disabled:opacity-45 text-[#060708] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Loading from YouTube...</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" />
                <span>Stream as music</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/[0.08]">
          <p className="text-xs text-[#8A8F9B] mb-2.5">Try a quick link</p>
          <div className="flex flex-wrap gap-2">
            {quickExamples.map((ex) => (
              <button
                key={ex.value}
                type="button"
                onClick={() => setUrlInput(ex.value)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-[#D1D5DB] transition-colors cursor-pointer whitespace-nowrap"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
