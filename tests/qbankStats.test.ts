import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeQBankStats,
  getPendingWrongQuestions,
  getQuestionHistory,
  getRecentlyAnsweredQuestionIds,
  getWrongQuestionIds,
} from '../src/lib/qbankStats.ts';
import type { Question, QuestionAttempt, Subject } from '../src/types/index.ts';

const subject = (id: string, name: string): Subject => ({
  id,
  name,
  short: id.slice(0, 4).toUpperCase(),
  color: 'bg-slate-100 text-slate-800',
  accentHex: '#64748b',
});

const question = (id: string, subjectId: string, stem = `Enunciado ${id}`): Question => ({
  id,
  subject: subjectId,
  difficulty: 'Média',
  stem,
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanation: 'Explicação',
  source: 'Teste',
});

const attempt = (questionId: string, isCorrect: boolean, timestamp: string): QuestionAttempt => ({
  questionId,
  selectedIndex: isCorrect ? 0 : 1,
  isCorrect,
  timestamp,
});

const SUBJECTS: Subject[] = [
  subject('anatomia', 'Anatomia'),
  subject('fisiologia', 'Fisiologia'),
  subject('bioquimica', 'Bioquímica'),
];

test('sem tentativas: taxa de acerto nula, contadores zerados e nenhum erro pendente', () => {
  const questions = [question('q1', 'anatomia'), question('q2', 'fisiologia')];
  const stats = computeQBankStats(questions, [], SUBJECTS);

  assert.equal(stats.totalAttempts, 0);
  assert.equal(stats.correctAttempts, 0);
  assert.equal(stats.wrongAttempts, 0);
  assert.equal(stats.answeredQuestions, 0);
  assert.equal(stats.pendingWrongCount, 0);
  assert.equal(stats.accuracyRate, null);
  assert.deepEqual(stats.bySubject, []);
  assert.equal(getWrongQuestionIds(questions, []).size, 0);
  assert.deepEqual(getPendingWrongQuestions(questions, []), []);
});

test('calcula a taxa de acerto sobre todas as tentativas válidas', () => {
  const questions = [
    question('q1', 'anatomia'),
    question('q2', 'fisiologia'),
    question('q3', 'anatomia'),
  ];
  const attempts = [
    attempt('q1', true, '2026-12-28T09:00:00.000Z'),
    attempt('q2', true, '2026-12-28T09:05:00.000Z'),
    attempt('q3', false, '2026-12-28T09:10:00.000Z'),
    attempt('q1', true, '2026-12-28T09:15:00.000Z'),
  ];
  const stats = computeQBankStats(questions, attempts, SUBJECTS);

  assert.equal(stats.totalAttempts, 4);
  assert.equal(stats.correctAttempts, 3);
  assert.equal(stats.wrongAttempts, 1);
  assert.equal(stats.answeredQuestions, 3);
  assert.equal(stats.pendingWrongCount, 1);
  assert.equal(stats.accuracyRate, 75);
});

test('múltiplas tentativas na mesma questão: só a última define o erro pendente', () => {
  const questions = [
    question('q1', 'anatomia'),
    question('q2', 'anatomia'),
    question('q3', 'fisiologia'),
  ];
  const attempts = [
    // q1: errou duas vezes → continua pendente
    attempt('q1', false, '2026-12-28T10:00:00.000Z'),
    attempt('q1', false, '2026-12-28T10:10:00.000Z'),
    // q2: errou e depois acertou → sai da lista de erros
    attempt('q2', false, '2026-12-28T10:01:00.000Z'),
    attempt('q2', true, '2026-12-28T10:20:00.000Z'),
    // q3: acertou e depois errou → passa a ficar pendente
    attempt('q3', true, '2026-12-28T10:02:00.000Z'),
    attempt('q3', false, '2026-12-28T10:30:00.000Z'),
  ];
  const stats = computeQBankStats(questions, attempts, SUBJECTS);

  assert.equal(stats.totalAttempts, 6);
  assert.equal(stats.correctAttempts, 2);
  assert.equal(stats.wrongAttempts, 4);
  assert.equal(stats.answeredQuestions, 3);
  assert.equal(stats.pendingWrongCount, 2);
  assert.equal(stats.accuracyRate, 33);
  assert.deepEqual([...getWrongQuestionIds(questions, attempts)].sort(), ['q1', 'q3']);
  assert.deepEqual(
    getPendingWrongQuestions(questions, attempts).map((item) => [
      item.question.id,
      item.lastAttempt.timestamp,
    ]),
    [
      ['q3', '2026-12-28T10:30:00.000Z'],
      ['q1', '2026-12-28T10:10:00.000Z'],
    ]
  );
});

test('histórico separa acertos e erros pela última resposta e ordena pela mais recente', () => {
  const questions = [
    question('q1', 'anatomia'),
    question('q2', 'fisiologia'),
    question('q3', 'bioquimica'),
  ];
  const attempts = [
    attempt('q1', false, '2026-12-28T09:00:00.000Z'),
    attempt('q1', true, '2026-12-28T09:10:00.000Z'),
    attempt('q2', false, '2026-12-28T09:20:00.000Z'),
    attempt('q3', true, '2026-12-28T09:30:00.000Z'),
  ];

  assert.deepEqual(
    getQuestionHistory(questions, attempts, true).map(({ question: item }) => item.id),
    ['q3', 'q1']
  );
  assert.deepEqual(
    getQuestionHistory(questions, attempts, false).map(({ question: item }) => item.id),
    ['q2']
  );
});

test('cooldown de repetição do Tutor usa a última resposta, cobre acerto e erro e expira após 7 dias', () => {
  const questions = [
    question('q-acerto', 'anatomia'),
    question('q-erro', 'fisiologia'),
    question('q-repetida', 'bioquimica'),
    question('q-expirada', 'anatomia'),
    question('q-sem-resposta', 'fisiologia'),
  ];
  const now = Date.parse('2026-12-28T12:00:00.000Z');
  const attempts = [
    attempt('q-acerto', true, '2026-12-22T12:00:00.000Z'),
    attempt('q-erro', false, '2026-12-22T12:00:00.000Z'),
    attempt('q-repetida', true, '2026-12-20T12:00:00.000Z'),
    attempt('q-repetida', false, '2026-12-27T12:00:00.000Z'),
    attempt('q-expirada', true, '2026-12-21T12:00:00.000Z'),
    attempt('q-removida', true, '2026-12-27T12:00:00.000Z'),
  ];

  assert.deepEqual(
    [...getRecentlyAnsweredQuestionIds(questions, attempts, now)].sort(),
    ['q-acerto', 'q-erro', 'q-repetida']
  );
});

test('acertar todas as questões zera os erros pendentes', () => {
  const questions = [question('q1', 'anatomia'), question('q2', 'fisiologia')];
  const attempts = [
    attempt('q1', false, '2026-12-28T09:00:00.000Z'),
    attempt('q1', true, '2026-12-28T09:05:00.000Z'),
    attempt('q2', true, '2026-12-28T09:10:00.000Z'),
  ];
  const stats = computeQBankStats(questions, attempts, SUBJECTS);

  assert.equal(stats.totalAttempts, 3);
  assert.equal(stats.pendingWrongCount, 0);
  assert.equal(stats.accuracyRate, 67);
  assert.equal(stats.answeredQuestions, 2);
  assert.equal(getWrongQuestionIds(questions, attempts).size, 0);
  assert.deepEqual(getPendingWrongQuestions(questions, attempts), []);
});

test('tentativas órfãs (questões removidas) são ignoradas', () => {
  const questions = [question('q1', 'anatomia')];
  const attempts = [
    attempt('q-removida', false, '2026-12-28T08:00:00.000Z'),
    attempt('q1', false, '2026-12-28T09:00:00.000Z'),
    attempt('q-removida', true, '2026-12-28T10:00:00.000Z'),
  ];
  const stats = computeQBankStats(questions, attempts, SUBJECTS);

  assert.equal(stats.totalAttempts, 1);
  assert.equal(stats.correctAttempts, 0);
  assert.equal(stats.wrongAttempts, 1);
  assert.equal(stats.answeredQuestions, 1);
  assert.equal(stats.pendingWrongCount, 1);
  assert.equal(stats.accuracyRate, 0);
  assert.deepEqual([...getWrongQuestionIds(questions, attempts)], ['q1']);
  assert.deepEqual(
    stats.bySubject.map((row) => [row.subjectId, row.totalAttempts]),
    [['anatomia', 1]]
  );

  // Só existem tentativas órfãs: equivale a não ter tentativas.
  const onlyOrphans = computeQBankStats(
    questions,
    [attempt('q-removida', true, '2026-12-28T11:00:00.000Z')],
    SUBJECTS
  );
  assert.equal(onlyOrphans.totalAttempts, 0);
  assert.equal(onlyOrphans.accuracyRate, null);
  assert.equal(onlyOrphans.pendingWrongCount, 0);
  assert.deepEqual(onlyOrphans.bySubject, []);
});

test('desempenho por disciplina usa nomes de subjects e inclui só disciplinas com tentativas', () => {
  const questions = [
    question('q1', 'anatomia'),
    question('q2', 'anatomia'),
    question('q3', 'fisiologia'),
    question('q4', 'bioquimica'),
    question('q5', 'cardiologia'),
  ];
  const subjects = [...SUBJECTS, subject('cardiologia', 'Cardiologia Clínica')];
  const attempts = [
    // anatomia: 3 tentativas, 2 acertos, 1 erro
    attempt('q1', true, '2026-12-28T09:00:00.000Z'),
    attempt('q1', false, '2026-12-28T09:05:00.000Z'),
    attempt('q2', true, '2026-12-28T09:10:00.000Z'),
    // fisiologia: 1 tentativa, 1 erro
    attempt('q3', false, '2026-12-28T09:15:00.000Z'),
    // cardiologia (disciplina personalizada): 1 tentativa, 1 acerto
    attempt('q5', true, '2026-12-28T09:20:00.000Z'),
  ];
  // bioquimica não teve tentativas → não aparece
  const stats = computeQBankStats(questions, attempts, subjects);

  assert.deepEqual(
    stats.bySubject.map((row) => ({
      subjectId: row.subjectId,
      subjectName: row.subjectName,
      totalAttempts: row.totalAttempts,
      correctAttempts: row.correctAttempts,
      wrongAttempts: row.wrongAttempts,
      accuracyRate: row.accuracyRate,
    })),
    [
      {
        subjectId: 'anatomia',
        subjectName: 'Anatomia',
        totalAttempts: 3,
        correctAttempts: 2,
        wrongAttempts: 1,
        accuracyRate: 67,
      },
      {
        subjectId: 'cardiologia',
        subjectName: 'Cardiologia Clínica',
        totalAttempts: 1,
        correctAttempts: 1,
        wrongAttempts: 0,
        accuracyRate: 100,
      },
      {
        subjectId: 'fisiologia',
        subjectName: 'Fisiologia',
        totalAttempts: 1,
        correctAttempts: 0,
        wrongAttempts: 1,
        accuracyRate: 0,
      },
    ]
  );
});

test('disciplina fora de subjects usa o próprio id como nome', () => {
  const stats = computeQBankStats(
    [question('q9', 'desconhecida')],
    [attempt('q9', true, '2026-12-28T09:00:00.000Z')],
    SUBJECTS
  );

  assert.equal(stats.bySubject.length, 1);
  assert.equal(stats.bySubject[0].subjectName, 'desconhecida');
});
