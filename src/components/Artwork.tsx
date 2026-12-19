import { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: string;
  sizeHint?: 'sm' | 'md' | 'lg';
}

export function Artwork({ src, alt, className = 'w-11 h-11', rounded = 'rounded-lg', sizeHint = 'sm' }: ArtworkProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  if (!src || failed) {
    const iconSize = sizeHint === 'lg' ? 40 : sizeHint === 'md' ? 24 : 18;
    return (
      <div
        className={`${className} ${rounded} shrink-0 flex items-center justify-center bg-gradient-to-br from-[#232630] via-[#181A22] to-[#111216] border border-white/10 text-white/35`}
        aria-label={alt}
      >
        <Disc3 size={iconSize} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className={`${className} ${rounded} shrink-0 relative overflow-hidden bg-[#15171C]`}>
      {!loaded && <div className="absolute inset-0 skeleton-shimmer" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
