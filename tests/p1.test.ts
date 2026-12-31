import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BUILT_IN_QUESTIONS, mergeBuiltInQuestions } from '../src/data/questions/index.ts';
import { CONTENT_CHANGELOG } from '../src/data/changelog.ts';
import { createReport } from '../src/lib/reports.ts';
import { isValidPersisted } from '../src/lib/storage.ts';
import type { Question } from '../src/types/index.ts';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));

const baseQuestion: Question = {
  id: 'q-teste-p1',
  subject: 'anatomia',
  difficulty: 'Média',
  stem: 'Enunciado de teste',
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanation: 'Explicação de teste',
  source: 'Teste',
};

const report = {
  id: 'report-1',
  targetType: 'question',
  targetId: 'q-enamed-imagem-01',
  reason: 'imagem',
  details: 'A legenda está trocada.',
  suggestion: 'Trocar a legenda.',
  createdAt: '2026-12-30T12:00:00.000Z',
};

test('questões aceitam imagem, tabela, referências e selo de revisão válidos', () => {
  const full: Question = {
    ...baseQuestion,
    image: {
      src: 'radiology/rx-mao.webp',
      alt: 'Radiografia de mão',
      caption: 'Mão esquerda, frente',
      credit: 'CC0',
    },
    table: {
      caption: 'Tabela',
      headers: ['Coluna A', 'Coluna B'],
      rows: [['1', '2']],
    },
    references: ['Moore, Anatomia Orientada para a Clínica'],
    reviewedBy: 'Revisão editorial',
    reviewedAt: '2026-12-30',
  };
  assert.equal(isValidPersisted('questions', [full]), true);
  assert.equal(isValidPersisted('questions', [baseQuestion]), true);

  const remoteImage = {
    ...baseQuestion,
    image: { src: 'https://example.com/exame.png', alt: 'Exame' },
  };
  assert.equal(isValidPersisted('questions', [remoteImage]), true);

  const invalid: unknown[] = [
    { ...baseQuestion, image: { src: 'javascript:alert(1)', alt: 'x' } },
    { ...baseQuestion, image: { src: '../fora.webp', alt: 'x' } },
    { ...baseQuestion, image: { src: 'http://example.com/x.png', alt: 'x' } },
    { ...baseQuestion, image: { src: 'radiology/rx-mao.webp', alt: '' } },
    { ...baseQuestion, table: { headers: ['Só uma'], rows: [['1']] } },
    { ...baseQuestion, table: { headers: ['A', 'B'], rows: [] } },
    { ...baseQuestion, table: { headers: ['A', 'B'], rows: [['1']] } },
    { ...baseQuestion, table: { headers: ['A', 'B'], rows: [['1', 2]] } },
    { ...baseQuestion, references: [''] },
    { ...baseQuestion, references: 'Moore' },
    { ...baseQuestion, reviewedBy: '' },
    { ...baseQuestion, reviewedAt: '30/12/2026' },
  ];
  for (const value of invalid) {
    assert.equal(isValidPersisted('questions', [value]), false, JSON.stringify(value));
  }
});

test('todas as questões embutidas passam na validação e imagens relativas existem em public/', () => {
  assert.equal(isValidPersisted('questions', BUILT_IN_QUESTIONS), true);
  let withImage = 0;
  let withTable = 0;
  for (const question of BUILT_IN_QUESTIONS) {
    if (question.image) {
      withImage += 1;
      if (!/^https:\/\//i.test(question.image.src)) {
        assert.ok(
          existsSync(`${projectRoot}/public/${question.image.src}`),
          `${question.id}: imagem ausente em public/${question.image.src}`
        );
      }
    }
    if (question.table) {
      withTable += 1;
      for (const row of question.table.rows) {
        assert.equal(row.length, question.table.headers.length, question.id);
      }
    }
  }
  assert.ok(withImage >= 4, 'deve haver questões embutidas com imagem');
  assert.ok(withTable >= 4, 'deve haver questões embutidas com tabela');
});

test('mergeBuiltInQuestions atualiza imagem, tabela, referências e selo de versões antigas', () => {
  const canonical = BUILT_IN_QUESTIONS.find((q) => q.id === 'q-enamed-imagem-01');
  const tableCanonical = BUILT_IN_QUESTIONS.find((q) => q.id === 'q-enamed-tabela-01');
  assert.ok(canonical?.image);
  assert.ok(tableCanonical?.table);

  const staleImage = { ...canonical };
  delete staleImage.image;
  const staleTable = { ...tableCanonical };
  delete staleTable.table;
  const staleRefs = { ...baseQuestion, id: 'q-enamed-tabela-03' };
  const userQuestion: Question = { ...baseQuestion, id: 'q-user-1', stem: 'Minha questão' };

  const merged = mergeBuiltInQuestions([staleImage, staleTable, staleRefs, userQuestion]);
  const mergedById = new Map(merged.map((q) => [q.id, q]));

  assert.deepEqual(mergedById.get('q-enamed-imagem-01')?.image, canonical.image);
  assert.deepEqual(mergedById.get('q-enamed-tabela-01')?.table, tableCanonical.table);
  assert.deepEqual(mergedById.get('q-enamed-tabela-03')?.table, BUILT_IN_QUESTIONS.find((q) => q.id === 'q-enamed-tabela-03')?.table);
  assert.equal(mergedById.get('q-user-1')?.stem, 'Minha questão');
  assert.equal(merged.length, BUILT_IN_QUESTIONS.length + 1);
});

test('relatos de erro são validados e criados com campos normalizados', () => {
  assert.equal(isValidPersisted('reports', [report]), true);
  assert.equal(isValidPersisted('reports', []), true);

  const invalid: unknown[] = [
    { ...report, targetType: 'nota' },
    { ...report, reason: 'inventado' },
    { ...report, details: '   ' },
    { ...report, createdAt: 'ontem' },
    { ...report, suggestion: 12 },
    { ...report, targetId: '' },
  ];
  for (const value of invalid) {
    assert.equal(isValidPersisted('reports', [value]), false, JSON.stringify(value));
  }

  const created = createReport(
    {
      targetType: 'flashcard',
      targetId: 'fc-1',
      reason: 'gabarito',
      details: '  Resposta errada.  ',
      suggestion: '   ',
    },
    { id: 'report-fixo', now: new Date('2026-12-30T15:30:00.000Z') }
  );
  assert.deepEqual(created, {
    id: 'report-fixo',
    targetType: 'flashcard',
    targetId: 'fc-1',
    reason: 'gabarito',
    details: 'Resposta errada.',
    createdAt: '2026-12-30T15:30:00.000Z',
  });
  assert.equal(isValidPersisted('reports', [created]), true);
});

test('changelog editorial tem ids únicos, datas ISO e textos preenchidos', () => {
  const ids = new Set<string>();
  for (const entry of CONTENT_CHANGELOG) {
    assert.ok(!ids.has(entry.id), entry.id);
    ids.add(entry.id);
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.title.trim().length > 0, entry.id);
    assert.ok(entry.description.trim().length > 0, entry.id);
    assert.ok(['correcao', 'conteudo', 'recurso'].includes(entry.kind), entry.id);
  }
});
