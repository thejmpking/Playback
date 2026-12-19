import { usePlayer } from '../context/PlayerContext';

/**
 * Keeps a single persistent YouTube IFrame Player mounted across the entire app lifecycle.
 * - Audio-first mode: stays mounted unobtrusively behind the canvas so playback never pauses.
 * - Video mode: smoothly positions over the active video anchor element without reloading.
 */
export function YouTubeStage() {
  const { showVideo, videoAnchorRect } = usePlayer();

  const isVisible = showVideo && videoAnchorRect !== null && videoAnchorRect.width > 40 && videoAnchorRect.height > 40;

  return (
    <div
      className="fixed overflow-hidden bg-black transition-opacity duration-200"
      style={
        isVisible && videoAnchorRect
          ? {
              left: `${videoAnchorRect.left}px`,
              top: `${videoAnchorRect.top}px`,
              width: `${videoAnchorRect.width}px`,
              height: `${videoAnchorRect.height}px`,
              borderRadius: '14px',
              opacity: 1,
              zIndex: 60,
              pointerEvents: 'auto',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
            }
          : {
              // Stay non-zero & mounted behind canvas to prevent browser autoplay/audio throttling
              left: '0px',
              bottom: '0px',
              width: '200px',
              height: '112px',
              opacity: 0.001,
              zIndex: -10,
              pointerEvents: 'none',
            }
      }
      aria-hidden={!isVisible}
    >
      <div id="zloop-yt-player" className="w-full h-full" />
    </div>
  );
}

