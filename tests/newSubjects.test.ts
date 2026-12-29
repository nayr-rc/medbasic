import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS_GENETICA } from '../src/data/questions/genetica.ts';
import { QUESTIONS_PARASITOLOGIA } from '../src/data/questions/parasitologia.ts';
import { DEFAULT_SUBJECTS, mergeDefaultSubjects } from '../src/data/subjects.ts';
import { mergeLists } from '../src/lib/syncMerge.ts';

const previous = DEFAULT_SUBJECTS.filter((s) => !['genetica', 'parasitologia'].includes(s.id));

test('listas salvas antes ganham as disciplinas novas sem perder nada', () => {
  const custom = { ...previous[0], id: 'custom-1', name: 'genética' };
  const renamed = { ...previous[0], name: 'Anato I' };
  const merged = mergeDefaultSubjects([renamed, ...previous.slice(1), custom]);
  assert.equal(merged.length, 12);
  assert.equal(merged[0].name, 'Anato I');
  assert.equal(merged.find((s) => s.id === 'custom-1')?.name, 'genética');
  assert.equal(merged.find((s) => s.id === 'genetica')?.name, 'Genética (2)');
  assert.equal(mergeDefaultSubjects(merged), merged);
});

test('a sincronização envia as disciplinas novas em vez de apagá-las', () => {
  const local = mergeDefaultSubjects(previous);
  const synced = mergeLists('subjects', previous, local, previous) as { id: string }[];
  assert.deepEqual(synced.map((s) => s.id), DEFAULT_SUBJECTS.map((s) => s.id));
});

for (const [name, questions] of [
  ['genetica', QUESTIONS_GENETICA],
  ['parasitologia', QUESTIONS_PARASITOLOGIA],
] as const) {
  test(`questões de ${name}: formato e gabarito equilibrado`, () => {
    assert.equal(new Set(questions.map((q) => q.id)).size, 25);
    for (const q of questions) {
      assert.equal(q.subject, name);
      assert.equal(new Set(q.options).size, 4, q.id);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, q.id);
    }
    for (const position of [0, 1, 2, 3]) {
      const count = questions.filter((q) => q.correctIndex === position).length;
      assert.ok(count >= 4 && count <= 9, `posição ${position}: ${count}`);
    }
    const longest = questions.filter((q) =>
      q.options.every((o, i) => i === q.correctIndex || o.length < q.options[q.correctIndex].length)
    ).length;
    assert.ok(longest <= 9, `correta é a mais longa em ${longest}`);
  });
}
