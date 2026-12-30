import assert from 'node:assert/strict';
import test from 'node:test';
import { getNextStep } from '../src/lib/nextStep.ts';
import type { Flashcard, Question, QuestionAttempt } from '../src/types.ts';

const question = (id: string, subject: string) => ({ id, subject }) as Question;
const attempt = (questionId: string, timestamp: string) =>
  ({ questionId, timestamp, isCorrect: true, selectedIndex: 0 }) as QuestionAttempt;
const questions = [question('a1', 'anatomia'), question('a2', 'anatomia'), question('f1', 'fisiologia')];

test('conta nova: manda responder a primeira questão', () => {
  assert.deepEqual(getNextStep(questions, [], []), { kind: 'start', totalQuestions: 3 });
});

test('cards vencidos vêm antes de tudo', () => {
  const card = { dueDate: '2000-01-01' } as Flashcard;
  assert.deepEqual(getNextStep(questions, [attempt('a1', '2026-01-01')], [card]), { kind: 'cards', due: 1 });
});

test('continua a matéria da última resposta enquanto houver questões', () => {
  const attempts = [attempt('f1', '2026-01-01'), attempt('a1', '2026-01-02')];
  assert.deepEqual(getNextStep(questions, attempts, []), {
    kind: 'subject', subject: 'anatomia', answered: 1, total: 2,
  });
});

test('matéria terminada: volta para o banco inteiro', () => {
  const attempts = [attempt('a1', '2026-01-01'), attempt('f1', '2026-01-02')];
  assert.deepEqual(getNextStep(questions, attempts, []), { kind: 'questions', answered: 2, total: 3 });
});

test('erros vencidos vêm antes de continuar a matéria e depois dos cards', () => {
  const wrong = { questionId: 'f1', timestamp: '2026-01-01T12:00:00.000Z', isCorrect: false, selectedIndex: 1 } as QuestionAttempt;
  const day2 = Date.parse('2026-01-02T12:00:00.000Z');
  assert.deepEqual(getNextStep(questions, [wrong], [], day2), { kind: 'errors', due: 1 });
  // Na véspera da revisão (D+1) ainda não está vencido: segue o fluxo normal.
  assert.deepEqual(getNextStep(questions, [wrong], [], Date.parse('2026-01-02T11:59:59.000Z')), {
    kind: 'questions', answered: 1, total: 3,
  });
  // Erro já revisado corretamente sai da frente; cards vencidos continuam tendo prioridade.
  const reviewed = [
    wrong,
    { questionId: 'f1', timestamp: '2026-01-02T12:00:00.000Z', isCorrect: true, selectedIndex: 0 } as QuestionAttempt,
  ];
  assert.deepEqual(getNextStep(questions, reviewed, [], day2), { kind: 'questions', answered: 1, total: 3 });
  const card = { dueDate: '2000-01-01' } as Flashcard;
  assert.deepEqual(getNextStep(questions, [wrong], [card], day2), { kind: 'cards', due: 1 });
});
