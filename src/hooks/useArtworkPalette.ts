import { useEffect, useState } from 'react';

export interface AmbientPalette {
  primary: string; // "r, g, b"
  secondary: string; // "r, g, b"
  tertiary: string; // "r, g, b"
}

const DEFAULT_PALETTE: AmbientPalette = {
  primary: '30, 215, 96',
  secondary: '20, 200, 155',
  tertiary: '99, 102, 241',
};

const paletteCache = new Map<string, AmbientPalette>();

function boostSaturation(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [r, g, b];
  // Gently lift muted dark colors so they glow richly on OLED black
  const lift = l < 110 ? 110 - l : 0;
  const avg = (r + g + b) / 3;
  const factor = 1.45;
  const nr = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * factor + lift * 0.7)));
  const ng = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * factor + lift * 0.7)));
  const nb = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * factor + lift * 0.7)));
  return [nr, ng, nb];
}

export function useArtworkPalette(imageUrl?: string): AmbientPalette {
  const [palette, setPalette] = useState<AmbientPalette>(DEFAULT_PALETTE);

  useEffect(() => {
    if (!imageUrl) {
      setPalette(DEFAULT_PALETTE);
      return;
    }

    const cached = paletteCache.get(imageUrl);
    if (cached) {
      setPalette(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Bucket saturated, non-extreme pixels by hue (12 buckets)
        const buckets = Array.from({ length: 12 }, () => ({ r: 0, g: 0, b: 0, w: 0 }));

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 2;
          const sat = max === 0 ? 0 : (max - min) / max;
          if (lum < 28 || lum > 235) continue;

          // Compute hue bucket
          let h = 0;
          const d = max - min;
          if (d > 0) {
            if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
            else if (max === g) h = ((b - r) / d + 2) / 6;
            else h = ((r - g) / d + 4) / 6;
          }
          const idx = Math.min(11, Math.floor(h * 12));
          const weight = 0.25 + sat * 2.2;
          buckets[idx].r += r * weight;
          buckets[idx].g += g * weight;
          buckets[idx].b += b * weight;
          buckets[idx].w += weight;
        }

        const ranked = buckets
          .map((bk, idx) => ({ ...bk, idx }))
          .filter((bk) => bk.w > 0.8)
          .sort((a, b) => b.w - a.w);

        if (ranked.length === 0) {
          paletteCache.set(imageUrl, DEFAULT_PALETTE);
          setPalette(DEFAULT_PALETTE);
          return;
        }

        const toRgb = (bk: { r: number; g: number; b: number; w: number }) => {
          const [r, g, b] = boostSaturation(bk.r / bk.w, bk.g / bk.w, bk.b / bk.w);
          return `${r}, ${g}, ${b}`;
        };

        // Pick secondary from a distinctly different hue bucket when possible
        const first = ranked[0];
        const second =
          ranked.find((bk) => {
            const diff = Math.abs(bk.idx - first.idx);
            return Math.min(diff, 12 - diff) >= 2;
          }) || ranked[1] || first;
        const third = ranked[2] || second;

        const next: AmbientPalette = {
          primary: toRgb(first),
          secondary: toRgb(second),
          tertiary: toRgb(third),
        };
        paletteCache.set(imageUrl, next);
        setPalette(next);
      } catch {
        setPalette(DEFAULT_PALETTE);
      }
    };

    img.onerror = () => {
      if (!cancelled) setPalette(DEFAULT_PALETTE);
    };

    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  return palette;
}
