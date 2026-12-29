import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { CT_EXAMS, MRI_EXAMS, XRAY_EXAMS } from '../src/data/radiologyExams.ts';
import {
  extractSlice,
  mergeIntoParents,
  projectPoint,
  regionsInSlice,
  undoRowDelta,
  windowTable,
  type CtMeta,
} from '../src/lib/ctVolume.ts';

const BASE = new URL('../public/radiology/', import.meta.url);
const EXAMS = [...CT_EXAMS, ...MRI_EXAMS].map((exam) => exam.id);
const read = (path: string) => readFileSync(new URL(path, BASE));
const metaOf = (id: string) => JSON.parse(read(`${id}/meta.json`).toString()) as CtMeta;

test('cortes seguem a orientação radiológica', () => {
  // Volume 2×2×2: o valor codifica x + 2y + 4z.
  const volume = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([...extractSlice(volume, [2, 2, 2], 'axial', 0)], [3, 2, 1, 0]);
  assert.deepEqual([...extractSlice(volume, [2, 2, 2], 'coronal', 0)], [5, 4, 1, 0]);
  assert.deepEqual([...extractSlice(volume, [2, 2, 2], 'sagital', 0)], [6, 4, 2, 0]);
});

test('ponto projetado cai no mesmo pixel do volume', () => {
  const dims: CtMeta['dims'] = [3, 4, 5];
  const volume = new Uint8Array(60);
  const point = { x: 2, y: 1, z: 3 };
  volume[3 * 12 + 1 * 3 + 2] = 9;
  for (const [plane, index, width] of [['axial', 3, 3], ['coronal', 1, 3], ['sagital', 2, 4]] as const) {
    const at = projectPoint(point, dims, plane, index);
    assert.equal(at.distance, 0);
    assert.equal(extractSlice(volume, dims, plane, index)[at.row * width + at.col], 9, plane);
  }
});

test('janela deixa ar preto e osso branco', () => {
  const table = windowTable([[-1000, 0], [0, 100], [1500, 255]], 'soft');
  assert.equal(table[0], 0);
  assert.equal(table[255], 255);
  assert.ok(table[104] > 90 && table[104] < 170);
});

for (const id of EXAMS) {
  test(`exame ${id} está íntegro`, () => {
    const meta = metaOf(id);
    const [X, Y, Z] = meta.dims;
    let next = 0;
    for (const part of meta.parts) {
      const file = read(`${id}/${part.file}`);
      assert.equal(file.length, part.bytes);
      assert.equal(part.from, next);
      const data = new Uint8Array(gunzipSync(file));
      assert.equal(data.length, (part.to - part.from) * X * Y);
      undoRowDelta(data, X);
      assert.ok(data.some((v) => v > 200), 'sem sinal forte');
      next = part.to;
    }
    assert.equal(next, Z);
    const labels = new Uint8Array(gunzipSync(read(`${id}/labels.bin`)));
    assert.equal(labels.length, X * Y * Z);
    const ids = new Set(meta.structures.map((s) => s.id));
    assert.deepEqual([...new Set(labels)].filter((v) => v && !ids.has(v)), []);
    const names = [...meta.structures, ...meta.points].map((s) => s.name);
    assert.equal(new Set(names).size, names.length);
    for (const s of meta.structures) {
      const parts = meta.structures.filter((c) => c.parent === s.id);
      const slice = mergeIntoParents(
        extractSlice(labels, meta.dims, 'axial', s.best[0]),
        new Map(parts.map((c) => [c.id, s.id]))
      );
      assert.ok(regionsInSlice(slice, X).some((r) => r.id === s.id), s.name);
    }
  });
}

for (const exam of XRAY_EXAMS) {
  test(`raio X ${exam.id}: imagem existe e pontos são válidos`, () => {
    assert.ok(read(`${exam.id}.webp`).length > 10_000);
    assert.equal(new Set(exam.points.map((p) => p.id)).size, exam.points.length);
    assert.equal(new Set(exam.points.map((p) => p.name)).size, exam.points.length);
    assert.ok(exam.points.length >= 4);
    for (const { name, x, y } of exam.points) assert.ok(x > 0 && x < 100 && y > 0 && y < 100, name);
  });
}
