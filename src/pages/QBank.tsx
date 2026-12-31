import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  MockExam,
  Question,
  QuestionAttempt,
  Subject,
  SubjectId,
} from '../types';
import { QuestionMedia } from '../components/QuestionMedia';
import { buildErrorNotebookHtml, printHtmlDocument } from '../lib/errorNotebook';
import { ModuleHeader } from '../components/ModuleHeader';
import { SubjectBadge } from '../components/SubjectBadge';
import { SubjectManager, type SubjectManagementProps } from '../components/SubjectManager';
import { MockExam as MockExamView } from '../components/MockExam';
import {
  computeQBankStats,
  DAY_MS,
  getErrorReviewQueue,
  getPendingWrongQuestions,
  getQuestionHistory,
  getRecentlyAnsweredQuestionIds,
  getLatestValidAttempts,
  getWrongQuestionIds,
  MAX_QUESTION_TIME_MS,
  type ErrorReviewItem,
} from '../lib/qbankStats';
import { formatDuration } from '../lib/mockExam';
import { hasRunningMockExam } from '../lib/mockExamSession';
import { resolveQBankShortcut } from '../lib/qbankKeyboard';

interface QBankProps extends SubjectManagementProps {
  userId?: string | null;
  questions: Question[];
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  attempts: QuestionAttempt[];
  setAttempts: React.Dispatch<React.SetStateAction<QuestionAttempt[]>>;
  mockExams: MockExam[];
  setMockExams: React.Dispatch<React.SetStateAction<MockExam[]>>;
  subjects: Subject[];
  initialSubject?: SubjectId | null;
  /** Incrementa a cada pedido externo para abrir o modo Erros (ex.: atalho da Visão Geral). */
  errorReviewRequest?: number;
  /** Avisa o pai quando um simulado entra/sai do modo prova em andamento. */
  onExamRunningChange?: (running: boolean) => void;
}

const INPUT_CLS = 'field';
const TOPIC_PREVIEW_COUNT = 10;

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-subtle px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink">
      {children}
    </kbd>
  );
}

type OriginFilter = 'all' | 'enamed' | 'aulas' | 'geral' | 'minhas';
type ViewMode = 'tutor' | 'erros' | 'simulado' | 'metricas' | 'historico';
type HistoryResult = 'correct' | 'wrong';

function formatRate(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function originOf(q: Question): Exclude<OriginFilter, 'all'> {
  if (q.id.startsWith('q-user-')) return 'minhas';
  if (q.id.startsWith('q-aufrb-')) return 'aulas';
  if (q.id.startsWith('q-enamed-')) return 'enamed';
  return 'geral';
}

const ORIGIN_LABELS: Record<OriginFilter, string> = {
  all: 'Todas',
  enamed: 'Enamed',
  aulas: 'Aulas da UFRB',
  geral: 'Banco geral',
  minhas: 'Adicionadas por mim',
};

function describeReviewTiming(item: ErrorReviewItem, now: number): string {
  if (item.isDue) return 'para revisar hoje';
  const days = Math.max(1, Math.ceil((item.dueAt - now) / DAY_MS));
  return days === 1 ? 'volta em 1 dia' : `volta em ${days} dias`;
}

function formatReviewDate(ms: number): string {
  return new Date(ms).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function QBank({
  userId,
  questions,
  setQuestions,
  attempts,
  setAttempts,
  mockExams,
  setMockExams,
  subjects,
  initialSubject,
  errorReviewRequest,
  onExamRunningChange,
  ...subjectManagementProps
}: QBankProps) {
  const [filterSubject, setFilterSubject] = useState<'all' | SubjectId>(
    initialSubject ?? 'all'
  );
  const [filterOrigin, setFilterOrigin] = useState<OriginFilter>('all');
  // Um simulado salvo localmente (recarregou a página no meio da prova) reabre direto em Simulado.
  const [hasSavedExam] = useState(() => hasRunningMockExam(userId));
  const [viewMode, setViewMode] = useState<ViewMode>(hasSavedExam ? 'simulado' : 'tutor');
  const [simuladoVisited, setSimuladoVisited] = useState(hasSavedExam);
  const [examRunning, setExamRunning] = useState(false);
  const handleExamRunningChange = useCallback(
    (running: boolean) => {
      setExamRunning(running);
      onExamRunningChange?.(running);
    },
    [onExamRunningChange]
  );
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [cooldownNow, setCooldownNow] = useState(() => Date.now());
  const [historyResult, setHistoryResult] = useState<HistoryResult>('correct');
  const [selected, setSelected] = useState<{ questionId: string; selectedIndex: number } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const answerLockRef = useRef(false);
  const focusQuestionRef = useRef(false);
  const focusMetricsRef = useRef(false);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const metricsHeadingRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const keyboardHandlerRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  // Tempo de leitura da questão atual, contando só enquanto a aba está visível.
  const questionClockRef = useRef<{ accumulatedMs: number; visibleSince: number | null }>({
    accumulatedMs: 0,
    visibleSince: null,
  });
  const [handledErrorRequest, setHandledErrorRequest] = useState(0);

  // "Nova questão" form
  const [newSubject, setNewSubject] = useState<SubjectId>(subjects[0]?.id ?? 'fisiologia');
  const [newTopic, setNewTopic] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<Question['difficulty']>('Média');
  const [newStem, setNewStem] = useState('');
  const [newOptions, setNewOptions] = useState(['', '', '', '', '']);
  const [newCorrectIndex, setNewCorrectIndex] = useState(0);
  const [newExplanation, setNewExplanation] = useState('');
  const [newSource, setNewSource] = useState('');

  const activeFilterSubject =
    filterSubject === 'all' || subjects.some((item) => item.id === filterSubject)
      ? filterSubject
      : 'all';
  const activeCreateSubject = subjects.some((item) => item.id === newSubject)
    ? newSubject
    : subjects[0]?.id ?? '';

  // Pedido externo (Visão Geral) para abrir a revisão de erros sem remontar o QBank.
  // Com um simulado em andamento o pedido é ignorado para não esconder a prova.
  if (errorReviewRequest && errorReviewRequest !== handledErrorRequest) {
    setHandledErrorRequest(errorReviewRequest);
    if (!examRunning) {
      setShowCreate(false);
      setFilterOrigin('all');
      setFilterSubject('all');
      setCurrentIdx(0);
      setSelected(null);
      setViewMode('erros');
    }
  }

  const wrongIds = useMemo(() => getWrongQuestionIds(questions, attempts), [questions, attempts]);
  const recentlyAnsweredIds = useMemo(
    () => getRecentlyAnsweredQuestionIds(questions, attempts, cooldownNow),
    [questions, attempts, cooldownNow]
  );
  const pendingWrongQuestions = useMemo(
    () => getPendingWrongQuestions(questions, attempts),
    [questions, attempts]
  );
  const correctQuestions = useMemo(
    () => getQuestionHistory(questions, attempts, true),
    [questions, attempts]
  );
  const latestAttempts = useMemo(
    () => getLatestValidAttempts(questions, attempts),
    [questions, attempts]
  );
  const stats = useMemo(
    () => computeQBankStats(questions, attempts, subjects, cooldownNow),
    [questions, attempts, subjects, cooldownNow]
  );
  const errorQueue = useMemo(
    () => getErrorReviewQueue(questions, attempts, cooldownNow),
    [questions, attempts, cooldownNow]
  );
  const errorQueueById = useMemo(
    () => new Map(errorQueue.map((item) => [item.question.id, item])),
    [errorQueue]
  );
  const errorQueueOrder = useMemo(
    () => new Map(errorQueue.map((item, index) => [item.question.id, index])),
    [errorQueue]
  );
  // Erros acionáveis: revisões vencidas + questões cuja última tentativa foi incorreta.
  const errorActionableIds = useMemo(
    () =>
      new Set(
        errorQueue
          .filter((item) => item.isDue || wrongIds.has(item.question.id))
          .map((item) => item.question.id)
      ),
    [errorQueue, wrongIds]
  );
  const nextScheduledReview = useMemo(
    () => errorQueue.find((item) => !item.isDue) ?? null,
    [errorQueue]
  );

  useEffect(() => {
    if (attempts.length === 0) return;
    const timerId = window.setInterval(() => setCooldownNow(Date.now()), 60_000);
    return () => window.clearInterval(timerId);
  }, [attempts.length]);

  const pool = useMemo(() => {
    let list = questions;
    if (filterOrigin !== 'all') list = list.filter((q) => originOf(q) === filterOrigin);
    if (activeFilterSubject !== 'all') {
      list = list.filter((q) => q.subject === activeFilterSubject);
    }
    if (viewMode === 'erros') {
      list = list
        .filter((q) => errorActionableIds.has(q.id))
        .sort((a, b) => (errorQueueOrder.get(a.id) ?? 0) - (errorQueueOrder.get(b.id) ?? 0));
    }
    if (viewMode === 'tutor') list = list.filter((q) => !recentlyAnsweredIds.has(q.id));
    if (viewMode === 'historico') {
      const history = historyResult === 'correct' ? correctQuestions : pendingWrongQuestions;
      const historyPosition = new Map(
        history.map(({ question }, index) => [question.id, index])
      );
      list = list
        .filter((question) => historyPosition.has(question.id))
        .sort(
          (a, b) =>
            (historyPosition.get(a.id) ?? 0) - (historyPosition.get(b.id) ?? 0)
        );
    }
    return list;
  }, [
    questions,
    filterOrigin,
    activeFilterSubject,
    viewMode,
    errorActionableIds,
    errorQueueOrder,
    recentlyAnsweredIds,
    historyResult,
    correctQuestions,
    pendingWrongQuestions,
  ]);

  const poolQuestion = pool[currentIdx % Math.max(1, pool.length)] ?? null;
  // Pin the answered question until "Próxima questão", even if it leaves the
  // "Erros" pool after being answered correctly.
  const q = selected
    ? questions.find((item) => item.id === selected.questionId) ?? poolQuestion
    : poolQuestion;
  const answeredIndex =
    viewMode === 'historico' && q
      ? latestAttempts.get(q.id)?.selectedIndex ?? null
      : selected && q && selected.questionId === q.id
        ? selected.selectedIndex
        : null;
  const reviewInfo = q && viewMode === 'erros' ? errorQueueById.get(q.id) : undefined;

  // In "Erros" mode, answering correctly removes the question from `pool` right away.
  // Resolve the next item from the current queue so advancing skips nothing, and
  // hide the next button when the queue is exhausted.
  const selectedPoolIndex = selected
    ? pool.findIndex((item) => item.id === selected.questionId)
    : -1;
  const nextQuestionIndex =
    selected && pool.length > 0
      ? selectedPoolIndex >= 0
        ? (selectedPoolIndex + 1) % pool.length
        : currentIdx % pool.length
      : null;
  const hasNextQuestion =
    viewMode === 'historico' ? currentIdx < pool.length - 1 : nextQuestionIndex !== null;

  // Move focus to the feedback action after answering, and back to the question
  // after advancing, so keyboard users never lose their place.
  useEffect(() => {
    if (answeredIndex !== null) {
      (nextButtonRef.current ?? feedbackRef.current)?.focus();
    }
  }, [answeredIndex, q?.id, hasNextQuestion]);

  useEffect(() => {
    if (!selected && focusQuestionRef.current) {
      focusQuestionRef.current = false;
      questionRef.current?.focus();
    }
  }, [selected, currentIdx, viewMode]);

  useEffect(() => {
    if (viewMode === 'metricas' && focusMetricsRef.current) {
      focusMetricsRef.current = false;
      metricsHeadingRef.current?.focus();
    }
  }, [viewMode]);

  const resetPosition = () => {
    answerLockRef.current = false;
    setCurrentIdx(0);
    setSelected(null);
  };

  // Pausa o relógio da questão quando a aba fica em segundo plano.
  useEffect(() => {
    const onVisibilityChange = () => {
      const clock = questionClockRef.current;
      if (document.visibilityState === 'hidden') {
        if (clock.visibleSince !== null) {
          clock.accumulatedMs += performance.now() - clock.visibleSince;
          clock.visibleSince = null;
        }
      } else if (clock.visibleSince === null) {
        clock.visibleSince = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Cada questão (ou tentativa) começa com o relógio zerado.
  useEffect(() => {
    questionClockRef.current = {
      accumulatedMs: 0,
      visibleSince:
        typeof document !== 'undefined' && document.visibilityState !== 'hidden'
          ? performance.now()
          : null,
    };
  }, [q?.id, currentIdx, viewMode, selected?.questionId]);

  const handleAnswer = (idx: number) => {
    if (viewMode === 'historico' || !q || answeredIndex !== null || answerLockRef.current) return;
    answerLockRef.current = true;
    setSelected({ questionId: q.id, selectedIndex: idx });
    const answeredAt = Date.now();
    setCooldownNow(answeredAt);
    const clock = questionClockRef.current;
    const elapsedMs =
      clock.accumulatedMs +
      (clock.visibleSince !== null ? performance.now() - clock.visibleSince : 0);
    const timeSpentMs = Math.min(
      MAX_QUESTION_TIME_MS,
      Math.max(0, Math.round(Number.isFinite(elapsedMs) ? elapsedMs : 0))
    );
    const attempt: QuestionAttempt = {
      questionId: q.id,
      selectedIndex: idx,
      isCorrect: idx === q.correctIndex,
      timestamp: new Date(answeredAt).toISOString(),
      timeSpentMs,
    };
    setAttempts((prev) => [...prev, attempt]);
  };

  const handleNext = () => {
    if (viewMode === 'historico') {
      if (!hasNextQuestion) return;
      focusQuestionRef.current = true;
      setCurrentIdx((index) => Math.min(index + 1, pool.length - 1));
      return;
    }
    if (nextQuestionIndex === null) return;
    answerLockRef.current = false;
    focusQuestionRef.current = true;
    setSelected(null);
    setCurrentIdx(nextQuestionIndex);
  };

  const handlePrevious = () => {
    if (viewMode !== 'historico' || currentIdx === 0) return;
    focusQuestionRef.current = true;
    setCurrentIdx((index) => Math.max(index - 1, 0));
  };

  // Atalhos de teclado do modo de prática: A–E/1–5 respondem, Enter/→ avança, ← volta no histórico.
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyboardHandlerRef.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  useEffect(() => {
    keyboardHandlerRef.current = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      ) {
        return;
      }
      if (event.shiftKey && (event.key === 'Enter' || event.key.startsWith('Arrow'))) return;
      if (viewMode !== 'tutor' && viewMode !== 'erros' && viewMode !== 'historico') return;
      if (examRunning || showCreate || !q) return;
      // O módulo continua montado (oculto) quando outra aba está ativa: atalhos só valem visíveis.
      if (rootRef.current?.closest('[hidden]')) return;

      const target = event.target;
      if (target instanceof HTMLElement) {
        if (target.isContentEditable) return;
        const tagName = target.tagName;
        if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return;
        if (target.closest('form, dialog, [role="dialog"], [aria-modal="true"]')) return;
        // Enter/Espaço em botões, links e resumos focados pertencem ao próprio controle.
        if (
          (event.key === 'Enter' || event.key === ' ') &&
          target.closest('button, a[href], summary, [role="button"], [role="link"]')
        ) {
          return;
        }
      }
      // Não age com diálogos modais abertos (ex.: menu mobile ou importação do Anki).
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;

      const action = resolveQBankShortcut(event.key, {
        optionCount: q.options.length,
        canAnswer: viewMode !== 'historico' && answeredIndex === null && !answerLockRef.current,
        canGoNext: hasNextQuestion,
        canGoPrevious: viewMode === 'historico' && currentIdx > 0,
      });
      if (!action) return;

      if (action.type === 'answer') {
        event.preventDefault();
        handleAnswer(action.index);
      } else if (action.type === 'next') {
        event.preventDefault();
        handleNext();
      } else {
        event.preventDefault();
        handlePrevious();
      }
    };
  });

  const handleClearHistory = () => {
    if (
      confirm(
        'Limpar histórico de respostas? Os flashcards, notas e questões adicionadas não serão afetados.'
      )
    ) {
      setAttempts([]);
      resetPosition();
    }
  };

  const filledOptionIndices = newOptions
    .map((text, index) => (text.trim() ? index : -1))
    .filter((index) => index >= 0);
  const optionChoices = filledOptionIndices.length ? filledOptionIndices : [0, 1, 2, 3, 4];
  const safeCorrectIndex = filledOptionIndices.includes(newCorrectIndex)
    ? newCorrectIndex
    : (filledOptionIndices[0] ?? 0);

  const makeQuestionId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `q-user-${crypto.randomUUID()}`;
    }
    return `q-user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      filledOptionIndices.length < 4 ||
      !newStem.trim() ||
      !newExplanation.trim() ||
      !newSource.trim() ||
      !activeCreateSubject
    ) {
      return;
    }

    const created: Question = {
      id: makeQuestionId(),
      subject: activeCreateSubject,
      ...(newTopic.trim() ? { topic: newTopic.trim() } : {}),
      difficulty: newDifficulty,
      stem: newStem.trim(),
      options: filledOptionIndices.map((i) => newOptions[i].trim()),
      correctIndex: filledOptionIndices.indexOf(safeCorrectIndex),
      explanation: newExplanation.trim(),
      source: newSource.trim(),
    };
    setQuestions((prev) => [created, ...prev]);
    setNewStem('');
    setNewTopic('');
    setNewOptions(['', '', '', '', '']);
    setNewCorrectIndex(0);
    setNewExplanation('');
    setNewSource('');
    setShowCreate(false);
    setFilterSubject('all');
    setFilterOrigin('minhas');
    setViewMode('tutor');
    resetPosition();
  };

  const handleDeleteUserQuestion = (id: string) => {
    if (
      !confirm(
        'Excluir esta questão adicionada por você? O histórico de tentativas ligado a ela também será removido.'
      )
    ) {
      return;
    }
    setQuestions((prev) => prev.filter((item) => item.id !== id));
    setAttempts((prev) => prev.filter((a) => a.questionId !== id));
    resetPosition();
  };

  const handleSelectSubject = (value: 'all' | SubjectId) => {
    setFilterSubject(value);
    resetPosition();
  };

  const handleSelectOrigin = (value: OriginFilter) => {
    setFilterOrigin(value);
    resetPosition();
  };

  const handleSelectMode = (mode: ViewMode) => {
    if (mode === 'simulado') setSimuladoVisited(true);
    setShowCreate(false);
    setViewMode(mode);
    resetPosition();
  };

  const handleGoToTutor = () => {
    focusQuestionRef.current = true;
    handleSelectMode('tutor');
  };

  const actionableErrorCount = errorActionableIds.size;

  const handleReviewWrongQuestions = () => {
    if (actionableErrorCount === 0) return;
    setShowCreate(false);
    setFilterOrigin('all');
    setFilterSubject('all');
    setViewMode('erros');
    resetPosition();
    focusQuestionRef.current = true;
  };

  const handleBrowseHistory = (result: HistoryResult) => {
    const history = result === 'correct' ? correctQuestions : pendingWrongQuestions;
    if (history.length === 0) return;
    setHistoryResult(result);
    setShowCreate(false);
    setFilterOrigin('all');
    setFilterSubject('all');
    setViewMode('historico');
    resetPosition();
    focusQuestionRef.current = true;
  };

  const handleBackToMetrics = () => {
    focusMetricsRef.current = true;
    handleSelectMode('metricas');
  };

  const handlePrintErrorNotebook = () => {
    if (pendingWrongQuestions.length === 0) return;
    const entries = pendingWrongQuestions.map((entry) => {
      const review = errorQueueById.get(entry.question.id);
      return review
        ? {
            ...entry,
            review: {
              dueAt: review.dueAt,
              intervalDays: review.intervalDays,
              isDue: review.isDue,
            },
          }
        : entry;
    });
    const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    const html = buildErrorNotebookHtml(entries, {
      subjects: subjects.map(({ id, name }) => ({ id, name })),
      generatedAt: new Date(),
      baseUrl,
    });
    printHtmlDocument(html);
  };

  const clearFilters = () => {
    setFilterSubject('all');
    setFilterOrigin('all');
    setViewMode('tutor');
    resetPosition();
  };

  const filterSummary =
    [
      filterOrigin !== 'all' && ORIGIN_LABELS[filterOrigin],
      activeFilterSubject !== 'all' && subjects.find((s) => s.id === activeFilterSubject)?.name,
    ]
      .filter(Boolean)
      .join(', ') || 'Filtrar';

  const hasActiveFilters =
    activeFilterSubject !== 'all' || filterOrigin !== 'all' || viewMode !== 'tutor';

  const visibleTopics = showAllTopics
    ? stats.byTopic
    : stats.byTopic.slice(0, TOPIC_PREVIEW_COUNT);

  const summaryCards: { label: string; value: string; hint: string; valueClass: string }[] = [
    {
      label: 'Taxa de acerto',
      value: formatRate(stats.accuracyRate),
      hint: `${stats.correctAttempts} ${stats.correctAttempts === 1 ? 'acerto' : 'acertos'}`,
      valueClass: stats.accuracyRate === null ? 'text-muted' : 'text-ok',
    },
    {
      label: 'Total de respostas',
      value: String(stats.totalAttempts),
      hint: `${stats.correctAttempts} ${stats.correctAttempts === 1 ? 'acerto' : 'acertos'} · ${
        stats.wrongAttempts
      } ${stats.wrongAttempts === 1 ? 'erro' : 'erros'}`,
      valueClass: 'text-ink',
    },
    {
      label: 'Questões respondidas',
      value: String(stats.answeredQuestions),
      hint: `de ${questions.length} no banco`,
      valueClass: 'text-ink',
    },
    {
      label: 'Erros pendentes',
      value: String(stats.pendingWrongCount),
      hint:
        stats.dueErrorReviewCount > 0
          ? `${stats.dueErrorReviewCount} ${stats.dueErrorReviewCount === 1 ? 'vencido' : 'vencidos'} hoje`
          : stats.pendingWrongCount === 0
            ? 'nenhum para revisar'
            : 'para revisar e refazer',
      valueClass: stats.pendingWrongCount > 0 ? 'text-danger' : 'text-ink',
    },
    {
      label: 'Tempo por questão',
      value: stats.averageTimeMs === null ? '—' : formatDuration(stats.averageTimeMs),
      hint:
        stats.timedAttempts > 0
          ? `${stats.timedAttempts} ${stats.timedAttempts === 1 ? 'tentativa cronometrada' : 'tentativas cronometradas'}`
          : 'sem tempo registrado',
      valueClass: stats.averageTimeMs === null ? 'text-muted' : 'text-ink',
    },
    {
      label: 'Tempo total em questões',
      value: stats.timedAttempts > 0 ? formatDuration(stats.totalTimeMs) : '—',
      hint: 'somando as tentativas com tempo',
      valueClass: stats.timedAttempts > 0 ? 'text-ink' : 'text-muted',
    },
  ];

  return (
    <div ref={rootRef}>
      <ModuleHeader
        title="Banco de Questões"
        actions={
          <>
            <div
              className="segmented max-sm:flex max-sm:w-full max-sm:flex-nowrap"
              role="group"
              aria-label="Modos do Banco de Questões"
            >
              <button
                type="button"
                onClick={() => handleSelectMode('tutor')}
                aria-pressed={viewMode === 'tutor'}
                disabled={examRunning}
                className={`segment max-sm:min-h-10 max-sm:flex-auto max-sm:justify-center max-sm:px-1.5 max-sm:text-xs ${viewMode === 'tutor' ? 'segment-active' : ''}`}
              >
                Responder
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('erros')}
                aria-pressed={viewMode === 'erros'}
                disabled={examRunning}
                className={`segment max-sm:min-h-10 max-sm:flex-auto max-sm:justify-center max-sm:px-1.5 max-sm:text-xs ${viewMode === 'erros' ? 'segment-active' : ''}`}
              >
                <BookMarked className="h-3.5 w-3.5 max-sm:hidden" aria-hidden="true" />
                Erros ({actionableErrorCount})
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('metricas')}
                aria-pressed={viewMode === 'metricas' || viewMode === 'historico'}
                disabled={examRunning}
                className={`segment max-sm:min-h-10 max-sm:flex-auto max-sm:justify-center max-sm:px-1.5 max-sm:text-xs ${
                  viewMode === 'metricas' || viewMode === 'historico' ? 'segment-active' : ''
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 max-sm:hidden" aria-hidden="true" />
                Desempenho
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('simulado')}
                aria-pressed={viewMode === 'simulado'}
                className={`segment max-sm:min-h-10 max-sm:flex-auto max-sm:justify-center max-sm:px-1.5 max-sm:text-xs ${viewMode === 'simulado' ? 'segment-active' : ''}`}
              >
                <Timer className="h-3.5 w-3.5 max-sm:hidden" aria-hidden="true" />
                Simulado
              </button>
            </div>
            {viewMode !== 'metricas' && viewMode !== 'simulado' && (
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="qbank-filters"
                className="btn-secondary"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {filterSummary}
              </button>
            )}
            {viewMode !== 'simulado' && (
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                aria-expanded={showCreate}
                className="btn-ghost"
              >
                <Plus className="h-4 w-4" />
                Nova questão
              </button>
            )}
          </>
        }
      />

      {viewMode !== 'simulado' && showCreate && (
        <form onSubmit={handleCreate} className="card mb-6 space-y-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="subsection-title">Nova questão</h2>
              <p className="mt-0.5 text-sm text-muted">
                Adicione ao seu banco uma questão das suas listas, resumos ou grupos de estudo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-ghost min-h-8 shrink-0 px-2.5 py-1 text-xs"
            >
              Fechar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="label">Disciplina</span>
              <select
                value={activeCreateSubject}
                onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                className={INPUT_CLS}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Tópico (opcional)</span>
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Ex.: Farmacocinética"
                className={INPUT_CLS}
              />
            </label>
            <label className="block">
              <span className="label">Dificuldade</span>
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value as Question['difficulty'])}
                className={INPUT_CLS}
              >
                <option value="Fácil">Fácil</option>
                <option value="Média">Média</option>
                <option value="Difícil">Difícil</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label">Enunciado</span>
            <textarea
              required
              rows={3}
              value={newStem}
              onChange={(e) => setNewStem(e.target.value)}
              placeholder="Escreva o enunciado da questão..."
              className={INPUT_CLS}
            />
          </label>

          <fieldset className="min-w-0">
            <legend className="label">
              Alternativas{' '}
              <span className="font-normal text-muted">
                (preencha de 4 a 5; a 5ª é opcional)
              </span>
            </legend>
            <div className="space-y-2">
              {newOptions.map((opt, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span className="w-5 shrink-0 text-center text-xs font-semibold text-muted">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <input
                    type="text"
                    required={i < 4}
                    value={opt}
                    onChange={(e) =>
                      setNewOptions((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))
                    }
                    placeholder={`Alternativa ${String.fromCharCode(65 + i)}`}
                    aria-label={`Alternativa ${String.fromCharCode(65 + i)}`}
                    className={INPUT_CLS}
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Gabarito</span>
              <select
                value={
                  filledOptionIndices.includes(newCorrectIndex)
                    ? newCorrectIndex
                    : (filledOptionIndices[0] ?? 0)
                }
                onChange={(e) => setNewCorrectIndex(Number(e.target.value))}
                className={INPUT_CLS}
              >
                {optionChoices.map((idx) => (
                  <option key={idx} value={idx}>
                    {String.fromCharCode(65 + optionChoices.indexOf(idx))}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Fonte / referência</span>
              <input
                type="text"
                required
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                placeholder="Ex.: Lista P1 Fisio 2026 / Guyton Cap. 15"
                className={INPUT_CLS}
              />
            </label>
          </div>

          <label className="block">
            <span className="label">Comentário / gabarito comentado</span>
            <textarea
              required
              rows={3}
              value={newExplanation}
              onChange={(e) => setNewExplanation(e.target.value)}
              placeholder="Explique por que a alternativa correta é a certa e por que as demais estão incorretas..."
              className={INPUT_CLS}
            />
          </label>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={filledOptionIndices.length < 4}
              className="btn-primary"
            >
              Salvar questão
            </button>
          </div>
        </form>
      )}

      {viewMode !== 'metricas' && viewMode !== 'simulado' && filtersOpen && (
        <div id="qbank-filters" className="mb-6 space-y-4 rounded-lg bg-subtle p-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por origem">
            <span className="w-full text-xs font-medium text-muted sm:mr-1 sm:w-16">Origem</span>
            {(
              Object.entries(ORIGIN_LABELS) as [OriginFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filterOrigin === value}
                onClick={() => handleSelectOrigin(value)}
                className={`chip ${filterOrigin === value ? 'chip-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por disciplina">
            <span className="w-full text-xs font-medium text-muted sm:mr-1 sm:w-16">Disciplina</span>
            <button
              type="button"
              aria-pressed={activeFilterSubject === 'all'}
              onClick={() => handleSelectSubject('all')}
              className={`chip ${activeFilterSubject === 'all' ? 'chip-active' : ''}`}
            >
              Todas
            </button>
            {subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={activeFilterSubject === s.id}
                onClick={() => handleSelectSubject(s.id)}
                className={`chip ${activeFilterSubject === s.id ? 'chip-active' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.accentHex }}
                />
                {s.name}
              </button>
            ))}
          </div>
          {viewMode === 'tutor' && (
            <p className="text-xs text-muted">
              Questões respondidas voltam depois de 7 dias. As que você errou ficam na aba Erros.
            </p>
          )}
          <SubjectManager {...subjectManagementProps} subjects={subjects} />
        </div>
      )}

      {viewMode === 'erros' && (
        <div className="alert alert-info mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-start gap-2 text-sm">
            <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <span>
              Revisão espaçada de erros (D+1, D+7 e D+30): as questões para revisar hoje aparecem
              primeiro, seguidas das que você errou e ainda estão no prazo.
              {nextScheduledReview
                ? ` Próxima revisão agendada: ${formatReviewDate(nextScheduledReview.dueAt)}.`
                : ''}
            </span>
          </p>
          <button
            type="button"
            onClick={handleBackToMetrics}
            className="btn-secondary min-h-8 shrink-0 px-2.5 py-1 text-xs"
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Ver desempenho
          </button>
        </div>
      )}

      {(viewMode === 'simulado' || simuladoVisited) && (
        <div
          hidden={viewMode !== 'simulado'}
          className={viewMode === 'simulado' ? undefined : 'hidden'}
        >
          <MockExamView
            userId={userId}
            questions={questions}
            subjects={subjects}
            mockExams={mockExams}
            setMockExams={setMockExams}
            setAttempts={setAttempts}
            initialSubject={activeFilterSubject === 'all' ? null : activeFilterSubject}
            onRunningChange={handleExamRunningChange}
          />
        </div>
      )}

      {viewMode === 'simulado' ? null : viewMode === 'metricas' ? (
        <section aria-labelledby="qbank-metrics-heading" className="space-y-6">
          <div>
            <h2
              id="qbank-metrics-heading"
              ref={metricsHeadingRef}
              tabIndex={-1}
              className="section-title outline-none"
            >
              Seu desempenho
            </h2>
            <p className="mt-1 text-sm text-muted">
              Taxas calculadas com base em {stats.totalAttempts}{' '}
              {stats.totalAttempts === 1 ? 'tentativa válida' : 'tentativas válidas'}.
            </p>
          </div>

          {stats.totalAttempts === 0 && (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <BarChart3 className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-semibold text-ink">
                Ainda não há tentativas registradas
              </h3>
              <p className="max-w-md text-sm leading-relaxed text-muted">
                Responda algumas questões para acompanhar seu desempenho aqui.
              </p>
              <button type="button" onClick={handleGoToTutor} className="btn-primary mt-3">
                Responder questões
              </button>
            </div>
          )}

          <div className="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-3">
            {summaryCards.map((card) => (
              <div key={card.label} className="bg-surface p-4 sm:p-5">
                <div className="text-xs font-medium text-muted">{card.label}</div>
                <div className={`stat-value mt-2 ${card.valueClass}`}>{card.value}</div>
                <div className="mt-1.5 text-xs text-muted">{card.hint}</div>
              </div>
            ))}
          </div>

          {stats.totalAttempts > 0 && (
            <>
              <section aria-labelledby="qbank-balance-heading" className="card p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 id="qbank-balance-heading" className="subsection-title">
                    Acertos × erros
                  </h3>
                  <p className="text-xs text-muted">
                    {stats.correctAttempts} {stats.correctAttempts === 1 ? 'acerto' : 'acertos'} ·{' '}
                    {stats.wrongAttempts} {stats.wrongAttempts === 1 ? 'erro' : 'erros'}
                  </p>
                </div>
                <div
                  role="img"
                  aria-label={`Entre ${stats.totalAttempts} tentativas: ${stats.correctAttempts} ${
                    stats.correctAttempts === 1 ? 'acerto' : 'acertos'
                  } (${formatRate(stats.accuracyRate)}) e ${stats.wrongAttempts} ${
                    stats.wrongAttempts === 1 ? 'erro' : 'erros'
                  }.`}
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle"
                >
                  {stats.correctAttempts > 0 && (
                    <div
                      className="h-full bg-ok"
                      style={{ width: `${(stats.correctAttempts / stats.totalAttempts) * 100}%` }}
                    />
                  )}
                  {stats.wrongAttempts > 0 && (
                    <div
                      className="h-full bg-danger"
                      style={{ width: `${(stats.wrongAttempts / stats.totalAttempts) * 100}%` }}
                    />
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm">
                  <span className="inline-flex items-center gap-2 text-muted">
                    <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
                    Acertos
                    <span className="font-semibold tabular-nums text-ok">
                      {stats.correctAttempts} ({formatRate(stats.accuracyRate)})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2 text-muted">
                    <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
                    Erros
                    <span className="font-semibold tabular-nums text-danger">
                      {stats.wrongAttempts}
                    </span>
                  </span>
                </div>
              </section>

              <section aria-labelledby="qbank-subjects-heading" className="card p-5 sm:p-6">
                <h3 id="qbank-subjects-heading" className="subsection-title">
                  Desempenho por disciplina
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Somente disciplinas com tentativas registradas.
                </p>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {stats.bySubject.map((row) => (
                    <li key={row.subjectId} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <SubjectBadge subject={row.subjectId} subjects={subjects} />
                        <span className="text-xs tabular-nums text-muted">
                          {row.totalAttempts} {row.totalAttempts === 1 ? 'tentativa' : 'tentativas'}
                        </span>
                      </div>
                      <div
                        className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-subtle"
                        aria-hidden="true"
                      >
                        {row.correctAttempts > 0 && (
                          <div
                            className="h-full bg-ok"
                            style={{ width: `${(row.correctAttempts / row.totalAttempts) * 100}%` }}
                          />
                        )}
                        {row.wrongAttempts > 0 && (
                          <div
                            className="h-full bg-danger"
                            style={{ width: `${(row.wrongAttempts / row.totalAttempts) * 100}%` }}
                          />
                        )}
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
                        <div>
                          <dt className="text-muted">Acertos</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ok">
                            {row.correctAttempts}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Erros</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-danger">
                            {row.wrongAttempts}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Taxa de acerto</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                            {formatRate(row.accuracyRate)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Tempo médio</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                            {row.averageTimeMs === null ? '—' : formatDuration(row.averageTimeMs)}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="qbank-topics-heading" className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 id="qbank-topics-heading" className="subsection-title">
                    Desempenho por tópico
                  </h3>
                  <p className="text-xs text-muted">
                    Do mais fraco para o mais forte · {stats.byTopic.length}{' '}
                    {stats.byTopic.length === 1 ? 'tópico' : 'tópicos'} com tentativas
                  </p>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Tópicos com uma única tentativa variam muito: use como pista para o que revisar,
                  não como nota.
                </p>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {visibleTopics.map((row) => (
                    <li
                      key={`${row.subjectId}\u0000${row.topic}`}
                      className="py-3.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-ink">{row.topic}</span>
                          <span className="ml-2 text-xs text-muted">{row.subjectName}</span>
                        </div>
                        <span className="text-xs tabular-nums text-muted">
                          {row.correctAttempts}/{row.totalAttempts}{' '}
                          {row.totalAttempts === 1 ? 'acerto' : 'acertos'}
                          {row.averageTimeMs !== null
                            ? ` · ${formatDuration(row.averageTimeMs)} em média`
                            : ''}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div
                          className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-subtle"
                          aria-hidden="true"
                        >
                          {row.correctAttempts > 0 && (
                            <div
                              className="h-full bg-ok"
                              style={{
                                width: `${(row.correctAttempts / row.totalAttempts) * 100}%`,
                              }}
                            />
                          )}
                          {row.wrongAttempts > 0 && (
                            <div
                              className="h-full bg-danger"
                              style={{ width: `${(row.wrongAttempts / row.totalAttempts) * 100}%` }}
                            />
                          )}
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs font-semibold tabular-nums text-ink">
                          {formatRate(row.accuracyRate)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                {stats.byTopic.length > TOPIC_PREVIEW_COUNT && (
                  <button
                    type="button"
                    onClick={() => setShowAllTopics((value) => !value)}
                    className="btn-secondary mt-4 min-h-8 px-2.5 py-1 text-xs"
                  >
                    {showAllTopics
                      ? 'Mostrar menos tópicos'
                      : `Mostrar todos os ${stats.byTopic.length} tópicos`}
                  </button>
                )}
              </section>
            </>
          )}

          <section aria-labelledby="qbank-review-heading" className="card p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 id="qbank-review-heading" className="subsection-title">
                  Revisão espaçada de erros
                </h3>
                <p className="mt-1 max-w-xl text-sm text-muted">
                  Errou uma questão? Ela volta em D+1. Acertando na revisão, passa para D+7 e
                  depois D+30; se errar de novo, a contagem reinicia. Acertar antes do prazo não
                  antecipa a revisão.
                </p>
              </div>
              {stats.dueErrorReviewCount > 0 && (
                <button
                  type="button"
                  onClick={handleReviewWrongQuestions}
                  className="btn-primary w-full shrink-0 sm:w-auto"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Revisar hoje ({stats.dueErrorReviewCount})
                </button>
              )}
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted">Para revisar hoje</dt>
                <dd
                  className={`mt-0.5 font-semibold tabular-nums ${
                    stats.dueErrorReviewCount > 0 ? 'text-danger' : 'text-ink'
                  }`}
                >
                  {stats.dueErrorReviewCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Agendadas</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                  {stats.scheduledErrorReviewCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Próxima revisão agendada</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {nextScheduledReview ? formatReviewDate(nextScheduledReview.dueAt) : '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="qbank-wrong-heading" className="card p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 id="qbank-wrong-heading" className="subsection-title">
                  Questões erradas
                </h3>
                <p className="mt-1 max-w-xl text-sm text-muted">
                  {stats.pendingWrongCount > 0
                    ? 'Questões cuja última tentativa foi incorreta. Ao acertar na revisão, elas saem desta lista.'
                    : 'Nenhum erro pendente no momento.'}
                </p>
              </div>
              <div className="flex w-full flex-col items-end gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleBrowseHistory('wrong')}
                  disabled={pendingWrongQuestions.length === 0}
                  className="btn-secondary w-full sm:w-80"
                >
                  Navegar questões erradas ({pendingWrongQuestions.length})
                </button>
                <button
                  type="button"
                  onClick={handleReviewWrongQuestions}
                  disabled={actionableErrorCount === 0}
                  aria-describedby={
                    actionableErrorCount === 0 ? 'qbank-wrong-empty-note' : undefined
                  }
                  className="btn-primary w-full sm:w-80"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Revisar erros ({actionableErrorCount})
                </button>
                <button
                  type="button"
                  onClick={handlePrintErrorNotebook}
                  disabled={pendingWrongQuestions.length === 0}
                  className="btn-secondary w-full sm:w-80"
                  title="Gera um caderno em A4 com suas questões erradas, gabarito, comentário e espaço para anotações. Na janela de impressão, escolha Salvar como PDF."
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Caderno de erros (PDF)
                </button>
              </div>
            </div>

            {actionableErrorCount === 0 && (
              <p
                id="qbank-wrong-empty-note"
                className={`alert mt-5 ${stats.totalAttempts === 0 ? 'alert-info' : 'alert-ok'}`}
              >
                {stats.totalAttempts === 0
                  ? 'Responda questões; se errar alguma, ela aparecerá aqui para você refazer.'
                  : stats.scheduledErrorReviewCount > 0
                    ? 'Nenhum erro para revisar hoje. As revisões agendadas aparecem aqui na data certa.'
                    : 'Você não tem questões erradas pendentes. Continue praticando.'}
              </p>
            )}
          </section>

          <section aria-labelledby="qbank-correct-heading" className="card p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 id="qbank-correct-heading" className="subsection-title">
                  Questões corretas
                </h3>
                <p className="mt-1 max-w-xl text-sm text-muted">
                  Questões cuja última tentativa foi correta, da mais recente para a mais antiga.
                </p>
              </div>
              <div className="flex w-full justify-end sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleBrowseHistory('correct')}
                  disabled={correctQuestions.length === 0}
                  className="btn-secondary w-full sm:w-80"
                >
                  Navegar questões corretas ({correctQuestions.length})
                </button>
              </div>
            </div>
            {correctQuestions.length === 0 && (
              <p className="alert alert-info mt-5">
                As questões que você acertar aparecerão aqui para consulta.
              </p>
            )}
          </section>

          {stats.totalAttempts > 0 && (
            <button type="button" onClick={handleClearHistory} className="btn-danger">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Limpar histórico de respostas
            </button>
          )}
        </section>
      ) : q ? (
        <div className="card p-5 sm:p-8">
          {viewMode === 'historico' && (
            <div className="mb-4">
              <button type="button" onClick={handleBackToMetrics} className="btn-secondary">
                ← Voltar ao desempenho
              </button>
            </div>
          )}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <SubjectBadge subject={q.subject} subjects={subjects} />
              <span className="text-xs text-muted">
                · {q.difficulty}
                {q.topic?.trim() ? ` · ${q.topic.trim()}` : ''}
              </span>
              {reviewInfo && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                    reviewInfo.isDue ? 'bg-warn-soft text-warn' : 'bg-subtle text-muted'
                  }`}
                >
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  D+{reviewInfo.intervalDays} · {describeReviewTiming(reviewInfo, cooldownNow)}
                </span>
              )}
              {q.id.startsWith('q-user-') && (
                <button
                  type="button"
                  onClick={() => handleDeleteUserQuestion(q.id)}
                  aria-label="Excluir questão adicionada"
                  title="Excluir questão adicionada"
                  className="icon-btn h-8 w-8 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <span className="shrink-0 text-xs tabular-nums text-muted">
              {viewMode === 'historico'
                ? `Histórico de ${historyResult === 'correct' ? 'acertos' : 'erros'} · Questão ${
                    currentIdx + 1
                  } de ${pool.length}`
                : selected && !pool.some((item) => item.id === q?.id)
                ? viewMode === 'erros'
                  ? 'Erro corrigido'
                  : 'Respondida'
                : `Questão ${(currentIdx % Math.max(1, pool.length)) + 1} de ${pool.length}`}
            </span>
          </div>

          <p
            ref={questionRef}
            tabIndex={-1}
            className="mb-6 text-xl leading-snug font-semibold whitespace-pre-line text-ink outline-none sm:text-2xl sm:leading-snug"
          >
            {q.stem}
          </p>

          <QuestionMedia question={q} />

          <div className="space-y-2.5">
            {q.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isChosen = answeredIndex === idx;
              const isCorrect = idx === q.correctIndex;
              const revealed = answeredIndex !== null;
              const state = !revealed
                ? 'idle'
                : isCorrect
                  ? 'correct'
                  : isChosen
                    ? 'wrong'
                    : 'dimmed';

              return (
                <button
                  type="button"
                  key={idx}
                  aria-disabled={revealed}
                  aria-keyshortcuts={
                    viewMode !== 'historico' && !revealed ? `${letter} ${idx + 1}` : undefined
                  }
                  onClick={() => handleAnswer(idx)}
                  className={`flex w-full items-start gap-3.5 rounded-lg border p-3.5 text-left transition-colors sm:p-4 ${
                    revealed ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    state === 'idle'
                      ? 'border-line bg-surface hover:border-accent/60 hover:bg-subtle'
                      : state === 'correct'
                        ? 'border-ok/50 bg-ok-soft text-ink'
                        : state === 'wrong'
                          ? 'border-danger/50 bg-danger-soft text-ink'
                          : 'border-line bg-surface text-muted'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold ${
                      state === 'correct'
                        ? 'border-ok/60 text-ok'
                        : state === 'wrong'
                          ? 'border-danger/60 text-danger'
                          : 'border-line-strong text-muted'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 text-base leading-relaxed">{opt}</span>
                  {revealed && isCorrect && (
                    <>
                      <span className="sr-only">Resposta correta</span>
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
                    </>
                  )}
                  {revealed && isChosen && !isCorrect && (
                    <>
                      <span className="sr-only">Sua resposta, incorreta</span>
                      <XCircle className="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {!examRunning &&
            (viewMode === 'historico'
              ? currentIdx > 0 || hasNextQuestion
              : answeredIndex === null || hasNextQuestion) && (
              <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
                <span className="font-medium text-ink">Atalhos:</span>
                {viewMode === 'historico' ? (
                  <>
                    {currentIdx > 0 && (
                      <>
                        <Kbd>←</Kbd>
                        anterior
                      </>
                    )}
                    {currentIdx > 0 && hasNextQuestion && <span aria-hidden="true">·</span>}
                    {hasNextQuestion && (
                      <>
                        <Kbd>Enter</Kbd> ou <Kbd>→</Kbd>
                        próxima
                      </>
                    )}
                  </>
                ) : answeredIndex === null ? (
                  <>
                    <Kbd>A</Kbd>–<Kbd>E</Kbd> ou <Kbd>1</Kbd>–<Kbd>5</Kbd>
                    para responder
                    <span aria-hidden="true">·</span>
                    depois, <Kbd>Enter</Kbd> ou <Kbd>→</Kbd> para avançar
                  </>
                ) : (
                  <>
                    <Kbd>Enter</Kbd> ou <Kbd>→</Kbd>
                    para próxima questão
                  </>
                )}
              </p>
            )}

          {answeredIndex !== null && (
            <div
              ref={feedbackRef}
              role="status"
              aria-live="polite"
              tabIndex={-1}
              className="mt-7 border-t border-line pt-5 outline-none"
            >
              <div className="text-lg font-semibold text-ink">
                Gabarito: letra {String.fromCharCode(65 + q.correctIndex)}
              </div>
              <p className="mt-2 max-w-3xl text-base leading-relaxed whitespace-pre-line text-ink">{q.explanation}</p>
              {q.source && <p className="mt-3 text-xs text-muted">Fonte: {q.source}</p>}
              {q.references && q.references.length > 0 && (
                <div className="mt-3 text-xs text-muted">
                  <span className="font-medium">Referências:</span>{' '}
                  {q.references.join(' · ')}
                </div>
              )}
              {q.reviewedBy && (
                <p className="mt-3 text-xs text-muted">
                  Revisado por {q.reviewedBy}
                  {q.reviewedAt ? ` em ${q.reviewedAt}` : ''}
                </p>
              )}
              <div className="mt-5 flex justify-between gap-2">
                {viewMode === 'historico' ? (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevious}
                      disabled={currentIdx === 0}
                      aria-keyshortcuts="ArrowLeft"
                      className="btn-secondary"
                    >
                      ← Questão anterior
                    </button>
                    <button
                      ref={nextButtonRef}
                      type="button"
                      onClick={handleNext}
                      disabled={!hasNextQuestion}
                      aria-keyshortcuts="Enter ArrowRight"
                      className="btn-primary"
                    >
                      Próxima questão →
                    </button>
                  </>
                ) : hasNextQuestion ? (
                  <button
                    ref={nextButtonRef}
                    type="button"
                    onClick={handleNext}
                    aria-keyshortcuts="Enter ArrowRight"
                    className="btn-primary"
                  >
                    Próxima questão →
                  </button>
                ) : (
                  <p className="ml-auto text-sm font-medium text-muted">
                    {viewMode === 'erros' && pool.length === 0
                      ? 'Você concluiu a fila de erros.'
                      : 'Não há mais questões na fila.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="empty">
          <span className="empty-icon" aria-hidden="true">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <p className="text-lg font-semibold text-ink">
            {viewMode === 'erros'
              ? 'Nenhum erro pendente neste filtro!'
              : filterOrigin === 'minhas'
                ? 'Você ainda não adicionou questões.'
                : 'Nenhuma questão encontrada para estes filtros.'}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary">
                Limpar filtros
              </button>
            )}
            <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Nova questão
            </button>
          </div>
        </div>
      )}

      {viewMode !== 'simulado' && (
      <details className="mt-10 border-t border-line text-muted">
        <summary className="flex cursor-pointer items-center gap-2 py-4 text-sm font-medium">
          <Info className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          Origem e uso do banco
        </summary>
        <p className="max-w-3xl pb-4 text-sm leading-relaxed">
          O banco reúne questões didáticas originais do ciclo básico, questões montadas a partir dos
          slides/resumos das suas aulas (filtro{' '}
          <strong className="font-semibold text-ink">Aulas da UFRB</strong>) e questões do
          Enamed (filtro <strong className="font-semibold text-ink">Enamed</strong>): itens oficiais
          de 2025 e 2026 do INEP, com fonte e gabarito oficial, e questões inéditas sobre temas
          cobrados na prova, todas com comentário autoral. Para o dia a dia, adicione questões das próprias listas,
          resumos e grupos de estudo pelo botão{' '}
          <strong className="font-semibold text-ink">Nova questão</strong>, ou restaure seu JSON via{' '}
          <strong className="font-semibold text-ink">Backup / Restaurar</strong> no menu lateral. Não
          distribuímos nem incentivamos copiar bancos comerciais protegidos (UWorld/AMBOSS/etc.);
          use fontes que você tem direito de estudar e sempre confira o gabarito com o material
          oficial.
        </p>
      </details>
      )}
    </div>
  );
}
