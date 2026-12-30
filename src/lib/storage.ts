import { useState, useEffect, useRef } from 'react';
import type { Subject, SubjectId } from '../types';
import { DEFAULT_SUBJECTS } from '../data/subjects.ts';

export const STORAGE_PREFIX = 'medbasic_hub_v1_';
export const storageKey = (key: string, userId?: string): string =>
  `${STORAGE_PREFIX}${key === 'theme' || !userId ? '' : `user_${userId}_`}${key}`;
export const LEGACY_MIGRATION_OWNER_KEY = `${STORAGE_PREFIX}legacy_migration_owner`;

/** Allowlist of persisted keys accepted by backup restore. */
export const IMPORTABLE_KEYS = [
  'flashcards',
  'subjects',
  'questions',
  'attempts',
  'notes',
  'note_folders',
  'exams',
  'pomodoro_logs',
  'agenda_items',
  'mock_exams',
  'reports',
  'theme',
] as const;

const DATA_KEYS: readonly string[] = IMPORTABLE_KEYS.filter((k) => k !== 'theme');
const KNOWN_KEYS = new Set<string>(IMPORTABLE_KEYS);

const CUSTOM_SUBJECT_COLOR =
  'bg-slate-100 text-slate-800 dark:bg-slate-950/60 dark:text-slate-300';
const SUBJECT_COLORS = new Set([
  ...DEFAULT_SUBJECTS.map((subject) => subject.color),
  CUSTOM_SUBJECT_COLOR,
]);
const QUESTION_DIFFICULTIES = new Set(['Fácil', 'Média', 'Difícil']);
const QUESTION_ORIGINS = new Set(['enamed', 'aulas', 'geral', 'minhas']);
const MOCK_EXAM_ORIGINS = new Set(['all', 'enamed', 'aulas', 'geral', 'minhas']);
const CONFIDENCE_LEVELS = new Set(['baixa', 'media', 'alta']);
const AGENDA_CATEGORIES = new Set(['atividade', 'prova', 'trabalho', 'outro']);
const AGENDA_REMINDERS = new Set(['3-days', '2-days', '1-day', '1-hour']);
const REPORT_TARGET_TYPES = new Set(['question', 'flashcard']);
const REPORT_REASONS = new Set([
  'gabarito',
  'enunciado',
  'alternativas',
  'explicacao',
  'imagem',
  'referencia',
  'outro',
]);
const IMAGE_POSITIONS = new Set(['front', 'back']);

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStrArray = (v: unknown): boolean => Array.isArray(v) && v.every(isStr);
const optional = (v: unknown, predicate: (x: unknown) => boolean): boolean =>
  v === undefined || predicate(v);
const isSubjectId = (v: unknown): v is SubjectId => nonEmptyStr(v);
const nonEmptyStr = (v: unknown): boolean => isStr(v) && v.trim().length > 0;
const isValidSubject = (v: unknown): v is Subject =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  nonEmptyStr(v.name) &&
  nonEmptyStr(v.short) &&
  isStr(v.color) &&
  SUBJECT_COLORS.has(v.color) &&
  isStr(v.accentHex) &&
  /^#[0-9a-fA-F]{6}$/.test(v.accentHex);
const isISODate = (v: unknown): boolean => {
  if (!isStr(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d;
};
const isParseableDate = (v: unknown): boolean => isStr(v) && !Number.isNaN(Date.parse(v));
const isLocalDateTime = (v: unknown): boolean => {
  if (!isStr(v) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return false;
  const parsed = new Date(v);
  if (Number.isNaN(parsed.getTime())) return false;
  const [date, time] = v.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day &&
    parsed.getHours() === hours &&
    parsed.getMinutes() === minutes
  );
};

const isSafeQuestionImageSrc = (v: unknown): boolean => {
  if (!nonEmptyStr(v)) return false;
  const src = (v as string).trim();
  if (src.length > 500) return false;
  if (/^https:\/\/[^\s]+$/i.test(src)) return true;
  // Caminho relativo dentro de public/ (ex.: radiology/rx-mao.webp).
  return /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(src) && !src.includes('..');
};
const isZeroOne = (v: unknown): v is number => isNum(v) && v >= 0 && v <= 1;
const isOcclusionRegion = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isZeroOne(v.x) &&
  isZeroOne(v.y) &&
  isNum(v.width) &&
  v.width > 0 &&
  v.width <= 1 &&
  isNum(v.height) &&
  v.height > 0 &&
  v.height <= 1 &&
  (v.x as number) + (v.width as number) <= 1.0001 &&
  (v.y as number) + (v.height as number) <= 1.0001 &&
  optional(v.label, isStr);
const isValidFlashcardImage = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.mediaId) &&
  nonEmptyStr(v.alt) &&
  isStr(v.position) &&
  IMAGE_POSITIONS.has(v.position) &&
  optional(v.caption, isStr);
const isValidFlashcardOcclusion = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.mediaId) &&
  nonEmptyStr(v.alt) &&
  Array.isArray(v.hidden) &&
  v.hidden.length > 0 &&
  v.hidden.every(isOcclusionRegion);
const isValidQuestionImage = (v: unknown): boolean =>
  isRecord(v) &&
  isSafeQuestionImageSrc(v.src) &&
  nonEmptyStr(v.alt) &&
  optional(v.caption, isStr) &&
  optional(v.credit, isStr);
const isValidQuestionTable = (v: unknown): boolean =>
  isRecord(v) &&
  optional(v.caption, isStr) &&
  Array.isArray(v.headers) &&
  v.headers.length >= 2 &&
  v.headers.length <= 12 &&
  v.headers.every(nonEmptyStr) &&
  Array.isArray(v.rows) &&
  v.rows.length >= 1 &&
  v.rows.length <= 50 &&
  v.rows.every(
    (row) =>
      Array.isArray(row) &&
      row.length === (v.headers as unknown[]).length &&
      row.every(isStr)
  );
const isStringList = (v: unknown): boolean => Array.isArray(v) && v.every(nonEmptyStr);

const isValidFlashcard = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isSubjectId(v.subject) &&
  nonEmptyStr(v.front) &&
  nonEmptyStr(v.back) &&
  isISODate(v.dueDate) &&
  optional(v.source, isStr) &&
  optional(v.lastReviewed, isStr) &&
  optional(v.tags, isStrArray) &&
  optional(v.image, isValidFlashcardImage) &&
  optional(v.occlusion, isValidFlashcardOcclusion) &&
  !(v.image !== undefined && v.occlusion !== undefined) &&
  optional(v.reviewedBy, nonEmptyStr) &&
  optional(v.reviewedAt, isISODate) &&
  isNum(v.stability) &&
  v.stability > 0 &&
  isNum(v.difficulty) &&
  isNum(v.reps) &&
  isNum(v.lapses);

const isValidQuestion = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isSubjectId(v.subject) &&
  nonEmptyStr(v.stem) &&
  nonEmptyStr(v.explanation) &&
  isStr(v.difficulty) &&
  QUESTION_DIFFICULTIES.has(v.difficulty) &&
  optional(v.source, isStr) &&
  optional(v.topic, nonEmptyStr) &&
  optional(v.image, isValidQuestionImage) &&
  optional(v.table, isValidQuestionTable) &&
  optional(v.references, isStringList) &&
  optional(v.reviewedBy, nonEmptyStr) &&
  optional(v.reviewedAt, isISODate) &&
  Array.isArray(v.options) &&
  v.options.length >= 4 &&
  v.options.length <= 5 &&
  v.options.every(nonEmptyStr) &&
  typeof v.correctIndex === 'number' &&
  Number.isInteger(v.correctIndex) &&
  v.correctIndex >= 0 &&
  v.correctIndex < v.options.length;

const isValidContentReport = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isStr(v.targetType) &&
  REPORT_TARGET_TYPES.has(v.targetType) &&
  nonEmptyStr(v.targetId) &&
  isStr(v.reason) &&
  REPORT_REASONS.has(v.reason) &&
  nonEmptyStr(v.details) &&
  optional(v.suggestion, isStr) &&
  isParseableDate(v.createdAt);

const isValidAttempt = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.questionId) &&
  isNum(v.selectedIndex) &&
  Number.isInteger(v.selectedIndex) &&
  v.selectedIndex >= 0 &&
  v.selectedIndex <= 4 &&
  typeof v.isCorrect === 'boolean' &&
  isParseableDate(v.timestamp) &&
  optional(v.timeSpentMs, (value) => isNum(value) && value >= 0);

const isValidMockExamItem = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.questionId) &&
  (v.selectedIndex === null ||
    (isNum(v.selectedIndex) &&
      Number.isInteger(v.selectedIndex) &&
      v.selectedIndex >= 0 &&
      v.selectedIndex <= 4)) &&
  typeof v.isCorrect === 'boolean' &&
  isNum(v.timeSpentMs) &&
  v.timeSpentMs >= 0 &&
  nonEmptyStr(v.subject) &&
  optional(v.topic, nonEmptyStr) &&
  isStr(v.difficulty) &&
  QUESTION_DIFFICULTIES.has(v.difficulty) &&
  isStr(v.origin) &&
  QUESTION_ORIGINS.has(v.origin);

const isValidMockExam = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isParseableDate(v.createdAt) &&
  isParseableDate(v.finishedAt) &&
  isNum(v.elapsedMs) &&
  v.elapsedMs >= 0 &&
  (v.durationMinutes === null ||
    (isNum(v.durationMinutes) &&
      Number.isInteger(v.durationMinutes) &&
      v.durationMinutes >= 1 &&
      v.durationMinutes <= 600)) &&
  typeof v.autoSubmitted === 'boolean' &&
  (v.subjectId === null || nonEmptyStr(v.subjectId)) &&
  isStr(v.origin) &&
  MOCK_EXAM_ORIGINS.has(v.origin) &&
  Array.isArray(v.items) &&
  v.items.length > 0 &&
  v.items.every(isValidMockExamItem);

const isValidNote = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isSubjectId(v.subject) &&
  optional(v.folderId, nonEmptyStr) &&
  isStr(v.title) &&
  isStr(v.cues) &&
  isStr(v.content) &&
  isStr(v.summary) &&
  isParseableDate(v.updatedAt) &&
  optional(v.tags, isStrArray);

const isValidNoteFolder = (v: unknown): boolean =>
  isRecord(v) && nonEmptyStr(v.id) && nonEmptyStr(v.name) && isSubjectId(v.subject);

const isValidExam = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isSubjectId(v.subject) &&
  nonEmptyStr(v.title) &&
  isISODate(v.examDate) &&
  Array.isArray(v.topics) &&
  v.topics.every(
    (t) =>
      isRecord(t) &&
      nonEmptyStr(t.id) &&
      nonEmptyStr(t.name) &&
      isStr(t.confidence) &&
      CONFIDENCE_LEVELS.has(t.confidence) &&
      typeof t.done === 'boolean'
  );

const isValidPomodoroLog = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  isSubjectId(v.subject) &&
  isNum(v.minutes) &&
  v.minutes > 0 &&
  v.minutes <= 600 &&
  isParseableDate(v.completedAt);

const isValidAgendaItem = (v: unknown): boolean =>
  isRecord(v) &&
  nonEmptyStr(v.id) &&
  nonEmptyStr(v.title) &&
  isStr(v.category) &&
  AGENDA_CATEGORIES.has(v.category) &&
  isLocalDateTime(v.startsAt) &&
  isStr(v.details) &&
  Array.isArray(v.remindersSent) &&
  v.remindersSent.every((reminder) => isStr(reminder) && AGENDA_REMINDERS.has(reminder));

const ITEM_VALIDATORS: Record<string, (item: unknown) => boolean> = {
  flashcards: isValidFlashcard,
  questions: isValidQuestion,
  attempts: isValidAttempt,
  notes: isValidNote,
  note_folders: isValidNoteFolder,
  exams: isValidExam,
  pomodoro_logs: isValidPomodoroLog,
  agenda_items: isValidAgendaItem,
  mock_exams: isValidMockExam,
  reports: isValidContentReport,
  subjects: isValidSubject,
};

/** Deep runtime validation for every persisted key (top level + every item). */
export function isValidPersisted(key: string, value: unknown): boolean {
  if (key === 'theme') return value === 'dark' || value === 'light';
  if (key === 'subjects') {
    if (!Array.isArray(value)) return false;
    const validSubjects = value.filter(isValidSubject);
    if (validSubjects.length !== value.length) return false;
    const ids = new Set(validSubjects.map((subject) => subject.id));
    const names = validSubjects.map((subject) => subject.name.trim().toLocaleLowerCase('pt-BR'));
    return (
      ids.size === validSubjects.length &&
      new Set(names).size === names.length
      // Missing built-in subjects are not an error: mergeDefaultSubjects adds them after loading.
    );
  }
  const itemValidator = ITEM_VALIDATORS[key];
  if (!itemValidator) return false;
  return Array.isArray(value) && value.every(itemValidator);
}

export function loadStorage<T>(key: string, fallback: T, userId?: string): T {
  try {
    const raw = localStorage.getItem(storageKey(key, userId));
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValidPersisted(key, parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStorage<T>(key: string, value: T, userId?: string): boolean {
  try {
    localStorage.setItem(storageKey(key, userId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function readStoredValue(key: string, userId?: string): unknown | undefined {
  const raw = localStorage.getItem(storageKey(key, userId));
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Os dados locais de "${key}" contêm JSON inválido.`);
  }
}

export function clearLegacyData(): void {
  DATA_KEYS.forEach((key) => localStorage.removeItem(storageKey(key)));
}

export function useLocalStorageState<T>(key: string, fallback: T, userId?: string) {
  const scopedKey = storageKey(key, userId);
  const [state, setState] = useState<T>(() => loadStorage(key, fallback, userId));
  const skipInitialWrite = useRef(true);
  const suppressWrite = useRef(false);
  const fallbackRef = useRef(fallback);

  useEffect(() => {
    fallbackRef.current = fallback;
  }, [fallback]);

  useEffect(() => {
    if (skipInitialWrite.current) {
      skipInitialWrite.current = false;
      return;
    }
    if (suppressWrite.current) {
      suppressWrite.current = false;
      return;
    }
    saveStorage(key, state, userId);
  }, [key, state, userId]);

  // Cross-tab sync; never echo back a value or recreate a key removed by another tab.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== scopedKey) return;
      if (event.newValue === null) {
        if (JSON.stringify(state) === JSON.stringify(fallbackRef.current)) return;
        suppressWrite.current = true;
        setState(fallbackRef.current);
        return;
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (!isValidPersisted(key, parsed)) return;
        if (JSON.stringify(parsed) === JSON.stringify(state)) return;
        suppressWrite.current = true;
        setState(parsed as T);
      } catch {
        // ignore malformed external values
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [scopedKey, key, state]);

  return [state, setState] as const;
}

export function exportAllData(userId?: string): string {
  const dump: Record<string, unknown> = {};
  const userPrefix = `${STORAGE_PREFIX}user_${userId}_`;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const isTheme = k === storageKey('theme');
    if (k === LEGACY_MIGRATION_OWNER_KEY) continue;
    const inScope = userId
      ? k?.startsWith(userPrefix)
      : k?.startsWith(STORAGE_PREFIX) && !k.startsWith(`${STORAGE_PREFIX}user_`);
    if (k && (isTheme || inScope)) {
      try {
        const key = isTheme
          ? 'theme'
          : k.slice(userId ? userPrefix.length : STORAGE_PREFIX.length);
        dump[key] = JSON.parse(localStorage.getItem(k) || 'null');
      } catch {
        const key = isTheme
          ? 'theme'
          : k.slice(userId ? userPrefix.length : STORAGE_PREFIX.length);
        dump[key] = localStorage.getItem(k);
      }
    }
  }
  return JSON.stringify(dump, null, 2);
}

/**
 * Restore a backup atomically from the app's point of view:
 * 1. validate every entry and item before touching localStorage;
 * 2. snapshot existing known keys;
 * 3. write new entries, then remove obsolete known keys;
 * 4. on any write failure, roll back to the snapshot and return false.
 * A backup without `theme` keeps the current theme.
 */
export function importAllData(jsonStr: string, userId?: string): boolean {
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    if (!isRecord(parsed)) return false;
    const entries = Object.entries(parsed).filter(([k]) => KNOWN_KEYS.has(k));
    if (!entries.some(([k]) => DATA_KEYS.includes(k))) return false;
    for (const [k, v] of entries) {
      if (!isValidPersisted(k, v)) return false;
    }

    const importedSubjects = entries.find(([key]) => key === 'subjects')?.[1];
    const subjectIds = new Set(DEFAULT_SUBJECTS.map((subject) => subject.id));
    if (Array.isArray(importedSubjects)) {
      importedSubjects.forEach((subject) => {
        if (isValidSubject(subject)) subjectIds.add(subject.id);
      });
    }
    for (const [key, value] of entries) {
      if (
        ['flashcards', 'questions', 'notes', 'note_folders', 'exams', 'pomodoro_logs'].includes(key) &&
        Array.isArray(value) &&
        value.some((item) => isRecord(item) && !subjectIds.has(String(item.subject)))
      ) {
        return false;
      }
    }

    const importedMockExams = entries.find(([key]) => key === 'mock_exams')?.[1];
    if (
      Array.isArray(importedMockExams) &&
      importedMockExams.some(
        (exam) =>
          isRecord(exam) &&
          ((exam.subjectId !== null && !subjectIds.has(String(exam.subjectId))) ||
            (Array.isArray(exam.items) &&
              exam.items.some((item) => isRecord(item) && !subjectIds.has(String(item.subject)))))
      )
    ) {
      return false;
    }

    const importedNotes = entries.find(([key]) => key === 'notes')?.[1];
    if (Array.isArray(importedNotes)) {
      const importedFolders = entries.find(([key]) => key === 'note_folders')?.[1];
      const folderSubjects = new Map<string, unknown>();
      if (Array.isArray(importedFolders)) {
        importedFolders.forEach((folder) => {
          if (isRecord(folder) && isStr(folder.id)) folderSubjects.set(folder.id, folder.subject);
        });
      }
      if (
        importedNotes.some(
          (note) =>
            !isRecord(note) ||
            (note.folderId !== undefined &&
              (!isStr(note.folderId) || folderSubjects.get(note.folderId) !== note.subject))
        )
      ) {
        return false;
      }
    }

    const snapshot = new Map<string, string>();
    for (const key of KNOWN_KEYS) {
      const previous = localStorage.getItem(storageKey(key, userId));
      if (previous !== null) snapshot.set(key, previous);
    }

    const presentKeys = new Set(entries.map(([k]) => k));
    const writtenKeys: string[] = [];
    try {
      for (const [k, v] of entries) {
        localStorage.setItem(storageKey(k, userId), JSON.stringify(v));
        writtenKeys.push(k);
      }
      for (const key of KNOWN_KEYS) {
        if (presentKeys.has(key)) continue;
        if (key === 'theme') continue; // keep current theme when backup omits it
        localStorage.removeItem(storageKey(key, userId));
      }
      return true;
    } catch {
      // Roll back to the pre-import snapshot (best effort, never leave a half-restored state).
      for (const key of KNOWN_KEYS) {
        try {
          const full = storageKey(key, userId);
          const previous = snapshot.get(key);
          if (previous === undefined) {
            if (writtenKeys.includes(key)) localStorage.removeItem(full);
          } else if (localStorage.getItem(full) !== previous) {
            localStorage.setItem(full, previous);
          }
        } catch {
          // ignore rollback errors on individual keys
        }
      }
      return false;
    }
  } catch {
    return false;
  }
}

export function clearAllData(userId?: string): void {
  const keys: string[] = [];
  const scopePrefix = userId ? `${STORAGE_PREFIX}user_${userId}_` : STORAGE_PREFIX;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(scopePrefix)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}
