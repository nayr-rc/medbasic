import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { MockExam, Question, QuestionAttempt, Subject, SubjectId } from '../types';
import { QuestionMedia } from './QuestionMedia';
import { SubjectBadge } from './SubjectBadge';
import {
  buildMockExam,
  computeMockExamReport,
  filterMockExamPool,
  formatCountdown,
  formatDuration,
  MOCK_EXAM_COUNT_OPTIONS,
  MOCK_EXAM_DURATION_OPTIONS,
  MOCK_EXAM_ORIGIN_LABELS,
  mockExamToAttempts,
  pickMockExamQuestions,
  sortMockExamsNewestFirst,
  type MockExamBreakdownRow,
  type MockExamOrigin,
} from '../lib/mockExam';
import { MAX_QUESTION_TIME_MS } from '../lib/qbankStats';
import {
  clearRunningMockExam,
  loadRunningMockExam,
  saveRunningMockExam,
  type RestoredRunningMockExam,
  type RunningMockExamSession as RunningSession,
} from '../lib/mockExamSession';

interface MockExamProps {
  userId?: string | null;
  questions: Question[];
  subjects: Subject[];
  mockExams: MockExam[];
  setMockExams: React.Dispatch<React.SetStateAction<MockExam[]>>;
  setAttempts: React.Dispatch<React.SetStateAction<QuestionAttempt[]>>;
  initialSubject?: SubjectId | null;
  onRunningChange?: (running: boolean) => void;
}

const ORIGIN_OPTIONS: MockExamOrigin[] = ['all', 'enamed', 'aulas', 'geral', 'minhas'];
const TIME_LOW_MS = 60_000;

function clampQuestionTime(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(Math.round(ms), MAX_QUESTION_TIME_MS);
}

function formatExamDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatExamDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function examConfigSummary(exam: MockExam, subjects: readonly Subject[]): string {
  const subjectName =
    exam.subjectId === null
      ? 'Todas as disciplinas'
      : (subjects.find((subject) => subject.id === exam.subjectId)?.name ?? exam.subjectId);
  const duration = exam.durationMinutes === null ? 'sem tempo' : `${exam.durationMinutes} min`;
  return `${subjectName} · ${MOCK_EXAM_ORIGIN_LABELS[exam.origin]} · ${exam.items.length} questões · ${duration}`;
}

function BreakdownTable({
  title,
  headingId,
  rows,
}: {
  title: string;
  headingId: string;
  rows: MockExamBreakdownRow[];
}) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="card p-5 sm:p-6">
      <h3 id={headingId} className="subsection-title">
        {title}
      </h3>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {rows.map((row) => (
          <li key={row.key} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-sm font-medium text-ink">{row.label}</span>
              <span className="text-xs tabular-nums text-muted">
                {row.correct}/{row.total} acertos ·{' '}
                <span className="font-semibold text-ink">{row.accuracyRate}%</span>
              </span>
            </div>
            <div
              className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-subtle"
              aria-hidden="true"
            >
              {row.correct > 0 && (
                <div
                  className="h-full bg-ok"
                  style={{ width: `${(row.correct / row.total) * 100}%` }}
                />
              )}
              {row.wrong > 0 && (
                <div
                  className="h-full bg-danger"
                  style={{ width: `${(row.wrong / row.total) * 100}%` }}
                />
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted">
              <span>
                {row.total} {row.total === 1 ? 'questão' : 'questões'}
              </span>
              {row.unanswered > 0 && <span>{row.unanswered} sem resposta</span>}
              {row.averageTimeMs !== null && (
                <span>Tempo médio: {formatDuration(row.averageTimeMs)}</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MockExamReportView({
  exam,
  previousExam,
  subjects,
  questions,
  onRetryWrong,
  onNewExam,
  onBackToSetup,
}: {
  exam: MockExam;
  previousExam: MockExam | null;
  subjects: Subject[];
  questions: Question[];
  onRetryWrong: (exam: MockExam) => void;
  onNewExam: () => void;
  onBackToSetup: () => void;
}) {
  const [onlyWrong, setOnlyWrong] = useState(false);
  const report = useMemo(() => computeMockExamReport(exam, subjects), [exam, subjects]);
  const questionById = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions]
  );
  const previousReport = useMemo(
    () => (previousExam ? computeMockExamReport(previousExam, subjects) : null),
    [previousExam, subjects]
  );
  const retryableCount = useMemo(
    () => report.wrongQuestionIds.filter((id) => questionById.has(id)).length,
    [questionById, report.wrongQuestionIds]
  );
  const reviewItems = onlyWrong
    ? exam.items.filter((item) => !item.isCorrect)
    : exam.items;

  const scoreDelta = previousReport ? report.scorePercent - previousReport.scorePercent : null;
  const timeDelta = previousReport ? report.totalTimeMs - previousReport.totalTimeMs : null;

  return (
    <div className="space-y-6">
      <section aria-labelledby="mock-report-heading" className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="mock-report-heading" tabIndex={-1} className="section-title outline-none">
              Relatório do simulado
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatExamDate(exam.finishedAt)} · {examConfigSummary(exam, subjects)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onNewExam} className="btn-secondary">
              <Play className="h-4 w-4" aria-hidden="true" />
              Novo simulado
            </button>
          </div>
        </div>

        {exam.autoSubmitted && (
          <p className="alert alert-warn mt-4">
            O tempo acabou e o simulado foi entregue automaticamente. As questões sem resposta
            contam como erro na nota.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
          <div className="bg-surface p-4 sm:p-5">
            <div className="text-xs font-medium text-muted">Nota do simulado</div>
            <div className="stat-value mt-2">{report.scorePercent}%</div>
            <div className="mt-1.5 text-xs text-muted">
              {report.correct} de {report.total} acertos
            </div>
          </div>
          <div className="bg-surface p-4 sm:p-5">
            <div className="text-xs font-medium text-muted">Tempo total</div>
            <div className="stat-value mt-2">{formatDuration(exam.elapsedMs)}</div>
            <div className="mt-1.5 text-xs text-muted">
              {exam.durationMinutes === null
                ? 'Simulado sem cronômetro'
                : `Limite de ${exam.durationMinutes} min`}
            </div>
          </div>
          <div className="bg-surface p-4 sm:p-5">
            <div className="text-xs font-medium text-muted">Respondidas</div>
            <div className="stat-value mt-2">
              {report.answered}
              <span className="text-base font-medium text-muted">/{report.total}</span>
            </div>
            <div className="mt-1.5 text-xs text-muted">
              {report.unanswered === 0
                ? 'Todas respondidas'
                : `${report.unanswered} sem resposta`}
            </div>
          </div>
          <div className="bg-surface p-4 sm:p-5">
            <div className="text-xs font-medium text-muted">Tempo por questão</div>
            <div className="stat-value mt-2">
              {report.averageTimeMs === null ? '—' : formatDuration(report.averageTimeMs)}
            </div>
            <div className="mt-1.5 text-xs text-muted">média do simulado</div>
          </div>
        </div>

        {previousExam && previousReport && scoreDelta !== null && timeDelta !== null ? (
          <p className="mt-4 text-sm text-muted">
            Comparado ao simulado anterior ({formatExamDay(previousExam.finishedAt)}):{' '}
            <strong className="font-semibold text-ink">
              {scoreDelta === 0
                ? 'mesma nota'
                : `${scoreDelta > 0 ? '+' : '−'}${Math.abs(scoreDelta)} pontos na nota`}
            </strong>{' '}
            ·{' '}
            <strong className="font-semibold text-ink">
              {timeDelta === 0
                ? 'mesmo tempo total'
                : `${timeDelta > 0 ? '+' : '−'}${formatDuration(Math.abs(timeDelta))} no tempo total`}
            </strong>
            .
          </p>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Este é o primeiro simulado registrado. Faça outro depois para comparar sua nota e seu
            tempo.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {report.wrongQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrong(exam)}
              disabled={retryableCount === 0}
              className="btn-primary"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Refazer erros ({retryableCount})
            </button>
          )}
          <button type="button" onClick={onBackToSetup} className="btn-secondary">
            Voltar à configuração
          </button>
        </div>
        {report.wrongQuestionIds.length > 0 && retryableCount === 0 && (
          <p className="mt-2 text-xs text-muted">
            As questões erradas deste simulado não estão mais no banco.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BreakdownTable
          title="Por disciplina"
          headingId="mock-report-subject-heading"
          rows={report.bySubject}
        />
        <BreakdownTable
          title="Por tópico"
          headingId="mock-report-topic-heading"
          rows={report.byTopic}
        />
        <BreakdownTable
          title="Por dificuldade"
          headingId="mock-report-difficulty-heading"
          rows={report.byDifficulty}
        />
        <BreakdownTable
          title="Por origem"
          headingId="mock-report-origin-heading"
          rows={report.byOrigin}
        />
      </div>

      <section aria-labelledby="mock-review-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 id="mock-review-heading" className="subsection-title">
              Revisão das questões
            </h3>
            <p className="mt-0.5 text-sm text-muted">
              {report.correct} {report.correct === 1 ? 'acerto' : 'acertos'} ·{' '}
              {report.wrong + report.unanswered}{' '}
              {report.wrong + report.unanswered === 1 ? 'erro' : 'erros'} (inclui não respondidas)
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Filtrar revisão do simulado">
            <button
              type="button"
              aria-pressed={!onlyWrong}
              onClick={() => setOnlyWrong(false)}
              className={`segment ${!onlyWrong ? 'segment-active' : ''}`}
            >
              Todas ({report.total})
            </button>
            <button
              type="button"
              aria-pressed={onlyWrong}
              onClick={() => setOnlyWrong(true)}
              className={`segment ${onlyWrong ? 'segment-active' : ''}`}
            >
              Só erros ({report.wrong + report.unanswered})
            </button>
          </div>
        </div>

        {reviewItems.length === 0 ? (
          <p className="alert alert-ok">Você acertou todas as questões deste simulado.</p>
        ) : (
          <ol className="space-y-4">
            {reviewItems.map((item, index) => {
              const question = questionById.get(item.questionId);
              const status = item.selectedIndex === null
                ? 'unanswered'
                : item.isCorrect
                  ? 'correct'
                  : 'wrong';
              const statusLabel =
                status === 'correct'
                  ? 'Acertou'
                  : status === 'wrong'
                    ? 'Errou'
                    : 'Não respondida';
              const topic = item.topic?.trim();
              return (
                <li key={`${item.questionId}-${index}`} className="card p-5 sm:p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold tabular-nums text-muted">
                        Questão {index + 1}
                      </span>
                      <SubjectBadge subject={item.subject} subjects={subjects} />
                      <span className="text-xs text-muted">
                        · {item.difficulty}
                        {topic ? ` · ${topic}` : ''}
                      </span>
                    </div>
                    <span className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="tabular-nums text-muted">
                        {formatDuration(item.timeSpentMs)}
                      </span>
                      <span
                        className={
                          status === 'correct'
                            ? 'inline-flex items-center gap-1 font-semibold text-ok'
                            : status === 'wrong'
                              ? 'inline-flex items-center gap-1 font-semibold text-danger'
                              : 'inline-flex items-center gap-1 font-semibold text-muted'
                        }
                      >
                        {status === 'correct' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : status === 'wrong' ? (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        {statusLabel}
                      </span>
                    </span>
                  </div>

                  {question ? (
                    <>
                      <p className="text-base leading-relaxed font-semibold whitespace-pre-line text-ink">
                        {question.stem}
                      </p>
                      {(question.image || question.table) && (
                        <div className="mt-4">
                          <QuestionMedia question={question} />
                        </div>
                      )}
                      <div className="mt-4 space-y-2">
                        {question.options.map((option, optionIndex) => {
                          const isCorrect = optionIndex === question.correctIndex;
                          const isChosen = item.selectedIndex === optionIndex;
                          const state =
                            isCorrect ? 'correct' : isChosen ? 'wrong' : 'dimmed';
                          return (
                            <div
                              key={optionIndex}
                              className={`flex items-start gap-3 rounded-md border p-3 text-sm ${
                                state === 'correct'
                                  ? 'border-ok/50 bg-ok-soft text-ink'
                                  : state === 'wrong'
                                    ? 'border-danger/50 bg-danger-soft text-ink'
                                    : 'border-line bg-surface text-muted'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-semibold ${
                                  state === 'correct'
                                    ? 'border-ok/60 text-ok'
                                    : state === 'wrong'
                                      ? 'border-danger/60 text-danger'
                                      : 'border-line-strong text-muted'
                                }`}
                              >
                                {String.fromCharCode(65 + optionIndex)}
                              </span>
                              <span className="flex-1 leading-relaxed">{option}</span>
                              {isCorrect && (
                                <span className="sr-only">Resposta correta</span>
                              )}
                              {isChosen && !isCorrect && (
                                <span className="sr-only">Sua resposta, incorreta</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-4 border-t border-line pt-4">
                        <p className="text-sm leading-relaxed whitespace-pre-line text-ink">
                          {question.explanation}
                        </p>
                        {question.source && (
                          <p className="mt-2 text-xs text-muted">Fonte: {question.source}</p>
                        )}
                        {question.references && question.references.length > 0 && (
                          <p className="mt-2 text-xs text-muted">
                            <span className="font-medium">Referências:</span>{' '}
                            {question.references.join(' · ')}
                          </p>
                        )}
                        {question.reviewedBy && (
                          <p className="mt-2 text-xs text-muted">
                            Revisado por {question.reviewedBy}
                            {question.reviewedAt ? ` em ${question.reviewedAt}` : ''}
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted">
                      Questão removida do banco — o resultado e os metadados deste simulado foram
                      preservados.
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

export function MockExam({
  userId,
  questions,
  subjects,
  mockExams,
  setMockExams,
  setAttempts,
  initialSubject = null,
  onRunningChange,
}: MockExamProps) {
  // Sessão em andamento salva localmente (por usuário) é retomada ao montar a tela.
  const [restoredSession] = useState<RestoredRunningMockExam | null>(() =>
    loadRunningMockExam(userId)
  );
  const [phase, setPhase] = useState<'setup' | 'running' | 'report'>(() =>
    restoredSession ? 'running' : 'setup'
  );
  const [reportExamId, setReportExamId] = useState<string | null>(null);

  const [configSubject, setConfigSubject] = useState<SubjectId | 'all'>(initialSubject ?? 'all');
  const [configOrigin, setConfigOrigin] = useState<MockExamOrigin>('all');
  const [configCount, setConfigCount] = useState<number>(MOCK_EXAM_COUNT_OPTIONS[0]);
  const [configDuration, setConfigDuration] = useState<number | 'none'>(30);

  const [session, setSession] = useState<RunningSession | null>(
    restoredSession?.session ?? null
  );
  const [currentIndex, setCurrentIndex] = useState(restoredSession?.currentIndex ?? 0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const sessionRef = useRef<RunningSession | null>(restoredSession?.session ?? null);
  const currentIndexRef = useRef(restoredSession?.currentIndex ?? 0);
  const questionStartedAtRef = useRef(0);
  const finalizingRef = useRef(false);
  const finalizeRef = useRef<(autoSubmitted: boolean) => void>(() => undefined);
  const reportHeadingRef = useRef<HTMLHeadingElement>(null);

  const activeConfigSubject: SubjectId | 'all' =
    configSubject === 'all' || subjects.some((subject) => subject.id === configSubject)
      ? configSubject
      : 'all';
  const selectedSubjectId = activeConfigSubject === 'all' ? null : activeConfigSubject;

  const availablePool = useMemo(
    () =>
      filterMockExamPool(questions, {
        subjectId: selectedSubjectId,
        origin: configOrigin,
      }),
    [questions, selectedSubjectId, configOrigin]
  );
  const actualCount = Math.min(configCount, availablePool.length);
  const activeDuration = configDuration === 'none' ? null : configDuration;

  const sortedExams = useMemo(() => sortMockExamsNewestFirst(mockExams), [mockExams]);
  const reportExam = reportExamId
    ? (mockExams.find((exam) => exam.id === reportExamId) ?? null)
    : null;
  const sortedReportIndex = reportExam
    ? sortedExams.findIndex((exam) => exam.id === reportExam.id)
    : -1;
  const previousExam = sortedReportIndex >= 0 ? (sortedExams[sortedReportIndex + 1] ?? null) : null;

  // Sessão retomada: o tempo parcial da questão atual começa a contar a partir de agora.
  useEffect(() => {
    if (restoredSession && questionStartedAtRef.current === 0) {
      questionStartedAtRef.current = Date.now();
    }
  }, [restoredSession]);

  useEffect(() => {
    onRunningChange?.(phase === 'running');
  }, [onRunningChange, phase]);

  useEffect(
    () => () => {
      onRunningChange?.(false);
    },
    [onRunningChange]
  );

  // Salva a sessão em andamento neste navegador (o tempo parcial da questão atual entra na retomada).
  const persistRunning = useCallback(() => {
    const current = sessionRef.current;
    if (!current || finalizingRef.current) return;
    const startedAt = questionStartedAtRef.current;
    saveRunningMockExam(userId, {
      session: current,
      currentIndex: currentIndexRef.current,
      currentQuestionElapsedMs: startedAt > 0 ? Math.max(0, Date.now() - startedAt) : 0,
    });
  }, [userId]);

  // Page-closing guard while a simulated exam is in progress + autosave of the running session.
  useEffect(() => {
    if (phase !== 'running') return;
    const handler = (event: BeforeUnloadEvent) => {
      persistRunning();
      event.preventDefault();
      event.returnValue = '';
    };
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') persistRunning();
    };
    const saveOnPageHide = () => persistRunning();
    const timerId = window.setInterval(persistRunning, 5000);
    window.addEventListener('beforeunload', handler);
    window.addEventListener('pagehide', saveOnPageHide);
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      window.clearInterval(timerId);
      window.removeEventListener('beforeunload', handler);
      window.removeEventListener('pagehide', saveOnPageHide);
      document.removeEventListener('visibilitychange', saveWhenHidden);
    };
  }, [phase, persistRunning]);

  // Se a tela desmontar durante a prova (ex.: sair da conta), a sessão continua salva localmente.
  useEffect(() => () => persistRunning(), [persistRunning]);

  // Clock: interval only recomputes against fixed deadlines (no drift).
  useEffect(() => {
    if (phase !== 'running') return;
    const timerId = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(timerId);
  }, [phase]);

  useEffect(() => {
    if (phase === 'report' && reportExam) reportHeadingRef.current?.focus();
  }, [phase, reportExam]);

  const startExamWithQuestions = (
    poolQuestions: Question[],
    durationMinutes: number | null,
    subjectId: SubjectId | null,
    origin: MockExamOrigin
  ) => {
    if (poolQuestions.length === 0) return;
    const createdAt = Date.now();
    const next: RunningSession = {
      createdAt,
      deadline: durationMinutes === null ? null : createdAt + durationMinutes * 60_000,
      durationMinutes,
      subjectId,
      origin,
      items: poolQuestions.map((question) => ({
        question,
        selectedIndex: null,
        timeSpentMs: 0,
      })),
    };
    sessionRef.current = next;
    currentIndexRef.current = 0;
    questionStartedAtRef.current = createdAt;
    finalizingRef.current = false;
    saveRunningMockExam(userId, {
      session: next,
      currentIndex: 0,
      currentQuestionElapsedMs: 0,
    });
    setSession(next);
    setCurrentIndex(0);
    setNowMs(createdAt);
    setReportExamId(null);
    setPhase('running');
  };

  const handleStart = () => {
    const picked = pickMockExamQuestions(availablePool, configCount);
    startExamWithQuestions(picked, activeDuration, selectedSubjectId, configOrigin);
  };

  const flushCurrentTime = (current: RunningSession, at: number): RunningSession => {
    const index = currentIndexRef.current;
    const item = current.items[index];
    const startedAt = questionStartedAtRef.current;
    if (!item || startedAt <= 0) return current;
    const elapsed = clampQuestionTime(at - startedAt);
    if (elapsed <= 0) return current;
    return {
      ...current,
      items: current.items.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, timeSpentMs: entry.timeSpentMs + elapsed } : entry
      ),
    };
  };

  const goToQuestion = (index: number) => {
    const current = sessionRef.current;
    if (!current || index < 0 || index >= current.items.length) return;
    if (index === currentIndexRef.current) return;
    const at = Date.now();
    const flushed = flushCurrentTime(current, at);
    sessionRef.current = flushed;
    setSession(flushed);
    questionStartedAtRef.current = at;
    currentIndexRef.current = index;
    saveRunningMockExam(userId, {
      session: flushed,
      currentIndex: index,
      currentQuestionElapsedMs: 0,
    });
    setCurrentIndex(index);
  };

  const selectOption = (index: number | null) => {
    const current = sessionRef.current;
    if (!current) return;
    const questionIndex = currentIndexRef.current;
    const next: RunningSession = {
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === questionIndex ? { ...item, selectedIndex: index } : item
      ),
    };
    sessionRef.current = next;
    persistRunning();
    setSession(next);
  };

  const handleDeleteExam = (id: string) => {
    if (
      !confirm(
        'Excluir este simulado do histórico? As tentativas registradas no banco de questões continuam.'
      )
    ) {
      return;
    }
    setMockExams((prev) => prev.filter((exam) => exam.id !== id));
    if (reportExamId === id) {
      setReportExamId(null);
      setPhase('setup');
    }
  };

  const finalizeExam = (autoSubmitted: boolean) => {
    const current = sessionRef.current;
    if (!current || finalizingRef.current) return;
    finalizingRef.current = true;
    const rawNow = Date.now();
    const at =
      autoSubmitted && current.deadline !== null
        ? Math.max(current.createdAt, Math.min(rawNow, current.deadline))
        : rawNow;
    const flushed = flushCurrentTime(current, at);
    const exam = buildMockExam({
      createdAt: current.createdAt,
      finishedAt: at,
      durationMinutes: current.durationMinutes,
      autoSubmitted,
      subjectId: current.subjectId,
      origin: current.origin,
      items: flushed.items.map((item) => ({
        question: item.question,
        selectedIndex: item.selectedIndex,
        timeSpentMs: item.timeSpentMs,
      })),
    });
    setMockExams((prev) => [exam, ...prev]);
    const attempts = mockExamToAttempts(exam);
    if (attempts.length > 0) setAttempts((prev) => [...prev, ...attempts]);
    sessionRef.current = null;
    clearRunningMockExam(userId);
    setSession(null);
    setReportExamId(exam.id);
    setPhase('report');
  };
  useEffect(() => {
    finalizeRef.current = finalizeExam;
  });

  useEffect(() => {
    if (phase !== 'running' || !session || session.deadline === null) return;
    if (nowMs >= session.deadline) finalizeRef.current(true);
  }, [nowMs, phase, session]);

  const handleFinish = () => {
    const current = sessionRef.current;
    if (!current) return;
    const unanswered = current.items.filter((item) => item.selectedIndex === null).length;
    const message =
      unanswered > 0
        ? `Finalizar o simulado agora? Ainda há ${unanswered} ${
            unanswered === 1 ? 'questão sem resposta' : 'questões sem resposta'
          }; elas contam como erro na nota.`
        : 'Finalizar o simulado agora?';
    if (confirm(message)) finalizeExam(false);
  };

  const handleRetryWrong = (exam: MockExam) => {
    const report = computeMockExamReport(exam);
    const wrongIds = new Set(report.wrongQuestionIds);
    const wrongQuestions = questions.filter((question) => wrongIds.has(question.id));
    if (wrongQuestions.length === 0) {
      alert('As questões erradas deste simulado não estão mais no banco.');
      return;
    }
    startExamWithQuestions(
      wrongQuestions,
      exam.durationMinutes,
      exam.subjectId,
      exam.origin
    );
  };

  const goToSetup = () => {
    setReportExamId(null);
    setPhase('setup');
  };

  const goToNewExam = () => {
    setReportExamId(null);
    setPhase('setup');
  };

  if (phase === 'running' && session) {
    const currentItem = session.items[currentIndex] ?? session.items[0];
    const question = currentItem.question;
    const answeredCount = session.items.filter((item) => item.selectedIndex !== null).length;
    const remainingMs = session.deadline === null ? null : session.deadline - nowMs;
    const timeLow = remainingMs !== null && remainingMs <= TIME_LOW_MS;
    const timeText =
      remainingMs !== null
        ? formatCountdown(remainingMs)
        : formatCountdown(nowMs - session.createdAt);
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === session.items.length - 1;

    return (
      <div className="space-y-5">
        <div
          role="group"
          aria-label="Painel do simulado"
          className="card sticky top-14 z-20 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 p-4 sm:p-5 lg:top-2"
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <div className="text-xs font-medium text-muted">
                {remainingMs !== null ? 'Tempo restante' : 'Tempo decorrido'}
              </div>
              <div
                className={`flex items-center gap-1.5 text-2xl leading-none font-bold tabular-nums ${
                  timeLow ? 'text-danger' : 'text-ink'
                }`}
              >
                <Timer className="h-5 w-5 text-muted" aria-hidden="true" />
                {timeText}
              </div>
            </div>
            <div className="text-xs text-muted">
              <div>
                Questão{' '}
                <span className="font-semibold text-ink tabular-nums">{currentIndex + 1}</span> de{' '}
                <span className="tabular-nums">{session.items.length}</span>
              </div>
              <div className="mt-0.5">
                Respondidas: <span className="font-semibold text-ink tabular-nums">{answeredCount}</span>
                <span className="tabular-nums">/{session.items.length}</span>
              </div>
            </div>
          </div>
          <button type="button" onClick={handleFinish} className="btn-primary">
            <Flag className="h-4 w-4" aria-hidden="true" />
            Finalizar simulado
          </button>
        </div>

        {timeLow && (
          <p role="status" className="alert alert-warn">
            Falta menos de 1 minuto. Ao chegar a zero, o simulado é entregue automaticamente.
          </p>
        )}

        <div className="card p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <SubjectBadge subject={question.subject} subjects={subjects} />
              <span className="text-xs text-muted">
                · {question.difficulty}
                {question.topic?.trim() ? ` · ${question.topic.trim()}` : ''}
              </span>
            </div>
            <span className="text-xs tabular-nums text-muted">
              {answeredCount === session.items.length
                ? 'Todas respondidas'
                : `${session.items.length - answeredCount} sem resposta`}
            </span>
          </div>

          <p className="mb-6 text-xl leading-snug font-semibold whitespace-pre-line text-ink sm:text-2xl sm:leading-snug">
            {question.stem}
          </p>

          <QuestionMedia question={question} />

          <div className="space-y-2.5">
            {question.options.map((option, optionIndex) => {
              const letter = String.fromCharCode(65 + optionIndex);
              const selected = currentItem.selectedIndex === optionIndex;
              return (
                <button
                  type="button"
                  key={optionIndex}
                  aria-pressed={selected}
                  onClick={() => selectOption(optionIndex)}
                  className={`flex w-full cursor-pointer items-start gap-3.5 rounded-lg border p-3.5 text-left transition-colors sm:p-4 ${
                    selected
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-surface hover:border-accent/60 hover:bg-subtle'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold ${
                      selected ? 'border-accent text-accent' : 'border-line-strong text-muted'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 text-base leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted">
              {currentItem.selectedIndex === null ? (
                'Escolha uma alternativa.'
              ) : (
                <>
                  Resposta marcada:{' '}
                  <strong className="font-semibold text-ink">
                    {String.fromCharCode(65 + currentItem.selectedIndex)}
                  </strong>{' '}
                  ·{' '}
                  <button
                    type="button"
                    onClick={() => selectOption(null)}
                    className="cursor-pointer font-medium text-accent underline-offset-2 hover:underline"
                  >
                    Limpar seleção
                  </button>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goToQuestion(currentIndex - 1)}
                disabled={isFirst}
                className="btn-secondary"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() => goToQuestion(currentIndex + 1)}
                disabled={isLast}
                className="btn-secondary"
              >
                Próxima
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <section aria-labelledby="mock-sheet-heading" className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 id="mock-sheet-heading" className="subsection-title">
              Folha de respostas
            </h3>
            <span className="text-xs tabular-nums text-muted">
              {answeredCount} de {session.items.length} respondidas
            </span>
          </div>
          <div
            className="mt-4 flex flex-wrap gap-2"
            role="group"
            aria-label="Ir para questão"
          >
            {session.items.map((item, index) => {
              const answered = item.selectedIndex !== null;
              const current = index === currentIndex;
              return (
                <button
                  key={`${item.question.id}-${index}`}
                  type="button"
                  onClick={() => goToQuestion(index)}
                  aria-current={current ? 'true' : undefined}
                  aria-label={`Questão ${index + 1}, ${
                    answered ? 'respondida' : 'sem resposta'
                  }${current ? ', atual' : ''}`}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border text-sm font-semibold tabular-nums transition-colors ${
                    current
                      ? 'border-accent ring-2 ring-accent/40'
                      : answered
                        ? 'border-ok/50 bg-ok-soft text-ok'
                        : 'border-line bg-surface text-muted hover:bg-subtle'
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-ok/50 bg-ok-soft" aria-hidden="true" />
              Respondida
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-line bg-surface" aria-hidden="true" />
              Sem resposta
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-accent ring-2 ring-accent/40" aria-hidden="true" />
              Questão atual
            </span>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'report' && reportExam) {
    return (
      <MockExamReportView
        key={reportExam.id}
        exam={reportExam}
        previousExam={previousExam}
        subjects={subjects}
        questions={questions}
        onRetryWrong={handleRetryWrong}
        onNewExam={goToNewExam}
        onBackToSetup={goToSetup}
      />
    );
  }

  const durationOptions: (number | 'none')[] = ['none', ...MOCK_EXAM_DURATION_OPTIONS];
  const countOptions = [...new Set<number>([...MOCK_EXAM_COUNT_OPTIONS, ...(availablePool.length > 0 && availablePool.length < MOCK_EXAM_COUNT_OPTIONS[0] ? [availablePool.length] : [])])];

  return (
    <div className="space-y-6">
      <section aria-labelledby="mock-setup-heading" className="card p-5 sm:p-6">
        <h2 id="mock-setup-heading" className="section-title">
          Simulado cronometrado
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Monte um simulado com questões do banco, responda sem ver o gabarito e receba o relatório
          com nota, tempo e desempenho por disciplina, tópico, dificuldade e origem. As respostas
          entram no seu histórico e alimentam a revisão de erros.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Disciplina</span>
            <select
              value={activeConfigSubject}
              onChange={(e) => setConfigSubject(e.target.value as SubjectId | 'all')}
              className="field"
            >
              <option value="all">Todas as disciplinas</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">Origem das questões</span>
            <select
              value={configOrigin}
              onChange={(e) => setConfigOrigin(e.target.value as MockExamOrigin)}
              className="field"
            >
              {ORIGIN_OPTIONS.map((origin) => (
                <option key={origin} value={origin}>
                  {MOCK_EXAM_ORIGIN_LABELS[origin]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="mt-5 min-w-0">
          <legend className="label">Quantidade de questões</legend>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quantidade de questões">
            {countOptions.map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={configCount === count}
                onClick={() => setConfigCount(count)}
                className={`chip ${configCount === count ? 'chip-active' : ''}`}
              >
                {count} questões
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            {availablePool.length === 0
              ? 'Nenhuma questão disponível com estes filtros.'
              : `${availablePool.length} ${
                  availablePool.length === 1 ? 'questão disponível' : 'questões disponíveis'
                } no filtro · o simulado terá ${actualCount} ${
                  actualCount === 1 ? 'questão' : 'questões'
                }.`}
          </p>
        </fieldset>

        <fieldset className="mt-5 min-w-0">
          <legend className="label">Tempo de prova</legend>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tempo de prova">
            {durationOptions.map((option) => (
              <button
                key={String(option)}
                type="button"
                aria-pressed={configDuration === option}
                onClick={() => setConfigDuration(option)}
                className={`chip ${configDuration === option ? 'chip-active' : ''}`}
              >
                {option === 'none' ? 'Sem tempo' : `${option} min`}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            {activeDuration === null
              ? 'Sem cronômetro: o tempo decorrido é registrado, mas não há entrega automática.'
              : 'Ao zerar o cronômetro, o simulado é entregue automaticamente com o que estiver marcado.'}
          </p>
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={handleStart}
            disabled={availablePool.length === 0}
            className="btn-primary"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Iniciar simulado ({actualCount} {actualCount === 1 ? 'questão' : 'questões'})
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Sem gabarito durante a prova
          </span>
        </div>
      </section>

      <section aria-labelledby="mock-history-heading" className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="mock-history-heading" className="subsection-title">
            Histórico de simulados
          </h3>
          <span className="text-xs text-muted">
            {sortedExams.length} {sortedExams.length === 1 ? 'simulado' : 'simulados'}
          </span>
        </div>
        {sortedExams.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Nenhum simulado registrado ainda. Ao finalizar o primeiro, ele aparece aqui com o
            relatório completo.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {sortedExams.map((exam) => {
              const report = computeMockExamReport(exam);
              return (
                <li
                  key={exam.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-ink">
                        {formatExamDate(exam.finishedAt)}
                      </span>
                      <span className="text-xs font-medium tabular-nums text-ink">
                        · {report.scorePercent}% ({report.correct}/{report.total})
                      </span>
                      <span className="text-xs tabular-nums text-muted">
                        · {formatDuration(exam.elapsedMs)}
                      </span>
                      {exam.autoSubmitted && (
                        <span className="text-xs font-medium text-warn">· tempo esgotado</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted">{examConfigSummary(exam, subjects)}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReportExamId(exam.id);
                        setPhase('report');
                      }}
                      className="btn-secondary min-h-8 px-2.5 py-1 text-xs"
                    >
                      Ver relatório
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(exam.id)}
                      aria-label={`Excluir simulado de ${formatExamDate(exam.finishedAt)}`}
                      title="Excluir simulado"
                      className="icon-btn h-8 w-8 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
