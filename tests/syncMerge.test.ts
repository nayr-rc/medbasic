import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalJson, mergeLists } from '../src/lib/syncMerge.ts';

const note = (id: string, content = 'texto', extra = {}) => ({
  id, title: id, cues: '', content, summary: '', ...extra,
});
const ids = (items: unknown[]) => items.map((item) => (item as { id: string }).id).sort();

test('campo undefined é igual à cópia salva em JSON', () => {
  const value = [note('a', 'x', { folderId: undefined })];
  assert.equal(canonicalJson(value), canonicalJson(JSON.parse(JSON.stringify(value))));
});

test('itens criados em dois aparelhos são mantidos', () => {
  assert.deepEqual(ids(mergeLists('notes', [], [note('celular')], [note('notebook')])), ['celular', 'notebook']);
  assert.deepEqual(ids(mergeLists('notes', undefined, [note('a')], [note('b')])), ['a', 'b']);
});

test('exclusão vale nos dois sentidos e não ressuscita', () => {
  const base = [note('a'), note('b')];
  assert.deepEqual(ids(mergeLists('notes', base, [note('a')], base)), ['a']);
  assert.deepEqual(ids(mergeLists('notes', base, base, [note('b')])), ['b']);
});

test('item excluído de um lado e editado do outro é mantido', () => {
  const base = [note('a')];
  assert.deepEqual(ids(mergeLists('notes', base, [], [note('a', 'editada')])), ['a']);
  assert.deepEqual(ids(mergeLists('notes', base, [note('a', 'editada')], [])), ['a']);
});

test('mesma nota editada nos dois lados guarda as duas versões, sem duplicar ao repetir', () => {
  const base = [note('a')];
  const remote = [note('a', 'notebook')];
  const merged = mergeLists('notes', base, [note('a', 'celular')], remote);
  assert.deepEqual(merged.map((item) => (item as { content: string }).content), ['celular', 'notebook']);
  assert.equal(mergeLists('notes', remote, merged, merged).length, 2);
});

test('tentativas de questões se somam', () => {
  const attempt = (questionId: string) => ({ questionId, selectedIndex: 0, timestamp: '2026-12-28T00:00:00' });
  assert.equal(mergeLists('attempts', [], [attempt('q1')], [attempt('q2')]).length, 2);
});

test('simulados criados em dois aparelhos se somam por id e exclusão não ressuscita', () => {
  const exam = (id: string, extra = {}) => ({ id, finishedAt: '2026-12-29T10:00:00.000Z', items: [], ...extra });
  assert.deepEqual(ids(mergeLists('mock_exams', [], [exam('a')], [exam('b')])), ['a', 'b']);
  const base = [exam('a'), exam('b')];
  assert.deepEqual(ids(mergeLists('mock_exams', base, [exam('a')], base)), ['a']);
  assert.deepEqual(ids(mergeLists('mock_exams', base, [exam('a', { autoSubmitted: true })], base)), ['a']);
});

test('matérias com o mesmo nome continuam válidas', () => {
  const merged = mergeLists('subjects', [], [{ id: '1', name: 'Cirurgia' }], [{ id: '2', name: 'cirurgia' }]);
  assert.deepEqual(merged.map((item) => (item as { name: string }).name), ['Cirurgia', 'cirurgia (2)']);
});
