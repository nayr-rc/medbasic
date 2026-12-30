import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isUsableRegion, normalizeRect, regionPercentStyle } from '../src/lib/occlusion.ts';

test('normaliza regiões desenhadas em qualquer direção e limita à imagem', () => {
  assert.deepEqual(normalizeRect(0.8, 0.7, 0.2, 0.1), {
    x: 0.2,
    y: 0.1,
    width: 0.6,
    height: 0.6,
  });
  assert.deepEqual(normalizeRect(-1, 0.25, 2, 1.2), {
    x: 0,
    y: 0.25,
    width: 1,
    height: 0.75,
  });
});

test('ignora arrastos minúsculos e produz coordenadas percentuais dentro da imagem', () => {
  const tiny = normalizeRect(0.2, 0.2, 0.205, 0.4);
  assert.equal(isUsableRegion(tiny), false);

  const region = { x: 0.8, y: 0.75, width: 0.4, height: 0.4 };
  assert.deepEqual(regionPercentStyle(region), {
    left: '80%',
    top: '75%',
    width: '20%',
    height: '25%',
  });
});
