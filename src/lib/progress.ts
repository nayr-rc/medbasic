import type { CornellNote, Flashcard, Question, QuestionAttempt, SubjectId } from '../types';
import { isDueToday } from './fsrs.ts';

export interface SubjectProgress {
  subject: SubjectId;
  totalQuestions: number;
  answeredQuestions: number;
  correctQuestions: number;
  accuracy: number | null;
  totalCards: number;
  dueCards: number;
  notes: number;
}

/**
 * Latest attempt per question (ignores attempts for questions no longer in the bank).
 * Timestamps are ISO strings, so lexicographic comparison is chronological.
 */
export function getLatestAttempts(
  attempts: QuestionAttempt[],
  validQuestionIds?: Set<string>
): Map<string, QuestionAttempt> {
  const latest = new Map<string, QuestionAttempt>();
  for (const attempt of attempts) {
    if (validQuestionIds && !validQuestionIds.has(attempt.questionId)) continue;
    const previous = latest.get(attempt.questionId);
    if (!previous || attempt.timestamp >= previous.timestamp) {
      latest.set(attempt.questionId, attempt);
    }
  }
  return latest;
}

/**
 * Per-subject study progress derived entirely in memory (nothing new is persisted).
 * Accuracy uses the latest attempt of each answered question, so retries do not inflate it.
 */
export function getSubjectProgress(
  subjects: readonly { id: SubjectId }[],
  questions: Question[],
  attempts: QuestionAttempt[],
  flashcards: Flashcard[],
  notes: CornellNote[] = []
): SubjectProgress[] {
  const latest = getLatestAttempts(attempts);
  const progress = new Map<SubjectId, SubjectProgress>();
  for (const { id } of subjects) {
    progress.set(id, {
      subject: id,
      totalQuestions: 0,
      answeredQuestions: 0,
      correctQuestions: 0,
      accuracy: null,
      totalCards: 0,
      dueCards: 0,
      notes: 0,
    });
  }

  for (const question of questions) {
    const row = progress.get(question.subject);
    if (!row) continue;
    row.totalQuestions += 1;
    const attempt = latest.get(question.id);
    if (!attempt) continue;
    row.answeredQuestions += 1;
    if (attempt.isCorrect) row.correctQuestions += 1;
  }

  for (const row of progress.values()) {
    row.accuracy =
      row.answeredQuestions > 0
        ? Math.round((row.correctQuestions / row.answeredQuestions) * 100)
        : null;
  }

  for (const card of flashcards) {
    const row = progress.get(card.subject);
    if (!row) continue;
    row.totalCards += 1;
    if (isDueToday(card)) row.dueCards += 1;
  }

  for (const note of notes) {
    const row = progress.get(note.subject);
    if (row) row.notes += 1;
  }

  return [...progress.values()];
}
