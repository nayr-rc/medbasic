/** Leitura e corte dos volumes de tomografia e ressonância de `public/radiology` (sem DOM, testável no Node). */

export type Plane = 'axial' | 'coronal' | 'sagital';
export type WindowKey =
  | 'brain'
  | 'soft'
  | 'mediastinum'
  | 'liver'
  | 'lung'
  | 'bone'
  | 'mr'
  | 'mrContrast';

export interface CtStructure {
  id: number;
  name: string;
  system: string;
  color: string;
  /** Corte em que a estrutura aparece maior: [axial, coronal, sagital]. */
  best: [number, number, number];
  /** Estrutura maior que contém esta (ex.: segmento hepático → fígado). */
  parent?: number;
}

/** Ponto de referência marcado manualmente, para estruturas sem segmentação livre. */
export interface CtPoint {
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
}

export interface CtMeta {
  id: string;
  dims: [number, number, number];
  spacing: number;
  /** Pares [HU, valor de 8 bits] da compressão por partes. Na ressonância, o próprio sinal (0 a 255). */
  knots: [number, number][];
  parts: { file: string; from: number; to: number; bytes: number }[];
  labelBytes: number;
  windows: WindowKey[];
  systems: { key: string; name: string; color: string; on: boolean }[];
  structures: CtStructure[];
  points: CtPoint[];
  levels: { name: string; z: number }[];
  /** Corte inicial de cada plano, quando o do meio não é o melhor: [axial, coronal, sagital]. */
  start?: [number, number, number];
}

export interface CtCase {
  meta: CtMeta;
  ct: Uint8Array;
  labels: Uint8Array;
}

export const WINDOWS: Record<WindowKey, { name: string; center: number; width: number }> = {
  brain: { name: 'Cérebro', center: 40, width: 80 },
  soft: { name: 'Partes moles', center: 40, width: 400 },
  mediastinum: { name: 'Mediastino', center: 50, width: 350 },
  liver: { name: 'Fígado', center: 60, width: 160 },
  lung: { name: 'Pulmão', center: -600, width: 1500 },
  bone: { name: 'Osso', center: 400, width: 1800 },
  // Ressonância não usa HU: o centro e a largura são do sinal, de 0 a 255.
  mr: { name: 'Padrão', center: 128, width: 255 },
  mrContrast: { name: 'Cinzenta e branca', center: 195, width: 110 },
};

/** Desfaz a codificação por diferença ao longo de cada linha (eixo x). */
export function undoRowDelta(data: Uint8Array, rowLength: number): void {
  for (let row = 0; row < data.length; row += rowLength) {
    for (let i = row + 1; i < row + rowLength; i += 1) data[i] = (data[i] + data[i - 1]) & 255;
  }
}

/** Tabela valor de 8 bits → cinza de 0 a 255 para uma janela radiológica. */
export function windowTable(knots: CtMeta['knots'], key: WindowKey): Uint8ClampedArray {
  const { center, width } = WINDOWS[key];
  const table = new Uint8ClampedArray(256);
  let k = 0;
  for (let value = 0; value < 256; value += 1) {
    while (k < knots.length - 2 && value > knots[k + 1][1]) k += 1;
    const [hu0, v0] = knots[k];
    const [hu1, v1] = knots[k + 1];
    const hu = hu0 + ((value - v0) * (hu1 - hu0)) / (v1 - v0);
    table[value] = ((hu - (center - width / 2)) * 255) / width;
  }
  return table;
}

export function sliceCount([x, y, z]: CtMeta['dims'], plane: Plane): number {
  return plane === 'axial' ? z : plane === 'coronal' ? y : x;
}

export function planeSize([x, y, z]: CtMeta['dims'], plane: Plane): [number, number] {
  return plane === 'axial' ? [x, y] : plane === 'coronal' ? [x, z] : [y, z];
}

/**
 * Extrai um corte na orientação radiológica: direita do paciente à esquerda da tela;
 * no sagital, a face anterior fica à esquerda.
 */
export function extractSlice(
  volume: Uint8Array,
  dims: CtMeta['dims'],
  plane: Plane,
  index: number
): Uint8Array {
  const [X, Y, Z] = dims;
  const [width, height] = planeSize(dims, plane);
  const area = X * Y;
  const [start, dc, dr] =
    plane === 'axial'
      ? [index * area + (Y - 1) * X + X - 1, -1, -X]
      : plane === 'coronal'
        ? [(Z - 1) * area + index * X + X - 1, -1, -area]
        : [(Z - 1) * area + (Y - 1) * X + index, -X, -area];
  const out = new Uint8Array(width * height);
  let o = 0;
  for (let row = 0; row < height; row += 1) {
    let p = start + row * dr;
    for (let col = 0; col < width; col += 1, p += dc) out[o++] = volume[p];
  }
  return out;
}

/** Posição de um ponto no plano e a distância, em cortes, até o corte exibido. */
export function projectPoint(
  point: Pick<CtPoint, 'x' | 'y' | 'z'>,
  [X, Y, Z]: CtMeta['dims'],
  plane: Plane,
  index: number
): { col: number; row: number; distance: number } {
  if (plane === 'axial') {
    return { col: X - 1 - point.x, row: Y - 1 - point.y, distance: Math.abs(point.z - index) };
  }
  if (plane === 'coronal') {
    return { col: X - 1 - point.x, row: Z - 1 - point.z, distance: Math.abs(point.y - index) };
  }
  return { col: Y - 1 - point.y, row: Z - 1 - point.z, distance: Math.abs(point.x - index) };
}

/** Mostra partes como a estrutura maior quando `mergeIds` as contém. Altera o corte recebido. */
export function mergeIntoParents(slice: Uint8Array, mergeIds: Map<number, number>): Uint8Array {
  if (mergeIds.size > 0) {
    for (let i = 0; i < slice.length; i += 1) slice[i] = mergeIds.get(slice[i]) ?? slice[i];
  }
  return slice;
}

export interface SliceRegion {
  id: number;
  area: number;
  /** Pixel da própria estrutura mais próximo do centro dela. */
  col: number;
  row: number;
}

/** Estruturas presentes num corte de rótulos, da maior para a menor. */
export function regionsInSlice(slice: Uint8Array, width: number): SliceRegion[] {
  const sums = new Map<number, { area: number; col: number; row: number }>();
  for (let i = 0; i < slice.length; i += 1) {
    const id = slice[i];
    if (!id) continue;
    const sum = sums.get(id) ?? { area: 0, col: 0, row: 0 };
    sum.area += 1;
    sum.col += i % width;
    sum.row += Math.floor(i / width);
    sums.set(id, sum);
  }
  const nearest = new Map<number, { d: number; i: number }>();
  for (let i = 0; i < slice.length; i += 1) {
    const sum = sums.get(slice[i]);
    if (!sum) continue;
    const d =
      ((i % width) - sum.col / sum.area) ** 2 + (Math.floor(i / width) - sum.row / sum.area) ** 2;
    const best = nearest.get(slice[i]);
    if (!best || d < best.d) nearest.set(slice[i], { d, i });
  }
  return [...sums]
    .map(([id, { area }]) => {
      const { i } = nearest.get(id)!;
      return { id, area, col: i % width, row: Math.floor(i / width) };
    })
    .sort((a, b) => b.area - a.area);
}

async function gunzip(buffer: ArrayBuffer): Promise<Uint8Array> {
  const bytes = new Uint8Array(buffer);
  // Alguns servidores já entregam o conteúdo descompactado.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  if (typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const { gunzipSync } = await import('fflate');
  return gunzipSync(bytes);
}

export async function loadCtCase(
  baseUrl: string,
  signal: AbortSignal,
  onProgress: (fraction: number) => void
): Promise<CtCase> {
  const get = async (file: string) => {
    const response = await fetch(`${baseUrl}/${file}`, { signal });
    if (!response.ok) throw new Error(`Falha ao baixar ${file} (HTTP ${response.status}).`);
    return response;
  };
  const meta = (await (await get('meta.json')).json()) as CtMeta;
  const [X, Y, Z] = meta.dims;
  const total = meta.labelBytes + meta.parts.reduce((sum, part) => sum + part.bytes, 0);
  let done = 0;
  const fetchPart = async (file: string, bytes: number) => {
    const data = await gunzip(await (await get(file)).arrayBuffer());
    done += bytes;
    if (!signal.aborted) onProgress(done / total);
    return data;
  };
  const ct = new Uint8Array(X * Y * Z);
  const [labels] = await Promise.all([
    fetchPart('labels.bin', meta.labelBytes),
    ...meta.parts.map(async (part) => {
      const data = await fetchPart(part.file, part.bytes);
      if (data.length !== (part.to - part.from) * X * Y) throw new Error('Exame incompleto. Tente de novo.');
      undoRowDelta(data, X);
      ct.set(data, part.from * X * Y);
    }),
  ]);
  if (labels.length !== ct.length) throw new Error('Exame incompleto. Tente de novo.');
  return { meta, ct, labels };
}
