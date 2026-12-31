import type { Question, SubjectId } from '../types';
import type { MockExamOrigin } from './mockExam';
import { MOCK_EXAM_RUNNING_STORAGE_KEY, storageKey } from './storage.ts';
import { MAX_QUESTION_TIME_MS } from './qbankStats.ts';

/**
 * Sessão local de um simulado em andamento.
 * Fica apenas no localStorage deste navegador (separada por usuário quando há conta);
 * não é sincronizada entre aparelhos nem incluída no backup.
 */

export const RUNNING_MOCK_EXAM_VERSION = 1;

export interface RunningMockExamItem {
  question: Question;
  selectedIndex: number | null;
  timeSpentMs: number;
}

export interface RunningMockExamSession {
  createdAt: number;
  deadline: number | null;
  durationMinutes: number | null;
  subjectId: SubjectId | null;
  origin: MockExamOrigin;
  items: RunningMockExamItem[];
}

export interface RunningMockExamInput {
  session: RunningMockExamSession;
  currentIndex: number;
  currentQuestionElapsedMs: number;
}

export interface RunningMockExamSnapshot extends RunningMockExamInput {
  version: typeof RUNNING_MOCK_EXAM_VERSION;
  savedAt: number;
}

export interface RestoredRunningMockExam {
  session: RunningMockExamSession;
  currentIndex: number;
}

const ORIGINS = new Set(['all', 'enamed', 'aulas', 'geral', 'minhas']);
const DIFFICULTIES = new Set(['Fácil', 'Média', 'Difícil']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isQuestionSnapshot(value: unknown): value is Question {
  if (!isRecord(value)) return false;
  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.subject) ||
    !isNonEmptyString(value.stem) ||
    !isNonEmptyString(value.explanation) ||
    typeof value.difficulty !== 'string' ||
    !DIFFICULTIES.has(value.difficulty) ||
    !Array.isArray(value.options) ||
    value.options.length < 4 ||
    value.options.length > 5 ||
    !value.options.every(isNonEmptyString) ||
    !isFiniteNumber(value.correctIndex) ||
    !Number.isInteger(value.correctIndex) ||
    value.correctIndex < 0 ||
    value.correctIndex >= value.options.length
  ) {
    return false;
  }
  if (value.topic !== undefined && !isNonEmptyString(value.topic)) return false;
  if (value.source !== undefined && typeof value.source !== 'string') return false;
  if (value.reviewedBy !== undefined && !isNonEmptyString(value.reviewedBy)) return false;
  if (value.reviewedAt !== undefined && typeof value.reviewedAt !== 'string') return false;
  if (
    value.references !== undefined &&
    (!Array.isArray(value.references) || !value.references.every(isNonEmptyString))
  ) {
    return false;
  }
  if (value.image !== undefined) {
    if (
      !isRecord(value.image) ||
      !isNonEmptyString(value.image.src) ||
      !isNonEmptyString(value.image.alt)
    ) {
      return false;
    }
  }
  if (value.table !== undefined) {
    if (
      !isRecord(value.table) ||
      !Array.isArray(value.table.headers) ||
      value.table.headers.length < 2 ||
      !value.table.headers.every(isNonEmptyString) ||
      !Array.isArray(value.table.rows) ||
      !value.table.rows.every(
        (row) =>
          Array.isArray(row) &&
          row.length === (value.table as { headers: unknown[] }).headers.length &&
          row.every((cell) => typeof cell === 'string')
      )
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Valida um snapshot persistido e incorpora o tempo parcial da questão atual
 * ao total dela, para que o tempo não se perca ao recarregar.
 */
export function parseRunningMockExamSnapshot(raw: unknown): RestoredRunningMockExam | null {
  if (!isRecord(raw) || raw.version !== RUNNING_MOCK_EXAM_VERSION) return null;
  if (!isRecord(raw.session)) return null;

  const rawSession = raw.session;
  const { createdAt, durationMinutes, deadline, subjectId, origin, items } = rawSession;
  if (!isFiniteNumber(createdAt) || createdAt <= 0) return null;
  if (
    durationMinutes !== null &&
    (!isFiniteNumber(durationMinutes) ||
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > 600)
  ) {
    return null;
  }
  if (durationMinutes === null) {
    if (deadline !== null) return null;
  } else if (
    !isFiniteNumber(deadline) ||
    Math.abs(deadline - (createdAt + durationMinutes * 60_000)) > 1
  ) {
    return null;
  }
  if (subjectId !== null && !isNonEmptyString(subjectId)) return null;
  if (typeof origin !== 'string' || !ORIGINS.has(origin)) return null;
  if (!Array.isArray(items) || items.length === 0 || items.length > 500) return null;

  const parsedItems: RunningMockExamItem[] = [];
  for (const item of items) {
    if (!isRecord(item) || !isQuestionSnapshot(item.question)) return null;
    const optionCount = item.question.options.length;
    if (
      item.selectedIndex !== null &&
      (!isFiniteNumber(item.selectedIndex) ||
        !Number.isInteger(item.selectedIndex) ||
        item.selectedIndex < 0 ||
        item.selectedIndex >= optionCount)
    ) {
      return null;
    }
    if (!isFiniteNumber(item.timeSpentMs) || item.timeSpentMs < 0) return null;
    parsedItems.push({
      question: item.question,
      selectedIndex: item.selectedIndex as number | null,
      timeSpentMs: Math.round(item.timeSpentMs),
    });
  }

  const currentIndex = raw.currentIndex;
  if (
    !isFiniteNumber(currentIndex) ||
    !Number.isInteger(currentIndex) ||
    currentIndex < 0 ||
    currentIndex >= parsedItems.length
  ) {
    return null;
  }
  const currentQuestionElapsedMs = raw.currentQuestionElapsedMs;
  if (!isFiniteNumber(currentQuestionElapsedMs) || currentQuestionElapsedMs < 0) return null;
  if (!isFiniteNumber(raw.savedAt) || raw.savedAt < 0) return null;

  const partial = Math.min(Math.round(currentQuestionElapsedMs), MAX_QUESTION_TIME_MS);
  const mergedItems = parsedItems.map((item, index) =>
    index === currentIndex
      ? {
          ...item,
          timeSpentMs: Math.min(MAX_QUESTION_TIME_MS, item.timeSpentMs + partial),
        }
      : item
  );

  return {
    session: {
      createdAt,
      deadline: deadline as number | null,
      durationMinutes: durationMinutes as number | null,
      subjectId: subjectId as SubjectId | null,
      origin: origin as MockExamOrigin,
      items: mergedItems,
    },
    currentIndex,
  };
}

function sessionStorageKey(userId?: string | null): string {
  return storageKey(MOCK_EXAM_RUNNING_STORAGE_KEY, userId ?? undefined);
}

export function saveRunningMockExam(
  userId: string | null | undefined,
  input: RunningMockExamInput
): boolean {
  if (typeof localStorage === 'undefined') return false;
  const snapshot: RunningMockExamSnapshot = {
    version: RUNNING_MOCK_EXAM_VERSION,
    session: input.session,
    currentIndex: input.currentIndex,
    currentQuestionElapsedMs: Math.min(Math.max(0, input.currentQuestionElapsedMs), MAX_QUESTION_TIME_MS),
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(sessionStorageKey(userId), JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadRunningMockExam(
  userId?: string | null
): RestoredRunningMockExam | null {
  if (typeof localStorage === 'undefined') return null;
  const key = sessionStorageKey(userId);
  try {
    const rawText = localStorage.getItem(key);
    if (rawText === null) return null;
    const restored = parseRunningMockExamSnapshot(JSON.parse(rawText) as unknown);
    if (!restored) localStorage.removeItem(key);
    return restored;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage access failures
    }
    return null;
  }
}

export function hasRunningMockExam(userId?: string | null): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const rawText = localStorage.getItem(sessionStorageKey(userId));
    if (rawText === null) return false;
    return parseRunningMockExamSnapshot(JSON.parse(rawText) as unknown) !== null;
  } catch {
    return false;
  }
}

export function clearRunningMockExam(userId?: string | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(sessionStorageKey(userId));
  } catch {
    // ignore storage access failures
  }
}
