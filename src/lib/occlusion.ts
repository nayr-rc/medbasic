import type { OcclusionRegion } from '../types';

/** Geometria pura dos cards de Image Occlusion (coordenadas normalizadas 0–1). */

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const MIN_REGION_SIDE = 0.01;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

const round4 = (value: number): number => Math.round(value * 10_000) / 10_000;

/** Converte dois pontos (início/fim do arrasto) em um retângulo normalizado e limitado à imagem. */
export function normalizeRect(x1: number, y1: number, x2: number, y2: number): NormalizedRect {
  const left = clamp01(Math.min(x1, x2));
  const right = clamp01(Math.max(x1, x2));
  const top = clamp01(Math.min(y1, y2));
  const bottom = clamp01(Math.max(y1, y2));
  return {
    x: round4(left),
    y: round4(top),
    width: round4(right - left),
    height: round4(bottom - top),
  };
}

/** Ignora cliques acidentais e arrastos minúsculos. */
export function isUsableRegion(rect: NormalizedRect): boolean {
  return rect.width >= MIN_REGION_SIDE && rect.height >= MIN_REGION_SIDE;
}

export function createOcclusionRegion(rect: NormalizedRect, id: string): OcclusionRegion {
  return { id, ...rect };
}

/** Estilo absoluto em porcentagem para desenhar a região sobre a imagem. */
export function regionPercentStyle(region: Pick<OcclusionRegion, 'x' | 'y' | 'width' | 'height'>): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  const left = clamp01(region.x) * 100;
  const top = clamp01(region.y) * 100;
  const width = Math.min(clamp01(region.width) * 100, 100 - left);
  const height = Math.min(clamp01(region.height) * 100, 100 - top);
  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${width}%`,
    height: `${height}%`,
  };
}
