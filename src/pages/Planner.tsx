import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Plus, Trash2, CheckSquare, Square } from 'lucide-react';
import type { ExamPlan, PomodoroLog, Subject, SubjectId } from '../types';
import { formatLocalDateTime, todayISO } from '../lib/fsrs';
import { daysUntilISO, formatDateBR, parseISODate } from '../lib/format';
import { ModuleHeader } from '../components/ModuleHeader';
import { SubjectBadge } from '../components/SubjectBadge';
import { SubjectManager, type SubjectManagementProps } from '../components/SubjectManager';

interface PlannerProps extends SubjectManagementProps {
  exams: ExamPlan[];
  setExams: React.Dispatch<React.SetStateAction<ExamPlan[]>>;
  logs: PomodoroLog[];
  setLogs: React.Dispatch<React.SetStateAction<PomodoroLog[]>>;
  subjects: Subject[];
}

const PRESET_MINUTES = [15, 25, 50] as const;

export function Planner({
  exams,
  setExams,
  logs,
  setLogs,
  subjects,
  ...subjectManagementProps
}: PlannerProps) {
  // Pomodoro state: endsAt is an absolute timestamp so background-tab throttling
  // cannot make the timer drift; remaining seconds are always derived from the clock.
  const [pomMinutes, setPomMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pomSubject, setPomSubject] = useState<SubjectId>('fisiologia');
  const [finishedNotice, setFinishedNotice] = useState(false);
  const completedEndsAtRef = useRef<number | null>(null);

  // New exam form
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(todayISO());
  const [newSubject, setNewSubject] = useState<SubjectId>('anatomia');
  const [newTopicsText, setNewTopicsText] = useState('');
  const [examError, setExamError] = useState('');

  const activePomSubject = subjects.some((subject) => subject.id === pomSubject)
    ? pomSubject
    : subjects.find((subject) => subject.id === 'fisiologia')?.id ?? subjects[0]?.id ?? '';
  const activeNewSubject = subjects.some((subject) => subject.id === newSubject)
    ? newSubject
    : subjects.find((subject) => subject.id === 'anatomia')?.id ?? subjects[0]?.id ?? '';

  useEffect(() => {
    if (!running || endsAt === null) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining > 0) return;
      if (completedEndsAtRef.current === endsAt) return;
      completedEndsAtRef.current = endsAt;
      setRunning(false);
      setEndsAt(null);
      setFinishedNotice(true);
      setLogs((old) => [
        {
          id: `pom-${Date.now()}`,
          subject: activePomSubject,
          minutes: pomMinutes,
          completedAt: formatLocalDateTime(new Date()),
        },
        ...old,
      ]);
      setSecondsLeft(pomMinutes * 60);
      const subjectName = subjects.find((subject) => subject.id === activePomSubject)?.name ?? 'estudo';
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Pomodoro concluído', {
            body: `${pomMinutes} min de ${subjectName} registrados. Faça uma pausa.`,
          });
        } catch {
          // Some browsers block notifications outside a service worker; the inline notice remains.
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running, endsAt, pomMinutes, activePomSubject, subjects, setLogs]);

  const handleToggleTimer = () => {
    if (running && endsAt !== null) {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      setEndsAt(null);
      setRunning(false);
      return;
    }
    setFinishedNotice(false);
    const target = Date.now() + secondsLeft * 1000;
    completedEndsAtRef.current = null;
    setEndsAt(target);
    setRunning(true);
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const handleSelectPreset = (minutes: number) => {
    if (running) return;
    setPomMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setFinishedNotice(false);
  };

  const handleResetTimer = () => {
    setRunning(false);
    setEndsAt(null);
    setSecondsLeft(pomMinutes * 60);
    setFinishedNotice(false);
    completedEndsAtRef.current = null;
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const pomSubjectName =
    subjects.find((subject) => subject.id === activePomSubject)?.name ?? 'estudo';

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setExamError('Informe um título para a prova ou bloco.');
      return;
    }
    if (!parseISODate(newDate)) {
      setExamError('Data inválida. Escolha uma data no formato correto.');
      return;
    }
    setExamError('');
    const topics = newTopicsText
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((name, i) => ({
        id: `t-${Date.now()}-${i}`,
        name,
        confidence: 'baixa' as const,
        done: false,
      }));
    setExams((prev) => [
      {
        id: `exam-${Date.now()}`,
        title: newTitle.trim(),
        subject: activeNewSubject,
        examDate: newDate,
        topics,
      },
      ...prev,
    ]);
    setNewTitle('');
    setNewTopicsText('');
  };

  const toggleTopic = (examId: string, topicId: string) => {
    setExams((prev) =>
      prev.map((ex) =>
        ex.id !== examId
          ? ex
          : {
              ...ex,
              topics: ex.topics.map((t) => (t.id === topicId ? { ...t, done: !t.done } : t)),
            }
      )
    );
  };

  const cycleConfidence = (examId: string, topicId: string) => {
    const order: ('baixa' | 'media' | 'alta')[] = ['baixa', 'media', 'alta'];
    setExams((prev) =>
      prev.map((ex) =>
        ex.id !== examId
          ? ex
          : {
              ...ex,
              topics: ex.topics.map((t) =>
                t.id === topicId
                  ? { ...t, confidence: order[(order.indexOf(t.confidence) + 1) % 3] }
                  : t
              ),
            }
      )
    );
  };

  const deleteExam = (id: string, title: string) => {
    if (!confirm(`Excluir o plano de prova "${title}" e seus tópicos?`)) return;
    setExams((prev) => prev.filter((e) => e.id !== id));
  };

  const totalFocus = useMemo(() => logs.reduce((acc, l) => acc + l.minutes, 0), [logs]);
  const today = todayISO();

  return (
    <div>
      <ModuleHeader
        eyebrow="Estudo diário"
        title="Planner & Pomodoro"
        description="Organize provas e tópicos por confiança com um timer Pomodoro etiquetado por disciplina."
        actions={<SubjectManager {...subjectManagementProps} subjects={subjects} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pomodoro column */}
        <div className="space-y-6 lg:col-span-4">
          <section className="card p-5 text-center sm:p-6">
            <div className="eyebrow">Timer de foco</div>
            <div
              role="timer"
              aria-label="Tempo restante do Pomodoro"
              className="my-5 text-6xl font-semibold tracking-[-0.03em] text-ink tabular-nums"
            >
              {mins}:{secs}
            </div>

            <div
              className="mb-5 flex justify-center"
              role="group"
              aria-label="Duração do Pomodoro"
            >
              <div className="segmented">
                {PRESET_MINUTES.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => handleSelectPreset(m)}
                    disabled={running}
                    aria-pressed={pomMinutes === m}
                    className={`segment px-3 text-xs disabled:cursor-not-allowed disabled:opacity-60 ${
                      pomMinutes === m ? 'segment-active' : ''
                    }`}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            </div>

            <label className="mb-5 block text-left">
              <span className="label">Disciplina do foco</span>
              <select
                aria-label="Disciplina do Pomodoro"
                value={activePomSubject}
                disabled={running}
                onChange={(e) => setPomSubject(e.target.value as SubjectId)}
                className="field disabled:cursor-not-allowed disabled:opacity-70"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleTimer}
                className="btn-primary min-h-10 px-5"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pausar' : 'Iniciar'}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                aria-label="Reiniciar timer"
                title="Reiniciar timer"
                className="icon-btn icon-btn-bordered h-10 w-10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="mt-4 min-h-5 text-xs font-medium text-ok"
            >
              {finishedNotice
                ? `Sessão concluída e registrada (${pomMinutes} min de ${pomSubjectName}).`
                : ''}
            </div>

            <div className="mt-5 border-t border-line pt-4 text-xs text-muted">
              Total acumulado:{' '}
              <strong className="font-semibold text-ink">{totalFocus} min</strong> ({logs.length}{' '}
              {logs.length === 1 ? 'sessão' : 'sessões'})
            </div>
          </section>

          <form onSubmit={handleAddExam} className="card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="subsection-title">Adicionar prova</h2>
              <p className="mt-0.5 text-sm text-muted">
                Defina a data e liste os tópicos, um por linha.
              </p>
            </div>
            <input
              required
              aria-label="Título da prova ou bloco"
              placeholder="Ex.: P2 — Fisiologia Renal"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (examError) setExamError('');
              }}
              className="field"
            />
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <select
                aria-label="Disciplina da prova"
                value={activeNewSubject}
                onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                className="field"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                aria-label="Data da prova"
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  if (examError) setExamError('');
                }}
                className="field"
              />
            </div>
            {examError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {examError}
              </p>
            )}
            <textarea
              rows={3}
              aria-label="Tópicos da prova (um por linha)"
              placeholder="Tópicos (um por linha)"
              value={newTopicsText}
              onChange={(e) => setNewTopicsText(e.target.value)}
              className="field"
            />
            <button type="submit" className="btn-secondary w-full">
              <Plus className="h-4 w-4" />
              Criar plano de prova
            </button>
          </form>
        </div>

        {/* Exams list */}
        <div className="space-y-5 lg:col-span-8">
          {exams.length === 0 && (
            <div className="empty">
              <h3 className="font-serif text-lg font-semibold text-ink">
                Nenhum plano de prova ainda
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                Cadastre uma prova ou bloco ao lado, adicione os tópicos e marque sua confiança em
                cada um.
              </p>
            </div>
          )}
          {exams.map((exam) => {
            const done = exam.topics.filter((t) => t.done).length;
            const pct = exam.topics.length ? Math.round((done / exam.topics.length) * 100) : 0;
            const diffDays = daysUntilISO(exam.examDate, today);
            const countdown =
              diffDays === null
                ? 'Data inválida'
                : diffDays > 0
                  ? `em ${diffDays}d`
                  : diffDays === 0
                    ? 'Hoje'
                    : 'Passou';
            return (
              <article key={exam.id} className="card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <SubjectBadge subject={exam.subject} subjects={subjects} />
                      <span className="text-xs tabular-nums text-muted">
                        {formatDateBR(exam.examDate)} ·{' '}
                        <span className={diffDays !== null && diffDays <= 3 ? 'font-semibold text-accent' : 'font-semibold text-ink'}>
                          {countdown}
                        </span>
                      </span>
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-semibold text-ink">{exam.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteExam(exam.id, exam.title)}
                    aria-label={`Excluir plano de prova: ${exam.title}`}
                    className="icon-btn h-8 w-8 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle"
                    role="progressbar"
                    aria-label={`Tópicos concluídos de ${exam.title}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                  >
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-muted">
                    {done}/{exam.topics.length} tópicos
                  </span>
                </div>

                {exam.topics.length > 0 ? (
                  <ul className="mt-4 divide-y divide-line border-t border-line">
                    {exam.topics.map((t) => {
                      const confDot =
                        t.confidence === 'alta'
                          ? 'bg-ok'
                          : t.confidence === 'media'
                            ? 'bg-warn'
                            : 'bg-danger';
                      return (
                        <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleTopic(exam.id, t.id)}
                            aria-pressed={t.done}
                            className="flex min-h-9 flex-1 cursor-pointer items-center gap-2.5 rounded-md text-left"
                          >
                            {t.done ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-accent" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-muted" />
                            )}
                            <span
                              className={`text-sm ${
                                t.done ? 'text-muted line-through' : 'text-ink'
                              }`}
                            >
                              {t.name}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cycleConfidence(exam.id, t.id)}
                            aria-label={`Confiança em ${t.name}: ${t.confidence}. Clique para alternar.`}
                            title="Clique para alternar nível de confiança"
                            className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${confDot}`}
                            />
                            Confiança: {t.confidence}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
                    Nenhum tópico neste plano.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
