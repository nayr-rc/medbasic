import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeQBankStats,
  DAY_MS,
  getDueErrorReviews,
  getErrorReviewQueue,
  getPendingWrongQuestions,
  getQuestionHistory,
  getQuestionOrigin,
  getRecentlyAnsweredQuestionIds,
  getWrongQuestionIds,
  NO_TOPIC_LABEL,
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

test('origem da questão é derivada do prefixo do id', () => {
  assert.equal(getQuestionOrigin({ id: 'q-user-1' }), 'minhas');
  assert.equal(getQuestionOrigin({ id: 'q-aufrb-bioq-carb-001' }), 'aulas');
  assert.equal(getQuestionOrigin({ id: 'q-enamed-oficial-2026-005' }), 'enamed');
  assert.equal(getQuestionOrigin({ id: 'q-1' }), 'geral');
  assert.equal(getQuestionOrigin({ id: 'q-anat-001' }), 'geral');
});

test('métricas por tópico e tempo por questão usam só tentativas válidas com tempo', () => {
  const withTopic = (id: string, subjectId: string, topic?: string): Question => ({
    ...question(id, subjectId),
    ...(topic === undefined ? {} : { topic }),
  });
  const timed = (questionId: string, isCorrect: boolean, timestamp: string, timeSpentMs?: number): QuestionAttempt => ({
    ...attempt(questionId, isCorrect, timestamp),
    ...(timeSpentMs === undefined ? {} : { timeSpentMs }),
  });
  const questions = [
    withTopic('q1', 'anatomia', 'Membro superior'),
    withTopic('q2', 'anatomia', 'Membro superior'),
    withTopic('q3', 'anatomia', 'Tórax'),
    withTopic('q4', 'fisiologia'),
    withTopic('q5', 'fisiologia', '   '),
  ];
  const attempts = [
    timed('q1', true, '2026-12-28T09:00:00.000Z', 10_000),
    timed('q2', false, '2026-12-28T09:05:00.000Z', 30_000),
    timed('q3', false, '2026-12-28T09:10:00.000Z', 20_000),
    timed('q4', true, '2026-12-28T09:15:00.000Z'),
    timed('q5', true, '2026-12-28T09:20:00.000Z', 5_000),
    timed('q-removida', true, '2026-12-28T09:25:00.000Z', 999_000),
  ];
  const now = Date.parse('2026-12-28T12:00:00.000Z');
  const stats = computeQBankStats(questions, attempts, SUBJECTS, now);

  assert.equal(stats.timedAttempts, 4);
  assert.equal(stats.totalTimeMs, 65_000);
  assert.equal(stats.averageTimeMs, 16_250);

  const anatomia = stats.bySubject.find((row) => row.subjectId === 'anatomia');
  assert.equal(anatomia?.timedAttempts, 3);
  assert.equal(anatomia?.averageTimeMs, 20_000);
  const fisiologia = stats.bySubject.find((row) => row.subjectId === 'fisiologia');
  assert.equal(fisiologia?.timedAttempts, 1);
  assert.equal(fisiologia?.averageTimeMs, 5_000);

  assert.deepEqual(
    stats.byTopic.map((row) => [row.subjectId, row.topic, row.totalAttempts, row.correctAttempts, row.accuracyRate, row.averageTimeMs]),
    [
      ['anatomia', 'Tórax', 1, 0, 0, 20_000],
      ['anatomia', 'Membro superior', 2, 1, 50, 20_000],
      ['fisiologia', NO_TOPIC_LABEL, 2, 2, 100, 5_000],
    ]
  );
  // Tópicos com nome repetido em disciplinas diferentes não se misturam.
  const mixed = computeQBankStats(
    [withTopic('a', 'anatomia', 'Gametogênese'), withTopic('b', 'histologia', 'Gametogênese')],
    [timed('a', false, '2026-12-28T09:00:00.000Z', 1_000), timed('b', true, '2026-12-28T09:05:00.000Z', 2_000)],
    SUBJECTS,
    now
  );
  assert.equal(mixed.byTopic.length, 2);
  assert.deepEqual(mixed.byTopic.map((row) => row.subjectId), ['anatomia', 'histologia']);
});

test('fila de erros: D+1, D+7, D+30 e graduação ao acertar a terceira revisão', () => {
  const q = question('q1', 'anatomia');
  const start = Date.parse('2026-01-01T12:00:00.000Z');
  const at = (offsetMs: number) => new Date(start + offsetMs).toISOString();
  const answer = (isCorrect: boolean, offsetMs: number): QuestionAttempt => attempt('q1', isCorrect, at(offsetMs));

  const wrong = [answer(false, 0)];
  let queue = getErrorReviewQueue([q], wrong, start);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].stage, 1);
  assert.equal(queue[0].intervalDays, 1);
  assert.equal(queue[0].dueAt, start + DAY_MS);
  assert.equal(queue[0].isDue, false);
  assert.equal(getDueErrorReviews([q], wrong, start + DAY_MS - 1).length, 0);
  assert.equal(getDueErrorReviews([q], wrong, start + DAY_MS).length, 1);

  // Acertou na revisão de D+1 → próxima em 7 dias (D+8).
  const reviewedOnce = [...wrong, answer(true, DAY_MS)];
  queue = getErrorReviewQueue([q], reviewedOnce, start + DAY_MS);
  assert.equal(queue[0].stage, 2);
  assert.equal(queue[0].intervalDays, 7);
  assert.equal(queue[0].dueAt, start + 8 * DAY_MS);
  assert.equal(getDueErrorReviews([q], reviewedOnce, start + 8 * DAY_MS - 1).length, 0);
  assert.equal(getDueErrorReviews([q], reviewedOnce, start + 8 * DAY_MS).length, 1);

  // Acertou na revisão de D+7 → próxima em 30 dias.
  const reviewedTwice = [...reviewedOnce, answer(true, 8 * DAY_MS)];
  queue = getErrorReviewQueue([q], reviewedTwice, start + 8 * DAY_MS);
  assert.equal(queue[0].stage, 3);
  assert.equal(queue[0].intervalDays, 30);
  assert.equal(queue[0].dueAt, start + 38 * DAY_MS);

  // Acertou na revisão de D+30 → graduada, sai da fila.
  const graduated = [...reviewedTwice, answer(true, 38 * DAY_MS)];
  assert.deepEqual(getErrorReviewQueue([q], graduated, start + 38 * DAY_MS), []);
  assert.deepEqual(getDueErrorReviews([q], graduated, start + 40 * DAY_MS), []);
  assert.equal(getWrongQuestionIds([q], graduated).size, 0);
});

test('fila de erros: errar de novo reinicia em D+1 e dias sem revisão continuam vencidos', () => {
  const q = question('q1', 'fisiologia');
  const start = Date.parse('2026-02-01T09:00:00.000Z');
  const at = (days: number) => new Date(start + days * DAY_MS).toISOString();
  const attempts = [
    attempt('q1', false, at(0)),
    attempt('q1', true, at(1)),
    attempt('q1', true, at(8)), // stage 3
    attempt('q1', false, at(20)), // volta para D+1
  ];
  const queue = getErrorReviewQueue([q], attempts, start + 25 * DAY_MS);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].stage, 1);
  assert.equal(queue[0].dueAt, start + 21 * DAY_MS);
  assert.equal(queue[0].isDue, true);
  // Muito depois do vencimento continua na fila (não "expira").
  const later = getDueErrorReviews([q], attempts, start + 200 * DAY_MS);
  assert.deepEqual(later.map((item) => item.question.id), ['q1']);
});

test('fila de erros ignora questões removidas, aceita acerto fora de ordem e ordena por vencimento', () => {
  const questions = [question('q1', 'anatomia'), question('q2', 'fisiologia'), question('q3', 'bioquimica')];
  const start = Date.parse('2026-03-01T12:00:00.000Z');
  const at = (hours: number) => new Date(start + hours * 3_600_000).toISOString();
  const attempts = [
    attempt('q2', false, at(2)),
    attempt('q1', false, at(-13)),
    attempt('q-removida', false, at(0)),
    attempt('q3', true, at(0)), // nunca errou: não entra na fila
  ];
  const now = start + 48 * 3_600_000;
  const due = getDueErrorReviews(questions, attempts, now);
  assert.deepEqual(due.map((item) => item.question.id), ['q1', 'q2']);
  assert.deepEqual(due.map((item) => item.dueAt), [start - 13 * 3_600_000 + DAY_MS, start + 2 * 3_600_000 + DAY_MS]);

  const stats = computeQBankStats(questions, attempts, SUBJECTS, start + 12 * 3_600_000);
  assert.equal(stats.pendingWrongCount, 2);
  assert.equal(stats.errorReviewCount, 2);
  assert.equal(stats.dueErrorReviewCount, 1); // só q1 venceu em 24h
  assert.equal(stats.scheduledErrorReviewCount, 1);
});

test('acerto antes do vencimento não antecipa a revisão', () => {
  const q = question('q1', 'bioquimica');
  const start = Date.parse('2026-04-01T12:00:00.000Z');
  const at = (hours: number) => new Date(start + hours * 3_600_000).toISOString();
  const attempts = [
    attempt('q1', false, at(0)),
    attempt('q1', true, at(1)), // adiantado: continua em D+1
  ];
  const queue = getErrorReviewQueue([q], attempts, start + 2 * 3_600_000);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].stage, 1);
  assert.equal(queue[0].dueAt, start + DAY_MS);
  assert.equal(queue[0].lastAttempt.timestamp, at(0));
  assert.equal(getDueErrorReviews([q], attempts, start + DAY_MS).length, 1);
  assert.equal(getWrongQuestionIds([q], attempts).has('q1'), false);

  // Já na etapa 2, acertar antes dos 7 dias também mantém o vencimento original.
  const stage2 = [...attempts, attempt('q1', true, at(24))];
  const stage2Queue = getErrorReviewQueue([q], stage2, start + 30 * 3_600_000);
  assert.equal(stage2Queue[0].stage, 2);
  assert.equal(stage2Queue[0].dueAt, start + 8 * DAY_MS);
  const early = [...stage2, attempt('q1', true, at(48))];
  const afterEarly = getErrorReviewQueue([q], early, start + 72 * 3_600_000);
  assert.equal(afterEarly[0].stage, 2);
  assert.equal(afterEarly[0].dueAt, start + 8 * DAY_MS);
  // Acertar de novo depois de vencer avança para D+30.
  const late = [...early, attempt('q1', true, at(8 * 24))];
  const afterLate = getErrorReviewQueue([q], late, start + 9 * DAY_MS);
  assert.equal(afterLate[0].stage, 3);
  assert.equal(afterLate[0].dueAt, start + 8 * DAY_MS + 30 * DAY_MS);
});
