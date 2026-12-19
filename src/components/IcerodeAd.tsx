import { ArrowUpRight, Globe, ShieldCheck, X, Zap } from 'lucide-react';
import { useId, useState } from 'react';

interface IcerodeAdProps {
  variant?: 'banner' | 'strip' | 'compact';
  className?: string;
}

function IcerodeMark({ size = 20 }: { size?: number }) {
  const gradId = `icerode-hex-${useId().replace(/:/g, '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2L20.5 6.9V17.1L12 22L3.5 17.1V6.9L12 2Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.22"
        stroke={`url(#${gradId})`}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.5L16.2 9V14L12 16.5L7.8 14V9L12 6.5Z"
        fill={`url(#${gradId})`}
      />
      <defs>
        <linearGradient id={gradId} x1="3.5" y1="2" x2="20.5" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7DD3FC" />
          <stop offset="0.55" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#0284C7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const ICERODE_URL = 'https://icerode.com';

export function IcerodeAd({ variant = 'banner', className = '' }: IcerodeAdProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  if (variant === 'compact') {
    return (
      <div
        className={`relative rounded-xl overflow-hidden border border-[#38BDF8]/25 bg-gradient-to-br from-[#0A1926]/95 via-[#0B1118]/96 to-[#090B0F]/98 p-3 shadow-[inset_0_1px_0_rgba(125,211,252,0.14)] ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 w-24 h-24 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, transparent 70%)' }}
        />
        <div className="relative flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <IcerodeMark size={18} />
            <span className="font-display text-xs font-bold tracking-[0.06em] text-white">ICERODE</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[9.5px] font-medium uppercase tracking-wider text-[#7DD3FC]/75">
              Ad
            </span>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-0.5 rounded text-[#6B7280] hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss advertisement"
            >
              <X size={12} />
            </button>
          </div>
        </div>

        <p className="relative text-[12px] font-medium text-[#E5E7EB] leading-snug">
          Fast web hosting for small sites & stores
        </p>
        <p className="relative text-[11px] text-[#9CA3AF] mt-1">
          Free SSL, Global CDN & 1-click WordPress from <span className="text-[#7DD3FC] font-semibold">$1.99/mo</span>.
        </p>

        <a
          href={ICERODE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-2.5 w-full h-8 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] active:scale-[0.98] text-[#05101A] text-xs font-semibold flex items-center justify-center gap-1 transition-all"
        >
          <span>Explore icerode.com</span>
          <ArrowUpRight size={13} />
        </a>
      </div>
    );
  }

  if (variant === 'strip') {
    return (
      <div
        className={`group relative rounded-2xl overflow-hidden border border-[#38BDF8]/24 bg-gradient-to-br sm:bg-gradient-to-r from-[#0A1826]/94 via-[#0C131C]/95 to-[#0B0D12]/98 p-3.5 sm:px-5 sm:py-3.5 shadow-[inset_0_1px_0_rgba(125,211,252,0.14),0_12px_30px_-20px_rgba(14,165,233,0.45)] ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-10 sm:top-1/2 sm:-translate-y-1/2 w-44 h-44 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 70%)' }}
        />

        {/* Pinned top-right dismiss on mobile so copy keeps full width */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="sm:hidden absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-lg flex items-center justify-center text-[#7D8C9E] hover:text-white active:bg-white/10 transition-colors cursor-pointer"
          aria-label="Dismiss advertisement"
        >
          <X size={15} />
        </button>

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1 pr-7 sm:pr-0">
            <div className="w-10 h-10 rounded-xl bg-[#0EA5E9]/15 border border-[#38BDF8]/28 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <IcerodeMark size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-[13.5px] sm:text-sm font-bold tracking-[0.05em] text-white">
                  ICERODE
                </span>
                <span className="text-[9.5px] sm:text-[10px] font-medium uppercase tracking-wider text-[#7DD3FC]/75">
                  Sponsored
                </span>
              </div>
              <p className="text-[12px] leading-relaxed text-[#B2C2D4] mt-0.5">
                Launch your website or store from{' '}
                <span className="text-[#38BDF8] font-semibold">$1.99/mo</span> with free SSL, Global CDN & 1-click WordPress.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={ICERODE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto h-10 sm:h-9 px-4 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] active:scale-[0.98] text-[#05101A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shadow-[0_8px_22px_-10px_rgba(56,189,248,0.65)]"
            >
              <span>Visit icerode.com</span>
              <ArrowUpRight size={14} />
            </a>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-[#6B7280] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              aria-label="Dismiss advertisement"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: Hero 'banner' widget (tuned cleanly for both mobile cards and desktop wide rows)
  return (
    <section
      aria-label="Sponsored advertisement"
      className={`group relative rounded-2xl overflow-hidden border border-[#38BDF8]/28 bg-gradient-to-br from-[#081A2A]/95 via-[#0B121B]/96 to-[#090B10]/98 p-4 sm:p-6 shadow-[inset_0_1px_0_rgba(125,211,252,0.16),0_20px_50px_-26px_rgba(14,165,233,0.55)] ${className}`}
    >
      {/* Subtle static icy-blue ambient glows (zero blur animation cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-14 -top-14 w-60 sm:w-72 h-60 sm:h-72 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.24) 0%, transparent 68%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-20 sm:right-8 w-56 sm:w-64 h-56 sm:h-64 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.18) 0%, transparent 70%)' }}
      />

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-10 w-8 h-8 rounded-lg flex items-center justify-center text-[#7D8C9E] hover:text-white active:bg-white/10 sm:hover:bg-white/[0.08] transition-colors cursor-pointer"
        aria-label="Dismiss advertisement"
      >
        <X size={15} />
      </button>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 lg:pr-10">
        <div className="space-y-3 max-w-xl">
          {/* Header brand row reserves only top-right dismiss space on mobile */}
          <div className="flex items-center gap-2.5 pr-9 lg:pr-0">
            <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg bg-[#0EA5E9]/16 border border-[#38BDF8]/30 flex items-center justify-center shrink-0">
              <IcerodeMark size={19} />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2.5 leading-tight">
              <span className="font-display text-sm font-bold tracking-[0.08em] text-white">
                ICERODE
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#7DD3FC]/80">
                Sponsored
              </span>
            </div>
          </div>

          <h3 className="font-display text-[19px] sm:text-2xl font-bold text-white tracking-tight leading-snug">
            Fast, reliable web hosting starting at{' '}
            <span className="text-[#38BDF8] whitespace-nowrap">$1.99/mo</span>
          </h3>

          <p className="text-[12.5px] sm:text-[13px] text-[#A8B8CA] leading-relaxed">
            Built for small websites and online stores with a clean control panel, business email, and instant setup.
          </p>

          {/* Structured 3-column mini feature strip on mobile, relaxed inline row on tablet/desktop */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-x-5 sm:gap-y-2 pt-0.5">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-1.5 rounded-xl sm:rounded-none bg-white/[0.035] sm:bg-transparent border border-white/[0.06] sm:border-0 px-2 py-2 sm:p-0 text-center sm:text-left">
              <ShieldCheck size={14} className="text-[#38BDF8] shrink-0" />
              <span className="text-[10.5px] sm:text-[11.5px] text-[#CBE4F9] leading-tight">
                Free SSL
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-1.5 rounded-xl sm:rounded-none bg-white/[0.035] sm:bg-transparent border border-white/[0.06] sm:border-0 px-2 py-2 sm:p-0 text-center sm:text-left">
              <Globe size={14} className="text-[#38BDF8] shrink-0" />
              <span className="text-[10.5px] sm:text-[11.5px] text-[#CBE4F9] leading-tight">
                Global CDN
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-1.5 rounded-xl sm:rounded-none bg-white/[0.035] sm:bg-transparent border border-white/[0.06] sm:border-0 px-2 py-2 sm:p-0 text-center sm:text-left">
              <Zap size={14} className="text-[#38BDF8] shrink-0" />
              <span className="text-[10.5px] sm:text-[11.5px] text-[#CBE4F9] leading-tight">
                1-Click WP
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-start lg:items-end gap-2 shrink-0 pt-0.5 sm:pt-0">
          <a
            href={ICERODE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] active:scale-[0.98] text-[#05101A] text-[13.5px] sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-[0_10px_28px_-8px_rgba(56,189,248,0.65)] sm:hover:-translate-y-0.5 whitespace-nowrap"
          >
            <span>Get Hosting at icerode.com</span>
            <ArrowUpRight size={16} />
          </a>
          <span className="text-[11px] text-[#7D93A8]">icerode.com · Scalable hosting plans</span>
        </div>
      </div>
    </section>
  );
}
