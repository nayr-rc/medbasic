import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS_ENAMED } from '../src/data/questions/enamed.ts';
import { QUESTIONS_ENAMED_PROVAS } from '../src/data/questions/enamedProvas.ts';

/** Gabaritos oficiais definitivos: 2026 (Caderno 1) e 2025 (Caderno 2, v2), por número da questão. */
const ANSWER_KEY = {
  2026: {
    5: 'D',
    16: 'D',
    31: 'B',
    41: 'A',
    44: 'C',
    51: 'A',
    72: 'B',
    73: 'B',
    78: 'A',
    92: 'C',
    94: 'D',
    96: 'A',
  },
  2025: {
    6: 'B',
    16: 'B',
    27: 'A',
    35: 'A',
    36: 'A',
    43: 'A',
    47: 'C',
    49: 'A',
    51: 'A',
    65: 'A',
    68: 'D',
    72: 'A',
    87: 'D',
    100: 'C',
  },
} as const;

const CADERNO = { 2025: 2, 2026: 1 } as const;
const LETTERS = 'ABCD';

test('questões oficiais do Enamed: 26 itens, IDs únicos e 4 alternativas distintas', () => {
  assert.equal(QUESTIONS_ENAMED_PROVAS.length, 26);
  assert.equal(new Set(QUESTIONS_ENAMED_PROVAS.map((q) => q.id)).size, 26);
  for (const q of QUESTIONS_ENAMED_PROVAS) {
    assert.match(q.id, /^q-enamed-oficial-202[56]-\d{3}$/, q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.options.every((option) => option.trim().length > 0), q.id);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, q.id);
    assert.ok(q.explanation.trim().length > 150, `${q.id}: comentário curto demais`);
    assert.ok(!q.explanation.includes('\n'), `${q.id}: comentário com quebra de linha inesperada`);
  }
});

test('cada oficial corresponde ao gabarito, ao ano e ao caderno publicados pelo INEP', () => {
  const seen = new Set<string>();
  for (const q of QUESTIONS_ENAMED_PROVAS) {
    const match = /^q-enamed-oficial-(202[56])-(\d{3})$/.exec(q.id);
    assert.ok(match, q.id);
    const year = Number(match[1]) as keyof typeof ANSWER_KEY;
    const number = Number(match[2]);
    const key = ANSWER_KEY[year] as Record<number, string>;
    assert.ok(number in key, `${q.id}: questão fora da lista de gabaritos oficiais`);
    assert.equal(LETTERS[q.correctIndex], key[number], `${q.id}: gabarito divergente do oficial`);
    assert.equal(
      q.source,
      `ENAMED ${year} · Caderno ${CADERNO[year]} · Questão ${number} (INEP)`,
      q.id
    );
    assert.ok(!seen.has(`${year}-${number}`), `duplicada: ${year} Q${number}`);
    seen.add(`${year}-${number}`);
  }
  assert.equal(seen.size, 26);
});

test('oficiais e inéditas não se misturam nos prefixos de ID', () => {
  for (const q of QUESTIONS_ENAMED) {
    assert.ok(q.id.startsWith('q-enamed-'), q.id);
    assert.ok(!q.id.startsWith('q-enamed-oficial-'), q.id);
  }
});
