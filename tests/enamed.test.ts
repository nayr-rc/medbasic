import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS_ENAMED } from '../src/data/questions/enamed.ts';

test('questões Enamed têm ID único, 4 alternativas distintas e gabarito válido', () => {
  assert.equal(new Set(QUESTIONS_ENAMED.map((q) => q.id)).size, QUESTIONS_ENAMED.length);
  for (const q of QUESTIONS_ENAMED) {
    assert.ok(q.id.startsWith('q-enamed-'), q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, q.id);
  }
});

test('o gabarito não se entrega pela posição nem pelo tamanho', () => {
  const total = QUESTIONS_ENAMED.length;
  for (const position of [0, 1, 2, 3]) {
    const share = QUESTIONS_ENAMED.filter((q) => q.correctIndex === position).length / total;
    assert.ok(share > 0.15 && share < 0.35, `posição ${position}: ${share}`);
  }
  const longest = QUESTIONS_ENAMED.filter((q) =>
    q.options.every((option, i) => i === q.correctIndex || option.length < q.options[q.correctIndex].length)
  ).length;
  assert.ok(longest / total < 0.35, `correta é a mais longa em ${longest}/${total}`);
});
