import { useEffect, useState } from 'react';
import type { OcclusionRegion } from '../types';
import { loadMediaBlob } from '../lib/mediaStore';
import { regionPercentStyle } from '../lib/occlusion';

interface FlashcardMediaViewProps {
  mediaId: string;
  alt: string;
  caption?: string;
  regions?: OcclusionRegion[];
  revealRegions?: boolean;
  userId?: string | null;
}

interface MediaLoadState {
  key: string;
  src?: string;
  failed: boolean;
}

export function FlashcardMediaView({
  mediaId,
  alt,
  caption,
  regions = [],
  revealRegions = false,
  userId,
}: FlashcardMediaViewProps) {
  const [loadState, setLoadState] = useState<MediaLoadState | null>(null);
  const loadKey = `${userId ?? 'local'}:${mediaId}`;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    void loadMediaBlob(mediaId, userId)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setLoadState({ key: loadKey, failed: true });
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setLoadState({ key: loadKey, src: objectUrl, failed: false });
      })
      .catch(() => {
        if (active) setLoadState({ key: loadKey, failed: true });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [loadKey, mediaId, userId]);

  const matchingLoad = loadState?.key === loadKey ? loadState : null;
  const src = matchingLoad?.src ?? null;
  const loadError = matchingLoad?.failed ?? false;

  return (
    <figure className="mx-auto my-3 w-full max-w-xl">
      {src ? (
        <div className="relative inline-block max-w-full">
          <img
            src={src}
            alt={alt}
            className="block max-h-[380px] max-w-full rounded-lg object-contain"
          />
          {regions.map((region) => (
            <div
              key={region.id}
              aria-hidden="true"
              className={`pointer-events-none absolute flex items-center justify-center overflow-hidden rounded-sm border text-center text-xs font-semibold ${
                revealRegions
                  ? 'border-accent bg-accent-soft/95 text-ink'
                  : 'border-white/80 bg-black/90 text-white'
              }`}
              style={regionPercentStyle(region)}
            >
              {revealRegions ? region.label || 'Revelado' : ''}
            </div>
          ))}
        </div>
      ) : (
        <div
          role={loadError ? 'alert' : 'status'}
          className="rounded-lg border border-line bg-subtle px-4 py-6 text-center text-sm text-muted"
        >
          {loadError ? 'Não foi possível carregar esta imagem.' : 'Carregando imagem…'}
        </div>
      )}
      {caption && <figcaption className="mt-2 text-center text-xs text-muted">{caption}</figcaption>}
    </figure>
  );
}
