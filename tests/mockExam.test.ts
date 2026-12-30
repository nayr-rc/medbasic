import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildMockExam,
  computeMockExamReport,
  filterMockExamPool,
  formatCountdown,
  formatDuration,
  mockExamToAttempts,
  pickMockExamQuestions,
  sortMockExamsNewestFirst,
} from '../src/lib/mockExam.ts';
import type { MockExam, Question, Subject } from '../src/types/index.ts';

const question = (
  id: string,
  subject: string,
  overrides: Partial<Question> = {}
): Question => ({
  id,
  subject,
  difficulty: 'Média',
  topic: 'Tópico geral',
  stem: `Enunciado ${id}`,
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanation: 'Explicação',
  source: 'Teste',
  ...overrides,
});

const QUESTIONS: Question[] = [
  question('q-1', 'anatomia', { topic: 'Membro superior', difficulty: 'Fácil' }),
  question('q-2', 'anatomia', { topic: 'Membro superior', difficulty: 'Média' }),
  question('q-aufrb-1', 'bioquimica', { topic: 'Glicólise', difficulty: 'Difícil' }),
  question('q-enamed-1', 'fisiologia', { topic: undefined, difficulty: 'Média' }),
  question('q-user-1', 'farmacologia', { topic: 'Farmacocinética', difficulty: 'Média' }),
];

const SUBJECTS: Subject[] = [
  { id: 'anatomia', name: 'Anatomia', short: 'ANATO', color: 'x', accentHex: '#000000' },
  { id: 'fisiologia', name: 'Fisiologia', short: 'FISIO', color: 'x', accentHex: '#000000' },
  { id: 'bioquimica', name: 'Bioquímica', short: 'BIOQ', color: 'x', accentHex: '#000000' },
];

test('pool do simulado filtra por disciplina e origem (inclui questões do aluno)', () => {
  assert.deepEqual(
    filterMockExamPool(QUESTIONS, { subjectId: null, origin: 'all' }).map((q) => q.id),
    ['q-1', 'q-2', 'q-aufrb-1', 'q-enamed-1', 'q-user-1']
  );
  assert.deepEqual(
    filterMockExamPool(QUESTIONS, { subjectId: 'anatomia', origin: 'all' }).map((q) => q.id),
    ['q-1', 'q-2']
  );
  assert.deepEqual(
    filterMockExamPool(QUESTIONS, { subjectId: null, origin: 'aulas' }).map((q) => q.id),
    ['q-aufrb-1']
  );
  assert.deepEqual(
    filterMockExamPool(QUESTIONS, { subjectId: null, origin: 'minhas' }).map((q) => q.id),
    ['q-user-1']
  );
  assert.deepEqual(
    filterMockExamPool(QUESTIONS, { subjectId: 'fisiologia', origin: 'enamed' }).map((q) => q.id),
    ['q-enamed-1']
  );
  assert.deepEqual(filterMockExamPool(QUESTIONS, { subjectId: 'fisiologia', origin: 'aulas' }), []);
});

test('sorteio do simulado não repete questões e respeita o tamanho do pool', () => {
  const picked = pickMockExamQuestions(QUESTIONS, 3, () => 0);
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map((q) => q.id)).size, 3);
  for (const item of picked) assert.ok(QUESTIONS.includes(item));

  const all = pickMockExamQuestions(QUESTIONS, 50, () => 0.25);
  assert.equal(all.length, QUESTIONS.length);
  assert.deepEqual([...all.map((q) => q.id)].sort(), [...QUESTIONS.map((q) => q.id)].sort());

  assert.deepEqual(pickMockExamQuestions(QUESTIONS, 0), []);
  assert.deepEqual(pickMockExamQuestions(QUESTIONS, -2), []);
  assert.deepEqual(pickMockExamQuestions(QUESTIONS, Number.NaN), []);
  // Não muta a lista original.
  assert.deepEqual(QUESTIONS.map((q) => q.id), ['q-1', 'q-2', 'q-aufrb-1', 'q-enamed-1', 'q-user-1']);
});

test('monta o simulado com snapshot de metadados, correção e tempo', () => {
  const createdAt = Date.parse('2026-12-29T10:00:00.000Z');
  const finishedAt = createdAt + 125_400;
  const exam = buildMockExam({
    createdAt,
    finishedAt,
    durationMinutes: 30,
    autoSubmitted: false,
    subjectId: 'anatomia',
    origin: 'all',
    randomId: () => 'mock-1',
    items: [
      { question: QUESTIONS[0], selectedIndex: 0, timeSpentMs: 12_000.4 },
      { question: QUESTIONS[1], selectedIndex: 2, timeSpentMs: 30_000 },
      { question: QUESTIONS[2], selectedIndex: null, timeSpentMs: -50 },
    ],
  });

  assert.equal(exam.id, 'mock-1');
  assert.equal(exam.createdAt, '2026-12-29T10:00:00.000Z');
  assert.equal(exam.finishedAt, new Date(finishedAt).toISOString());
  assert.equal(exam.elapsedMs, 125_400);
  assert.equal(exam.durationMinutes, 30);
  assert.equal(exam.autoSubmitted, false);
  assert.equal(exam.subjectId, 'anatomia');
  assert.equal(exam.origin, 'all');
  assert.deepEqual(exam.items, [
    {
      questionId: 'q-1',
      selectedIndex: 0,
      isCorrect: true,
      timeSpentMs: 12_000,
      subject: 'anatomia',
      topic: 'Membro superior',
      difficulty: 'Fácil',
      origin: 'geral',
    },
    {
      questionId: 'q-2',
      selectedIndex: 2,
      isCorrect: false,
      timeSpentMs: 30_000,
      subject: 'anatomia',
      topic: 'Membro superior',
      difficulty: 'Média',
      origin: 'geral',
    },
    {
      questionId: 'q-aufrb-1',
      selectedIndex: null,
      isCorrect: false,
      timeSpentMs: 0,
      subject: 'bioquimica',
      topic: 'Glicólise',
      difficulty: 'Difícil',
      origin: 'aulas',
    },
  ]);

  const attempts = mockExamToAttempts(exam);
  assert.deepEqual(attempts, [
    {
      questionId: 'q-1',
      selectedIndex: 0,
      isCorrect: true,
      timestamp: exam.finishedAt,
      timeSpentMs: 12_000,
    },
    {
      questionId: 'q-2',
      selectedIndex: 2,
      isCorrect: false,
      timestamp: exam.finishedAt,
      timeSpentMs: 30_000,
    },
  ]);
});

test('relatório do simulado: nota, tempo e breakdown por disciplina, tópico, dificuldade e origem', () => {
  const createdAt = Date.parse('2026-12-29T10:00:00.000Z');
  const exam: MockExam = buildMockExam({
    createdAt,
    finishedAt: createdAt + 300_000,
    durationMinutes: null,
    autoSubmitted: true,
    subjectId: null,
    origin: 'all',
    randomId: () => 'mock-2',
    items: [
      { question: QUESTIONS[0], selectedIndex: 0, timeSpentMs: 10_000 },
      { question: QUESTIONS[1], selectedIndex: 1, timeSpentMs: 20_000 },
      { question: QUESTIONS[2], selectedIndex: null, timeSpentMs: 5_000 },
      { question: QUESTIONS[3], selectedIndex: 3, timeSpentMs: 20_000 },
      { question: QUESTIONS[4], selectedIndex: 0, timeSpentMs: 5_000 },
      { question: question('q-desconhecida', 'cardiologia', { topic: undefined }), selectedIndex: 0, timeSpentMs: 0 },
    ],
  });

  const report = computeMockExamReport(exam, SUBJECTS);
  assert.equal(report.total, 6);
  assert.equal(report.answered, 5);
  assert.equal(report.correct, 3);
  assert.equal(report.wrong, 2);
  assert.equal(report.unanswered, 1);
  assert.equal(report.scorePercent, 50);
  assert.equal(report.accuracyRate, 60);
  assert.equal(report.totalTimeMs, 60_000);
  assert.equal(report.averageTimeMs, 10_000);
  assert.deepEqual(report.wrongQuestionIds, ['q-2', 'q-aufrb-1', 'q-enamed-1']);
  assert.deepEqual(report.byDifficulty.map((row) => [row.label, row.total, row.correct, row.accuracyRate]), [
    ['Fácil', 1, 1, 100],
    ['Média', 4, 2, 50],
    ['Difícil', 1, 0, 0],
  ]);
  assert.deepEqual(report.byOrigin.map((row) => [row.key, row.total, row.correct, row.accuracyRate]), [
    ['enamed', 1, 0, 0],
    ['aulas', 1, 0, 0],
    ['geral', 3, 2, 67],
    ['minhas', 1, 1, 100],
  ]);
  const anatomia = report.bySubject.find((row) => row.key === 'anatomia');
  assert.equal(anatomia?.label, 'Anatomia');
  assert.equal(anatomia?.total, 2);
  assert.equal(anatomia?.correct, 1);
  assert.equal(anatomia?.accuracyRate, 50);
  assert.equal(anatomia?.averageTimeMs, 15_000);
  assert.equal(report.bySubject.find((row) => row.key === 'cardiologia')?.label, 'cardiologia');
  // Tópicos iguais em disciplinas diferentes não são fundidos.
  const membro = report.byTopic.find((row) => row.key === 'anatomia\u0000Membro superior');
  assert.equal(membro?.total, 2);
  assert.equal(membro?.accuracyRate, 50);
  const glicolise = report.byTopic.find((row) => row.key === 'bioquimica\u0000Glicólise');
  assert.equal(glicolise?.unanswered, 1);
  assert.equal(glicolise?.wrong, 0);
  assert.equal(report.byTopic.filter((row) => row.label === 'Sem tópico').length, 2);

  // Ordenação do histórico: mais recente primeiro.
  const older = { ...exam, id: 'mock-0', finishedAt: '2026-12-28T10:00:00.000Z', createdAt: '2026-12-28T09:50:00.000Z' };
  const newer = { ...exam, id: 'mock-3', finishedAt: '2026-12-30T10:00:00.000Z', createdAt: '2026-12-30T09:50:00.000Z' };
  assert.deepEqual(sortMockExamsNewestFirst([exam, older, newer]).map((item) => item.id), ['mock-3', 'mock-2', 'mock-0']);
});

test('formatação de tempo do simulado', () => {
  assert.equal(formatDuration(0), '0s');
  assert.equal(formatDuration(45_000), '45s');
  assert.equal(formatDuration(90_000), '1min 30s');
  assert.equal(formatDuration(3_900_000), '1h 05min');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(1_000), '00:01');
  assert.equal(formatCountdown(59_001), '01:00');
  assert.equal(formatCountdown(3_600_000), '1:00:00');
  assert.equal(formatCountdown(-500), '00:00');
});
