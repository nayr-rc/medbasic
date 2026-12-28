import type { Question, QuestionAttempt, Subject, SubjectId } from '../types';

/**
 * Pure QBank metrics helpers.
 * Attempts linked to questions that are no longer in the bank are ignored everywhere.
 */

export interface SubjectMetric {
  subjectId: SubjectId;
  subjectName: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  accuracyRate: number;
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
}

export interface PendingWrongQuestion {
  question: Question;
  lastAttempt: QuestionAttempt;
}

export interface QuestionHistoryEntry {
  question: Question;
  lastAttempt: QuestionAttempt;
}

export const QBANK_REPEAT_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function rate(part: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((part / total) * 100);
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

/** Overall, per-subject and pending-error QBank metrics derived from the attempt history. */
export function computeQBankStats(
  questions: readonly Question[],
  attempts: readonly QuestionAttempt[],
  subjects: readonly Pick<Subject, 'id' | 'name'>[]
): QBankStats {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const subjectNames = new Map(subjects.map((subject) => [subject.id, subject.name]));

  let totalAttempts = 0;
  let correctAttempts = 0;
  const answered = new Set<string>();
  const perSubject = new Map<SubjectId, { total: number; correct: number }>();

  for (const attempt of attempts) {
    const question = questionById.get(attempt.questionId);
    if (!question) continue;
    totalAttempts += 1;
    if (attempt.isCorrect) correctAttempts += 1;
    answered.add(question.id);
    const bucket = perSubject.get(question.subject) ?? { total: 0, correct: 0 };
    bucket.total += 1;
    if (attempt.isCorrect) bucket.correct += 1;
    perSubject.set(question.subject, bucket);
  }

  const wrongAttempts = totalAttempts - correctAttempts;
  const pendingWrongCount = getPendingWrongQuestions(questions, attempts).length;

  const bySubject = [...perSubject.entries()]
    .map(([subjectId, bucket]) => {
      const wrong = bucket.total - bucket.correct;
      return {
        subjectId,
        subjectName: subjectNames.get(subjectId) ?? subjectId,
        totalAttempts: bucket.total,
        correctAttempts: bucket.correct,
        wrongAttempts: wrong,
        accuracyRate: rate(bucket.correct, bucket.total) ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.totalAttempts - a.totalAttempts ||
        a.subjectName.localeCompare(b.subjectName, 'pt-BR')
    );

  return {
    totalAttempts,
    correctAttempts,
    wrongAttempts,
    answeredQuestions: answered.size,
    pendingWrongCount,
    accuracyRate: rate(correctAttempts, totalAttempts),
    bySubject,
  };
}
