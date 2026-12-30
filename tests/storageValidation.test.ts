import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMockExam } from '../src/lib/mockExam.ts';
import { IMPORTABLE_KEYS, isValidPersisted } from '../src/lib/storage.ts';
import type { Question } from '../src/types/index.ts';

const question: Question = {
  id: 'q-1',
  subject: 'anatomia',
  difficulty: 'Média',
  topic: 'Membro superior',
  stem: 'Enunciado',
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanation: 'Explicação',
  source: 'Teste',
};

const exam = buildMockExam({
  createdAt: Date.parse('2026-12-29T10:00:00.000Z'),
  finishedAt: Date.parse('2026-12-29T10:05:00.000Z'),
  durationMinutes: 10,
  autoSubmitted: false,
  subjectId: null,
  origin: 'all',
  randomId: () => 'mock-1',
  items: [{ question, selectedIndex: 0, timeSpentMs: 1500 }],
});

test('mock_exams faz parte das chaves importáveis e do backup', () => {
  assert.ok((IMPORTABLE_KEYS as readonly string[]).includes('mock_exams'));
  assert.equal(isValidPersisted('mock_exams', [exam]), true);
  assert.equal(isValidPersisted('mock_exams', []), true);
  assert.equal(isValidPersisted('mock_exams', {}), false);
  assert.equal(isValidPersisted('mock_exams', [{ ...exam, id: '' }]), false);
});

test('validação de simulado rejeita campos inválidos', () => {
  const invalid: unknown[] = [
    { ...exam, items: [] },
    { ...exam, createdAt: 'não é data' },
    { ...exam, elapsedMs: -1 },
    { ...exam, durationMinutes: 0 },
    { ...exam, durationMinutes: 999 },
    { ...exam, durationMinutes: '30' },
    { ...exam, autoSubmitted: 'não' },
    { ...exam, origin: 'outra' },
    { ...exam, subjectId: 42 },
    {
      ...exam,
      items: [{ ...exam.items[0], selectedIndex: 7 }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], selectedIndex: '1' }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], timeSpentMs: -5 }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], difficulty: 'Impossível' }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], origin: 'all' }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], topic: '' }],
    },
    {
      ...exam,
      items: [{ ...exam.items[0], isCorrect: 'sim' }],
    },
  ];
  for (const value of invalid) {
    assert.equal(isValidPersisted('mock_exams', [value]), false, JSON.stringify(value));
  }
  const unanswered = { ...exam, durationMinutes: null, items: [{ ...exam.items[0], selectedIndex: null, isCorrect: false, timeSpentMs: 0 }] };
  assert.equal(isValidPersisted('mock_exams', [unanswered]), true);
  const minimalQuestion = { ...exam.items[0] };
  delete (minimalQuestion as { topic?: string }).topic;
  assert.equal(isValidPersisted('mock_exams', [{ ...exam, items: [minimalQuestion] }]), true);
});

test('questões aceitam topic opcional e tentativas aceitam timeSpentMs opcional', () => {
  assert.equal(isValidPersisted('questions', [question]), true);
  const withoutTopic = { ...question };
  delete (withoutTopic as { topic?: string }).topic;
  assert.equal(isValidPersisted('questions', [withoutTopic]), true);
  assert.equal(isValidPersisted('questions', [{ ...question, topic: '' }]), false);
  assert.equal(isValidPersisted('questions', [{ ...question, topic: 12 }]), false);

  const attempt = {
    questionId: 'q-1',
    selectedIndex: 0,
    isCorrect: true,
    timestamp: '2026-12-29T10:00:00.000Z',
  };
  assert.equal(isValidPersisted('attempts', [attempt]), true);
  assert.equal(isValidPersisted('attempts', [{ ...attempt, timeSpentMs: 0 }]), true);
  assert.equal(isValidPersisted('attempts', [{ ...attempt, timeSpentMs: 12_345 }]), true);
  assert.equal(isValidPersisted('attempts', [{ ...attempt, timeSpentMs: -1 }]), false);
  assert.equal(isValidPersisted('attempts', [{ ...attempt, timeSpentMs: '10' }]), false);
});
