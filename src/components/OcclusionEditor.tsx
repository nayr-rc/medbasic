import { useRef, useState, type PointerEvent } from 'react';
import type { OcclusionRegion } from '../types';
import {
  createOcclusionRegion,
  isUsableRegion,
  normalizeRect,
  regionPercentStyle,
  type NormalizedRect,
} from '../lib/occlusion';

interface OcclusionEditorProps {
  src: string;
  regions: OcclusionRegion[];
  onChange: (regions: OcclusionRegion[]) => void;
}

function createRegionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `occlusion-${crypto.randomUUID()}`;
  }
  return `occlusion-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function OcclusionEditor({ src, regions, onChange }: OcclusionEditorProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [draft, setDraft] = useState<NormalizedRect | null>(null);

  const pointFromEvent = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !aspectRatio) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = pointFromEvent(event);
    setDraft(normalizeRect(
      dragStart.current.x,
      dragStart.current.y,
      dragStart.current.x,
      dragStart.current.y
    ));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const point = pointFromEvent(event);
    setDraft(normalizeRect(dragStart.current.x, dragStart.current.y, point.x, point.y));
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    const point = pointFromEvent(event);
    const rect = normalizeRect(start.x, start.y, point.x, point.y);
    setDraft(null);
    if (isUsableRegion(rect)) {
      onChange([...regions, createOcclusionRegion(rect, createRegionId())]);
    }
  };

  return (
    <div>
      <div
        ref={stageRef}
        className={`relative mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-line ${
          aspectRatio ? 'touch-none cursor-crosshair' : ''
        }`}
        style={aspectRatio ? { aspectRatio } : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={() => {
          dragStart.current = null;
          setDraft(null);
        }}
      >
        <img
          src={src}
          alt="Prévia para marcar as regiões que serão ocultadas"
          draggable={false}
          onLoad={(event) => {
            const image = event.currentTarget;
            if (image.naturalWidth > 0 && image.naturalHeight > 0) {
              setAspectRatio(image.naturalWidth / image.naturalHeight);
            }
          }}
          className={`select-none ${
            aspectRatio
              ? 'absolute inset-0 h-full w-full object-contain'
              : 'block max-h-[380px] w-full object-contain'
          }`}
        />
        {regions.map((region, index) => (
          <div
            key={region.id}
            aria-hidden="true"
            className="pointer-events-none absolute flex items-center justify-center overflow-hidden rounded-sm border-2 border-white bg-black/90 text-xs font-semibold text-white"
            style={regionPercentStyle(region)}
          >
            {region.label || `Região ${index + 1}`}
          </div>
        ))}
        {draft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-sm border-2 border-accent bg-accent/30"
            style={regionPercentStyle(draft)}
          />
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        Arraste sobre a imagem para ocultar uma região. Arrastos muito pequenos são ignorados.
      </p>
    </div>
  );
}
