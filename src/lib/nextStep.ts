import type { Flashcard, Question, QuestionAttempt, SubjectId } from '../types';
import { isDueToday } from './fsrs.ts';
import { getLatestAttempts } from './progress.ts';

export type NextStep =
  | { kind: 'start'; totalQuestions: number }
  | { kind: 'cards'; due: number }
  | { kind: 'subject'; subject: SubjectId; answered: number; total: number }
  | { kind: 'questions'; answered: number; total: number };

/**
 * A única coisa que a Visão Geral manda fazer agora:
 * cards vencidos > continuar a matéria da última resposta > responder questões.
 */
export function getNextStep(
  questions: Question[],
  attempts: QuestionAttempt[],
  flashcards: Flashcard[]
): NextStep {
  const due = flashcards.filter(isDueToday).length;
  if (due > 0) return { kind: 'cards', due };

  const byId = new Map(questions.map((question) => [question.id, question]));
  const latest = [...getLatestAttempts(attempts, new Set(byId.keys())).values()];
  if (latest.length === 0) return { kind: 'start', totalQuestions: questions.length };

  const last = latest.reduce((a, b) => (b.timestamp >= a.timestamp ? b : a));
  const subject = byId.get(last.questionId)?.subject;
  if (subject) {
    const inSubject = questions.filter((question) => question.subject === subject).length;
    const answered = latest.filter((a) => byId.get(a.questionId)?.subject === subject).length;
    if (answered < inSubject) return { kind: 'subject', subject, answered, total: inSubject };
  }
  return { kind: 'questions', answered: latest.length, total: questions.length };
}
