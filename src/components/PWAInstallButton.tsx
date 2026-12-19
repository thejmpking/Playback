import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        title="Install Zloop app"
        aria-label="Install Zloop app"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-[#1ED760] hover:bg-[#1ED760]/12 transition-colors cursor-pointer shrink-0"
      >
        <Download size={17} />
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install Zloop on iPhone or iPad"
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#14161A] border border-white/10 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Install Zloop</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Add Zloop to your Home Screen for fullscreen playback and instant launch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-lg text-[#8E929B] hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-[#E5E7EB]">
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#1ED760]/15 text-[#1ED760] text-xs font-semibold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5">
                  Tap <Share size={14} className="text-[#1ED760]" /> <strong>Share</strong> in Safari
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#1ED760]/15 text-[#1ED760] text-xs font-semibold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Choose <strong>Add to Home Screen</strong>
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-10 rounded-xl bg-[#1ED760] hover:bg-[#3BE477] text-[#060708] text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
