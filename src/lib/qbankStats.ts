import type { Question, QuestionAttempt, QuestionOrigin, Subject, SubjectId } from '../types';

/**
 * Pure QBank metrics helpers.
 * Attempts linked to questions that are no longer in the bank are ignored everywhere.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Intervalos da revisão espaçada de erros: D+1, D+7 e D+30. */
export const ERROR_REVIEW_INTERVAL_DAYS = [1, 7, 30] as const;
export type ErrorReviewStage = 1 | 2 | 3;

export const NO_TOPIC_LABEL = 'Sem tópico';

export interface SubjectMetric {
  subjectId: SubjectId;
  subjectName: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  accuracyRate: number;
  timedAttempts: number;
  averageTimeMs: number | null;
}

export interface TopicMetric {
  subjectId: SubjectId;
  subjectName: string;
  topic: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  accuracyRate: number;
  timedAttempts: number;
  averageTimeMs: number | null;
}

export interface QBankStats {
  /** Valid attempts (questions still present in the bank). */
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  /** Distinct questions with at least one valid attempt. */
  answeredQuestions: number;
  /** Questions whose latest valid attempt was incorrect. */
  pendingWrongCount: number;
  /** Percentage (0-100) over all valid attempts; null when there are none. */
  accuracyRate: number | null;
  /** Only subjects with at least one valid attempt. */
  bySubject: SubjectMetric[];
  /** Only topics with at least one valid attempt, weakest first. */
  byTopic: TopicMetric[];
  /** Valid attempts that recorded how long the question took. */
  timedAttempts: number;
  totalTimeMs: number;
  averageTimeMs: number | null;
  /** Questions in the D+1/D+7/D+30 error review cycle (due or scheduled). */
  errorReviewCount: number;
  /** Questions in the error review cycle due now. */
  dueErrorReviewCount: number;
  /** Questions in the error review cycle scheduled for later. */
  scheduledErrorReviewCount: number;
}

export interface PendingWrongQuestion {
  question: Question;
  lastAttempt: QuestionAttempt;
}

export interface QuestionHistoryEntry {
  question: Question;
  lastAttempt: QuestionAttempt;
}

export interface ErrorReviewItem {
  question: Question;
  lastAttempt: QuestionAttempt;
  /** 1 = aguardando D+1; 2 = aguardando D+7; 3 = aguardando D+30. */
  stage: ErrorReviewStage;
  intervalDays: (typeof ERROR_REVIEW_INTERVAL_DAYS)[number];
  /** Epoch ms em que a revisão fica disponível. */
  dueAt: number;
  isDue: boolean;
}

export const QBANK_REPEAT_COOLDOWN_MS = 7 * DAY_MS;

/** Teto por questão para não contar tempo com a aba em segundo plano. */
export const MAX_QUESTION_TIME_MS = 30 * 60 * 1000;

function rate(part: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((part / total) * 100);
}

function validTimeSpent(attempt: QuestionAttempt): number | null {
  const value = attempt.timeSpentMs;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Origem da questão, derivada do prefixo do id. */
export function getQuestionOrigin(question: Pick<Question, 'id'>): QuestionOrigin {
  if (question.id.startsWith('q-user-')) return 'minhas';
  if (question.id.startsWith('q-aufrb-')) return 'aulas';
  if (question.id.startsWith('q-enamed-')) return 'enamed';
  return 'geral';
}

/**
 * Latest valid attempt per question. Later timestamps win; on equal timestamps the
 * attempt that appears later in the list wins (same rule the QBank already used).
 */
export function getLatestValidAttempts(
  questions: readonly Pick<Question, 'id'>[],
  attempts: readonly QuestionAttempt[]
): Map<string, QuestionAttempt> {
  const validIds = new Set(questions.map((question) => question.id));
  const latest = new Map<string, QuestionAttempt>();
  for (const attempt of [...attempts].sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
    if (validIds.has(attempt.questionId)) latest.set(attempt.questionId, attempt);
  }
  return latest;
}

/** IDs answered within the seven-day Tutor-mode repeat cooldown. */
export function getRecentlyAnsweredQuestionIds(
  questions: readonly Pick<Question, 'id'>[],
  attempts: readonly QuestionAttempt[],
  now = Date.now()
): Set<string> {
  const recent = new Set<string>();
  for (const [questionId, attempt] of getLatestValidAttempts(questions, attempts)) {
    const timestamp = Date.parse(attempt.timestamp);
    const elapsed = now - timestamp;
    if (Number.isFinite(timestamp) && elapsed >= 0 && elapsed < QBANK_REPEAT_COOLDOWN_MS) {
      recent.add(questionId);
    }
  }
  return recent;
}

/** Questions whose latest valid attempt matches the result, most recent first. */
export function getQuestionHistory(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[],
  isCorrect: boolean
): QuestionHistoryEntry[] {
  const latest = getLatestValidAttempts(questions, attempts);
  const history: QuestionHistoryEntry[] = [];
  for (const question of questions) {
    const lastAttempt = latest.get(question.id);
    if (lastAttempt && lastAttempt.isCorrect === isCorrect) {
      history.push({ question, lastAttempt });
    }
  }
  return history.sort((a, b) => b.lastAttempt.timestamp.localeCompare(a.lastAttempt.timestamp));
}

/** Pending errors: questions whose latest valid attempt was incorrect, most recent first. */
export function getPendingWrongQuestions(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[]
): PendingWrongQuestion[] {
  return getQuestionHistory(questions, attempts, false);
}

/** IDs of questions with a pending error (latest valid attempt incorrect). */
export function getWrongQuestionIds(
  questions: readonly Pick<Question, 'id'>[],
  attempts: readonly QuestionAttempt[]
): Set<string> {
  const wrong = new Set<string>();
  for (const [questionId, attempt] of getLatestValidAttempts(questions, attempts)) {
    if (!attempt.isCorrect) wrong.add(questionId);
  }
  return wrong;
}

/**
 * Fila de revisão espaçada de erros derivada do histórico (nada novo é persistido):
 * - errar coloca a questão em D+1 (1 dia após o erro);
 * - acertar a revisão de D+1 (no dia do vencimento ou depois) agenda D+7 (7 dias após esse acerto);
 * - acertar a revisão de D+7 agenda D+30 (30 dias após esse acerto);
 * - acertar a revisão de D+30 gradua a questão, que sai da fila;
 * - acertar antes de vencer não antecipa a revisão: o agendamento atual é mantido;
 * - errar de novo em qualquer etapa reinicia em D+1.
 * Retorna as questões no ciclo (vencidas e agendadas), ordenadas por vencimento.
 */
export function getErrorReviewQueue(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[],
  now = Date.now()
): ErrorReviewItem[] {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const ordered = attempts
    .map((attempt, index) => ({ attempt, index }))
    .sort(
      (a, b) =>
        a.attempt.timestamp.localeCompare(b.attempt.timestamp) || a.index - b.index
    );

  interface ReviewState {
    stage: ErrorReviewStage;
    dueAt: number;
    lastAttempt: QuestionAttempt;
  }
  const state = new Map<string, ReviewState>();

  for (const { attempt } of ordered) {
    if (!questionById.has(attempt.questionId)) continue;
    const timestamp = Date.parse(attempt.timestamp);
    if (!Number.isFinite(timestamp)) continue;
    const current = state.get(attempt.questionId);

    if (!attempt.isCorrect) {
      state.set(attempt.questionId, {
        stage: 1,
        dueAt: timestamp + ERROR_REVIEW_INTERVAL_DAYS[0] * DAY_MS,
        lastAttempt: attempt,
      });
      continue;
    }

    if (!current) continue; // Acertou sem nunca ter errado: não entra na fila.
    if (timestamp < current.dueAt) continue; // Revisão antecipada: mantém o agendamento.
    if (current.stage === 1) {
      state.set(attempt.questionId, {
        stage: 2,
        dueAt: timestamp + ERROR_REVIEW_INTERVAL_DAYS[1] * DAY_MS,
        lastAttempt: attempt,
      });
    } else if (current.stage === 2) {
      state.set(attempt.questionId, {
        stage: 3,
        dueAt: timestamp + ERROR_REVIEW_INTERVAL_DAYS[2] * DAY_MS,
        lastAttempt: attempt,
      });
    } else {
      state.delete(attempt.questionId);
    }
  }

  const queue: ErrorReviewItem[] = [];
  for (const [questionId, review] of state) {
    const question = questionById.get(questionId);
    if (!question) continue;
    queue.push({
      question,
      lastAttempt: review.lastAttempt,
      stage: review.stage,
      intervalDays: ERROR_REVIEW_INTERVAL_DAYS[review.stage - 1],
      dueAt: review.dueAt,
      isDue: review.dueAt <= now,
    });
  }
  return queue.sort(
    (a, b) => a.dueAt - b.dueAt || a.question.id.localeCompare(b.question.id)
  );
}

/** Revisões de erros vencidas (devidas) no momento `now`. */
export function getDueErrorReviews(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[],
  now = Date.now()
): ErrorReviewItem[] {
  return getErrorReviewQueue(questions, attempts, now).filter((item) => item.isDue);
}

/** Overall, per-subject, per-topic, time and error-review QBank metrics. */
export function computeQBankStats(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[],
  subjects: readonly Pick<Subject, 'id' | 'name'>[],
  now = Date.now()
): QBankStats {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const subjectNames = new Map(subjects.map((subject) => [subject.id, subject.name]));

  let totalAttempts = 0;
  let correctAttempts = 0;
  let timedAttempts = 0;
  let totalTimeMs = 0;
  const answered = new Set<string>();
  const perSubject = new Map<
    SubjectId,
    { total: number; correct: number; timed: number; timeMs: number }
  >();
  const perTopic = new Map<
    string,
    {
      subjectId: SubjectId;
      topic: string;
      total: number;
      correct: number;
      timed: number;
      timeMs: number;
    }
  >();

  for (const attempt of attempts) {
    const question = questionById.get(attempt.questionId);
    if (!question) continue;
    totalAttempts += 1;
    if (attempt.isCorrect) correctAttempts += 1;
    answered.add(question.id);

    const timeSpent = validTimeSpent(attempt);
    if (timeSpent !== null) {
      timedAttempts += 1;
      totalTimeMs += timeSpent;
    }

    const subjectBucket = perSubject.get(question.subject) ?? {
      total: 0,
      correct: 0,
      timed: 0,
      timeMs: 0,
    };
    subjectBucket.total += 1;
    if (attempt.isCorrect) subjectBucket.correct += 1;
    if (timeSpent !== null) {
      subjectBucket.timed += 1;
      subjectBucket.timeMs += timeSpent;
    }
    perSubject.set(question.subject, subjectBucket);

    const topic = question.topic?.trim() || NO_TOPIC_LABEL;
    const topicKey = `${question.subject}\u0000${topic}`;
    const topicBucket = perTopic.get(topicKey) ?? {
      subjectId: question.subject,
      topic,
      total: 0,
      correct: 0,
      timed: 0,
      timeMs: 0,
    };
    topicBucket.total += 1;
    if (attempt.isCorrect) topicBucket.correct += 1;
    if (timeSpent !== null) {
      topicBucket.timed += 1;
      topicBucket.timeMs += timeSpent;
    }
    perTopic.set(topicKey, topicBucket);
  }

  const wrongAttempts = totalAttempts - correctAttempts;
  const pendingWrongCount = getPendingWrongQuestions(questions, attempts).length;
  const errorQueue = getErrorReviewQueue(questions, attempts, now);
  const dueErrorReviewCount = errorQueue.filter((item) => item.isDue).length;

  const bySubject: SubjectMetric[] = [...perSubject.entries()]
    .map(([subjectId, bucket]) => {
      const wrong = bucket.total - bucket.correct;
      return {
        subjectId,
        subjectName: subjectNames.get(subjectId) ?? subjectId,
        totalAttempts: bucket.total,
        correctAttempts: bucket.correct,
        wrongAttempts: wrong,
        accuracyRate: rate(bucket.correct, bucket.total) ?? 0,
        timedAttempts: bucket.timed,
        averageTimeMs: bucket.timed > 0 ? Math.round(bucket.timeMs / bucket.timed) : null,
      };
    })
    .sort(
      (a, b) =>
        b.totalAttempts - a.totalAttempts ||
        a.subjectName.localeCompare(b.subjectName, 'pt-BR')
    );

  const byTopic: TopicMetric[] = [...perTopic.values()]
    .map((bucket) => ({
      subjectId: bucket.subjectId,
      subjectName: subjectNames.get(bucket.subjectId) ?? bucket.subjectId,
      topic: bucket.topic,
      totalAttempts: bucket.total,
      correctAttempts: bucket.correct,
      wrongAttempts: bucket.total - bucket.correct,
      accuracyRate: rate(bucket.correct, bucket.total) ?? 0,
      timedAttempts: bucket.timed,
      averageTimeMs: bucket.timed > 0 ? Math.round(bucket.timeMs / bucket.timed) : null,
    }))
    .sort(
      (a, b) =>
        a.accuracyRate - b.accuracyRate ||
        b.totalAttempts - a.totalAttempts ||
        a.subjectName.localeCompare(b.subjectName, 'pt-BR') ||
        a.topic.localeCompare(b.topic, 'pt-BR')
    );

  return {
    totalAttempts,
    correctAttempts,
    wrongAttempts,
    answeredQuestions: answered.size,
    pendingWrongCount,
    accuracyRate: rate(correctAttempts, totalAttempts),
    bySubject,
    byTopic,
    timedAttempts,
    totalTimeMs,
    averageTimeMs: timedAttempts > 0 ? Math.round(totalTimeMs / timedAttempts) : null,
    errorReviewCount: errorQueue.length,
    dueErrorReviewCount,
    scheduledErrorReviewCount: errorQueue.length - dueErrorReviewCount,
  };
}
