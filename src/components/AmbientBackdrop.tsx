import { memo } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useArtworkPalette } from '../hooks/useArtworkPalette';

/**
 * Zero-blur, GPU-composited floating ambient gradient backdrop.
 * Dynamically tints its radial glows to match the playing track's cover art.
 */
export const AmbientBackdrop = memo(function AmbientBackdrop() {
  const { isPlaying, currentTrack } = usePlayer();
  const palette = useArtworkPalette(currentTrack?.thumbnail);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050607] ${
        isPlaying ? 'ambient-playing' : ''
      }`}
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {/* Top-left primary cover-tinted studio glow */}
      <div
        className={`absolute -top-[28%] -left-[18%] w-[78vw] h-[78vw] min-w-[460px] min-h-[460px] max-w-[1120px] max-h-[1120px] rounded-full ambient-orb-1 transition-opacity duration-700 ${
          isPlaying ? 'opacity-[0.68]' : 'opacity-[0.38]'
        }`}
        style={{
          background: `radial-gradient(circle, rgba(${palette.primary}, 0.56) 0%, rgba(${palette.primary}, 0.24) 36%, rgba(${palette.primary}, 0.06) 58%, rgba(0, 0, 0, 0) 74%)`,
        }}
      />

      {/* Top-right secondary cover-tinted counter-glow */}
      <div
        className={`absolute -top-[22%] -right-[18%] w-[70vw] h-[70vw] min-w-[420px] min-h-[420px] max-w-[1000px] max-h-[1000px] rounded-full ambient-orb-2 transition-opacity duration-700 ${
          isPlaying ? 'opacity-[0.58]' : 'opacity-[0.30]'
        }`}
        style={{
          background: `radial-gradient(circle, rgba(${palette.secondary}, 0.48) 0%, rgba(${palette.secondary}, 0.20) 38%, rgba(${palette.secondary}, 0.05) 58%, rgba(0, 0, 0, 0) 74%)`,
        }}
      />

      {/* Bottom-center tertiary horizon aura */}
      <div
        className={`absolute -bottom-[34%] left-[12%] w-[80vw] h-[62vw] min-w-[480px] min-h-[380px] max-w-[1180px] max-h-[820px] rounded-full ambient-orb-3 transition-opacity duration-700 ${
          isPlaying ? 'opacity-[0.60]' : 'opacity-[0.22]'
        }`}
        style={{
          background: `radial-gradient(circle, rgba(${palette.primary}, 0.36) 0%, rgba(${palette.tertiary}, 0.26) 40%, rgba(${palette.tertiary}, 0.05) 60%, rgba(0, 0, 0, 0) 74%)`,
        }}
      />

      {/* Subtle mid-left harmonic accent glow */}
      <div
        className={`absolute top-[28%] -left-[16%] w-[52vw] h-[52vw] min-w-[320px] min-h-[320px] max-w-[740px] max-h-[740px] rounded-full ambient-orb-2 transition-opacity duration-700 ${
          isPlaying ? 'opacity-[0.36]' : 'opacity-[0.14]'
        }`}
        style={{
          background: `radial-gradient(circle, rgba(${palette.secondary}, 0.32) 0%, rgba(${palette.tertiary}, 0.14) 42%, rgba(0, 0, 0, 0) 72%)`,
        }}
      />

      {/* Soft breathing pulse above player bar while actively playing */}
      {isPlaying && (
        <div
          className="absolute -bottom-[14%] left-1/2 -translate-x-1/2 w-[72vw] max-w-[920px] h-[340px] rounded-full animate-play-halo"
          style={{
            background: `radial-gradient(ellipse, rgba(${palette.primary}, 0.38) 0%, rgba(${palette.secondary}, 0.14) 44%, rgba(0, 0, 0, 0) 72%)`,
          }}
        />
      )}

      {/* Subtle radial dark vignette preserving crisp text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(6, 7, 8, 0.18) 0%, rgba(5, 6, 7, 0.52) 72%, rgba(5, 6, 7, 0.78) 100%)',
        }}
      />
    </div>
  );
});
