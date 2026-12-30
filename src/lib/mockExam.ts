import type {
  MockExam,
  MockExamItem,
  Question,
  QuestionAttempt,
  QuestionOrigin,
  Subject,
  SubjectId,
} from '../types';
import { getQuestionOrigin } from './qbankStats.ts';

export type MockExamOrigin = QuestionOrigin | 'all';

export interface MockExamConfig {
  subjectId: SubjectId | null;
  origin: MockExamOrigin;
  count: number;
  durationMinutes: number | null;
}

export const MOCK_EXAM_COUNT_OPTIONS = [10, 20, 30, 50] as const;
export const MOCK_EXAM_DURATION_OPTIONS = [15, 30, 45, 60, 90] as const;

export const MOCK_EXAM_ORIGIN_LABELS: Record<MockExamOrigin, string> = {
  all: 'Todas as origens',
  enamed: 'Enamed',
  aulas: 'Aulas da UFRB',
  geral: 'Banco geral',
  minhas: 'Adicionadas por mim',
};

export const MOCK_EXAM_DIFFICULTY_ORDER = ['Fácil', 'Média', 'Difícil'] as const;

/** Questões elegíveis para o simulado conforme disciplina e origem. */
export function filterMockExamPool(
  questions: readonly Question[],
  config: Pick<MockExamConfig, 'subjectId' | 'origin'>
): Question[] {
  return questions.filter(
    (question) =>
      (config.subjectId === null || question.subject === config.subjectId) &&
      (config.origin === 'all' || getQuestionOrigin(question) === config.origin)
  );
}

/** Fisher-Yates (não muta a lista original). */
export function shuffleItems<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Sorteia até `count` questões do pool, sem repetição e em ordem aleatória. */
export function pickMockExamQuestions(
  questions: readonly Question[],
  count: number,
  random: () => number = Math.random
): Question[] {
  if (!Number.isFinite(count) || count <= 0) return [];
  if (count >= questions.length) return shuffleItems(questions, random);
  return shuffleItems(questions, random).slice(0, Math.floor(count));
}

export interface MockExamDraftItem {
  question: Question;
  selectedIndex: number | null;
  timeSpentMs: number;
}

export interface BuildMockExamInput {
  createdAt: number;
  finishedAt: number;
  durationMinutes: number | null;
  autoSubmitted: boolean;
  subjectId: SubjectId | null;
  origin: MockExamOrigin;
  items: MockExamDraftItem[];
  randomId?: () => string;
}

export function createMockExamId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `mock-${crypto.randomUUID()}`;
  }
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeTime(timeSpentMs: number): number {
  return Number.isFinite(timeSpentMs) && timeSpentMs > 0 ? Math.round(timeSpentMs) : 0;
}

/** Monta o simulado finalizado com o snapshot das questões e das respostas. */
export function buildMockExam(input: BuildMockExamInput): MockExam {
  const items: MockExamItem[] = input.items.map(({ question, selectedIndex, timeSpentMs }) => {
    const topic = question.topic?.trim();
    return {
      questionId: question.id,
      selectedIndex,
      isCorrect: selectedIndex !== null && selectedIndex === question.correctIndex,
      timeSpentMs: sanitizeTime(timeSpentMs),
      subject: question.subject,
      ...(topic ? { topic } : {}),
      difficulty: question.difficulty,
      origin: getQuestionOrigin(question),
    };
  });

  return {
    id: (input.randomId ?? createMockExamId)(),
    createdAt: new Date(input.createdAt).toISOString(),
    finishedAt: new Date(input.finishedAt).toISOString(),
    elapsedMs: Math.max(0, Math.round(input.finishedAt - input.createdAt)),
    durationMinutes: input.durationMinutes,
    autoSubmitted: input.autoSubmitted,
    subjectId: input.subjectId,
    origin: input.origin,
    items,
  };
}

export interface MockExamBreakdownRow {
  key: string;
  label: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  /** Acertos / total da linha, 0-100. */
  accuracyRate: number;
  averageTimeMs: number | null;
}

export interface MockExamReport {
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  unanswered: number;
  /** Nota do simulado: acertos / total de questões, 0-100. */
  scorePercent: number;
  /** Acertos / questões respondidas; null quando nada foi respondido. */
  accuracyRate: number | null;
  totalTimeMs: number;
  /** Tempo médio por questão do simulado. */
  averageTimeMs: number | null;
  bySubject: MockExamBreakdownRow[];
  byTopic: MockExamBreakdownRow[];
  byDifficulty: MockExamBreakdownRow[];
  byOrigin: MockExamBreakdownRow[];
  /** Questões erradas ou não respondidas (para "refazer erros"). */
  wrongQuestionIds: string[];
}

function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function buildBreakdown(
  items: readonly MockExamItem[],
  keyOf: (item: MockExamItem) => string,
  labelOf: (item: MockExamItem) => string,
  order?: readonly string[]
): MockExamBreakdownRow[] {
  const buckets = new Map<string, { label: string; items: MockExamItem[] }>();
  for (const item of items) {
    const key = keyOf(item);
    const bucket = buckets.get(key) ?? { label: labelOf(item), items: [] };
    bucket.items.push(item);
    buckets.set(key, bucket);
  }
  const rows = [...buckets.entries()].map(([key, bucket]) => {
    const total = bucket.items.length;
    const correct = bucket.items.filter((item) => item.isCorrect).length;
    const unanswered = bucket.items.filter((item) => item.selectedIndex === null).length;
    const timeTotal = bucket.items.reduce((sum, item) => sum + sanitizeTime(item.timeSpentMs), 0);
    return {
      key,
      label: bucket.label,
      total,
      correct,
      wrong: total - correct - unanswered,
      unanswered,
      accuracyRate: percent(correct, total),
      averageTimeMs: total > 0 ? Math.round(timeTotal / total) : null,
    };
  });
  if (order) {
    return rows.sort((a, b) => {
      const ai = order.indexOf(a.key);
      const bi = order.indexOf(b.key);
      return (ai === -1 ? order.length : ai) - (bi === -1 ? order.length : bi) || a.label.localeCompare(b.label, 'pt-BR');
    });
  }
  return rows.sort(
    (a, b) =>
      a.accuracyRate - b.accuracyRate ||
      b.total - a.total ||
      a.label.localeCompare(b.label, 'pt-BR')
  );
}

/** Relatório derivado do simulado persistido (funciona offline e sem as questões originais). */
export function computeMockExamReport(
  exam: MockExam,
  subjects: readonly Pick<Subject, 'id' | 'name'>[] = []
): MockExamReport {
  const subjectNames = new Map(subjects.map((subject) => [subject.id, subject.name]));
  const total = exam.items.length;
  const correct = exam.items.filter((item) => item.isCorrect).length;
  const answered = exam.items.filter((item) => item.selectedIndex !== null).length;
  const unanswered = total - answered;
  const wrong = answered - correct;
  const totalTimeMs = exam.items.reduce((sum, item) => sum + sanitizeTime(item.timeSpentMs), 0);

  return {
    total,
    answered,
    correct,
    wrong,
    unanswered,
    scorePercent: percent(correct, total),
    accuracyRate: answered > 0 ? percent(correct, answered) : null,
    totalTimeMs,
    averageTimeMs: total > 0 ? Math.round(totalTimeMs / total) : null,
    bySubject: buildBreakdown(
      exam.items,
      (item) => item.subject,
      (item) => subjectNames.get(item.subject) ?? item.subject
    ),
    byTopic: buildBreakdown(
      exam.items,
      (item) => `${item.subject}\u0000${item.topic?.trim() || 'Sem tópico'}`,
      (item) => item.topic?.trim() || 'Sem tópico'
    ),
    byDifficulty: buildBreakdown(
      exam.items,
      (item) => item.difficulty,
      (item) => item.difficulty,
      MOCK_EXAM_DIFFICULTY_ORDER
    ),
    byOrigin: buildBreakdown(
      exam.items,
      (item) => item.origin,
      (item) => MOCK_EXAM_ORIGIN_LABELS[item.origin],
      ['enamed', 'aulas', 'geral', 'minhas']
    ),
    wrongQuestionIds: exam.items.filter((item) => !item.isCorrect).map((item) => item.questionId),
  };
}

/** Cada questão respondida no simulado vira uma tentativa no histórico do QBank. */
export function mockExamToAttempts(exam: MockExam): QuestionAttempt[] {
  return exam.items.flatMap((item) =>
    item.selectedIndex === null
      ? []
      : [
          {
            questionId: item.questionId,
            selectedIndex: item.selectedIndex,
            isCorrect: item.isCorrect,
            timestamp: exam.finishedAt,
            timeSpentMs: sanitizeTime(item.timeSpentMs),
          },
        ]
  );
}

/** Simulados do mais recente para o mais antigo. */
export function sortMockExamsNewestFirst(exams: readonly MockExam[]): MockExam[] {
  return [...exams].sort(
    (a, b) => b.finishedAt.localeCompare(a.finishedAt) || b.createdAt.localeCompare(a.createdAt)
  );
}

/** Formata milissegundos como "1h 05min", "12min 30s" ou "45s". */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}min`;
  if (minutes > 0) return `${minutes}min ${String(seconds).padStart(2, '0')}s`;
  return `${seconds}s`;
}

/** Formata o cronômetro regressivo como "MM:SS" (ou "H:MM:SS" acima de 1h). */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil((Number.isFinite(ms) ? ms : 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
