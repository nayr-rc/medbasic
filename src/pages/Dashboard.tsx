import { useState } from 'react';
import {
  Layers,
  ListChecks,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Box,
  Scan,
  Calculator,
  Activity,
  Stethoscope,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import type {
  CornellNote,
  ExamPlan,
  Flashcard,
  ModuleId,
  PomodoroLog,
  Question,
  QuestionAttempt,
  Subject,
  SubjectId,
} from '../types';
import { formatLocalISO, isDueToday, todayISO } from '../lib/fsrs';
import { getLatestAttempts, getSubjectProgress } from '../lib/progress';
import { getSubject } from '../data/subjects';
import { SubjectManager, type SubjectManagementProps } from '../components/SubjectManager';
import { ModuleHeader } from '../components/ModuleHeader';

interface DashboardProps {
  onNavigate: (id: ModuleId) => void;
  onPracticeSubject: (subject: SubjectId) => void;
  onReviewSubject: (subject: SubjectId) => void;
  onReviewAll: () => void;
  flashcards: Flashcard[];
  questions: Question[];
  attempts: QuestionAttempt[];
  notes: CornellNote[];
  subjects: Subject[];
  subjectManagementProps: SubjectManagementProps;
  exams: ExamPlan[];
  pomodoroLogs: PomodoroLog[];
  cloudSyncEnabled: boolean;
  examplesActive: boolean;
  onLoadExamples: () => void;
  onClearExamples: () => void;
}

export function Dashboard({
  onNavigate,
  onPracticeSubject,
  onReviewSubject,
  onReviewAll,
  flashcards,
  questions,
  attempts,
  notes,
  subjects,
  subjectManagementProps,
  exams,
  pomodoroLogs,
  cloudSyncEnabled,
  examplesActive,
  onLoadExamples,
  onClearExamples,
}: DashboardProps) {
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const dueCards = flashcards.filter(isDueToday).length;

  const latestAttempts = getLatestAttempts(attempts, new Set(questions.map((q) => q.id)));
  const answeredCount = latestAttempts.size;
  const correctCount = [...latestAttempts.values()].filter((a) => a.isCorrect).length;
  const wrongCount = answeredCount - correctCount;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const subjectProgress = getSubjectProgress(subjects, questions, attempts, flashcards, notes);

  const today = todayISO();
  const focusMinutesToday = pomodoroLogs
    .filter((l) => formatLocalISO(new Date(l.completedAt)) === today)
    .reduce((acc, l) => acc + l.minutes, 0);

  const upcomingExams = exams
    .filter((exam) => exam.examDate >= today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .slice(0, 3);

  const daysUntil = (dateStr: string) => {
    const diff =
      (new Date(dateStr + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) /
      86400000;
    return Math.ceil(diff);
  };

  const shortcuts: { id: ModuleId; title: string; desc: string; icon: typeof Layers }[] = [
    { id: 'flashcards', title: 'Flashcards (FSRS)', desc: 'Revisão espaçada diária', icon: Layers },
    { id: 'qbank', title: 'Banco de Questões', desc: 'Tutor e caderno de erros', icon: ListChecks },
    { id: 'anatomia', title: 'Anatomia 3D', desc: 'Explorador interativo de sistemas', icon: Box },
    { id: 'radiologia', title: 'Radioanatomia', desc: 'Tomografias reais, raio X e quiz', icon: Scan },
    { id: 'calculadoras', title: 'Calculadoras', desc: 'Fórmulas e referências rápidas', icon: Calculator },
    { id: 'simulacoes', title: 'Simulador PK/PD', desc: 'Curva concentração × tempo', icon: Activity },
    { id: 'notas', title: 'Notas Cornell', desc: 'Notas estruturadas e revisão ativa', icon: BookOpen },
    { id: 'planner', title: 'Planner & Pomodoro', desc: 'Provas, metas e foco', icon: CalendarClock },
    { id: 'agenda', title: 'Agenda Acadêmica', desc: 'Atividades, provas e trabalhos', icon: CalendarDays },
    { id: 'casos', title: 'Casos Clínicos', desc: 'Raciocínio fisiopatológico', icon: Stethoscope },
    { id: 'ia', title: 'Estudo com IA', desc: 'Em breve · slot reservado', icon: Sparkles },
  ];

  const onboardingSteps = [
    {
      title: 'Responder 1 questão',
      desc: `${questions.length} questões do ciclo básico e das aulas UFRB`,
      done: answeredCount > 0,
      onClick: () => onNavigate('qbank'),
    },
    {
      title: 'Criar 1 flashcard',
      desc: 'Monte seu próprio baralho de revisão espaçada',
      done: flashcards.length > 0,
      onClick: () => onNavigate('flashcards'),
    },
    {
      title: 'Cadastrar 1 prova',
      desc: 'Organize tópicos e confiança no Planner',
      done: exams.length > 0,
      onClick: () => onNavigate('planner'),
    },
  ];
  const showOnboarding =
    !examplesActive && !onboardingDismissed && onboardingSteps.some((step) => !step.done);

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Painel do ciclo básico · Brasil"
        title="Visão geral"
        description={`Flashcards, banco de questões, notas Cornell e ferramentas de apoio ao ciclo básico — ${
          cloudSyncEnabled
            ? 'seus dados sincronizados com sua conta.'
            : 'tudo salvo apenas neste navegador.'
        }`}
        actions={
          <button type="button" onClick={onReviewAll} className="btn-primary">
            {dueCards > 0 ? `Revisar agora (${dueCards})` : 'Abrir flashcards'}
            <ArrowRight className="h-4 w-4" />
          </button>
        }
      />

      {examplesActive && (
        <div className="alert alert-warn flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>
            <strong className="font-semibold">Dados de exemplo carregados.</strong> Eles contam nas
            métricas até você removê-los.
          </span>
          <button
            type="button"
            onClick={onClearExamples}
            className="cursor-pointer font-semibold underline underline-offset-2"
          >
            Remover dados de exemplo
          </button>
        </div>
      )}

      {showOnboarding && (
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="subsection-title">Primeiros passos</h2>
              <p className="mt-1 text-sm text-muted">
                Você começa com os dados zerados. Faça no seu ritmo —{' '}
                {cloudSyncEnabled
                  ? 'seus dados ficam sincronizados com sua conta.'
                  : 'tudo fica salvo só neste navegador.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOnboardingDismissed(true)}
              className="btn-ghost min-h-8 shrink-0 px-2.5 py-1 text-xs"
            >
              Agora não
            </button>
          </div>
          <div className="grid grid-cols-1 border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
            {onboardingSteps.map((step, index) => (
              <button
                key={step.title}
                type="button"
                onClick={step.onClick}
                className={`group flex cursor-pointer flex-col gap-1 px-4 py-3.5 text-left transition-colors hover:bg-subtle ${
                  index > 0 ? 'border-t border-line sm:border-t-0' : ''
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong text-[11px] font-medium text-muted">
                      {index + 1}
                    </span>
                  )}
                  {step.title}
                </span>
                <span className="text-xs leading-relaxed text-muted">
                  {step.done ? 'Concluído' : step.desc}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              Quer só explorar antes? Carregue flashcards, notas e um plano de exemplo (dá para
              remover depois).
            </span>
            <button
              type="button"
              onClick={onLoadExamples}
              className="cursor-pointer text-sm font-medium text-accent hover:underline"
            >
              Carregar dados de exemplo
            </button>
          </div>
        </section>
      )}

      {/* KPIs */}
      <section aria-label="Indicadores de hoje" className="card grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4">
        <button
          type="button"
          onClick={onReviewAll}
          className="cursor-pointer bg-surface p-5 text-left transition-colors hover:bg-subtle"
        >
          <span className="block text-xs font-medium text-muted">Cards para hoje</span>
          <span className="stat-value mt-2 block">{dueCards}</span>
          <span className="mt-1.5 block text-xs text-muted">de {flashcards.length} no total</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('qbank')}
          className="cursor-pointer bg-surface p-5 text-left transition-colors hover:bg-subtle"
        >
          <span className="block text-xs font-medium text-muted">Aproveitamento QBank</span>
          <span className="stat-value mt-2 block">{accuracy}%</span>
          <span className="mt-1.5 block text-xs text-muted">
            {answeredCount} de {questions.length} questões · {wrongCount} para revisar
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="cursor-pointer bg-surface p-5 text-left transition-colors hover:bg-subtle"
        >
          <span className="block text-xs font-medium text-muted">Foco hoje</span>
          <span className="stat-value mt-2 flex items-baseline gap-1.5">
            {focusMinutesToday}
            <span className="font-sans text-sm font-medium tracking-normal text-muted">min</span>
            <Clock className="h-4 w-4 self-center text-muted" aria-hidden="true" />
          </span>
          <span className="mt-1.5 block text-xs text-muted">Pomodoro registrado</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('notas')}
          className="cursor-pointer bg-surface p-5 text-left transition-colors hover:bg-subtle"
        >
          <span className="block text-xs font-medium text-muted">Notas Cornell</span>
          <span className="stat-value mt-2 block">{notes.length}</span>
          <span className="mt-1.5 block text-xs text-muted">
            {cloudSyncEnabled ? 'Sincronizadas na conta' : 'Salvas localmente'}
          </span>
        </button>
      </section>

      {/* Progress by subject */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="subsection-title">Progresso por disciplina</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Questões respondidas, desempenho pela resposta mais recente e flashcards pendentes
              para escolher seu próximo foco.
            </p>
          </div>
          <SubjectManager {...subjectManagementProps} subjects={subjects} />
        </div>
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {subjectProgress.map((row) => {
            const subject = getSubject(row.subject, subjects);
            const pct =
              row.totalQuestions > 0
                ? Math.round((row.answeredQuestions / row.totalQuestions) * 100)
                : 0;
            return (
              <li
                key={row.subject}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5"
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-36">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subject.accentHex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-ink">{subject.name}</span>
                </div>
                <div className="min-w-0 flex-1">
                  {row.totalQuestions > 0 ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-muted">
                          {row.answeredQuestions}/{row.totalQuestions} questões respondidas
                        </span>
                        <span className="font-medium text-ink tabular-nums">
                          {row.accuracy !== null ? `${row.accuracy}% de acerto` : 'Sem respostas'}
                        </span>
                      </div>
                      <div
                        className="mt-2 h-1 w-full overflow-hidden rounded-full bg-subtle"
                        role="progressbar"
                        aria-label={`Questões respondidas de ${subject.name}`}
                        aria-valuemin={0}
                        aria-valuemax={row.totalQuestions}
                        aria-valuenow={row.answeredQuestions}
                      >
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-muted">Sem questões no banco</span>
                  )}
                  {row.totalCards > 0 && (
                    <div className="mt-1.5 text-xs text-muted">
                      Flashcards: {row.dueCards > 0 ? `${row.dueCards} para hoje` : 'em dia'} ·{' '}
                      {row.totalCards} no total
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {row.totalQuestions > 0 && (
                    <button
                      type="button"
                      onClick={() => onPracticeSubject(row.subject)}
                      className="btn-secondary min-h-8 px-2.5 py-1 text-xs"
                    >
                      Questões
                    </button>
                  )}
                  {row.dueCards > 0 && (
                    <button
                      type="button"
                      onClick={() => onReviewSubject(row.subject)}
                      className="btn-primary min-h-8 px-2.5 py-1 text-xs"
                    >
                      Revisar {row.dueCards} {row.dueCards === 1 ? 'card' : 'cards'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Upcoming exams */}
      {upcomingExams.length === 0 ? (
        <section className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <span className="text-sm text-muted">Nenhuma prova futura cadastrada.</span>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="cursor-pointer text-sm font-medium text-accent hover:underline"
          >
            Cadastrar no Planner →
          </button>
        </section>
      ) : (
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="subsection-title">Próximas provas</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="cursor-pointer text-sm font-medium text-accent hover:underline"
            >
              Abrir planner →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
            {upcomingExams.map((exam) => {
              const s = getSubject(exam.subject, subjects);
              const d = daysUntil(exam.examDate);
              const done = exam.topics.filter((t) => t.done).length;
              const pct = exam.topics.length
                ? Math.round((done / exam.topics.length) * 100)
                : 0;
              return (
                <div key={exam.id} className="bg-surface p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: s.accentHex }}
                        aria-hidden="true"
                      />
                      {s.name}
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        d <= 3 ? 'text-accent' : 'text-muted'
                      }`}
                    >
                      {d > 0 ? `em ${d}d` : d === 0 ? 'Hoje' : 'Passou'}
                    </span>
                  </div>
                  <div className="line-clamp-1 text-sm font-medium text-ink">{exam.title}</div>
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-xs text-muted">
                    {done}/{exam.topics.length} tópicos concluídos ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Module index */}
      <section className="card p-5 sm:p-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="subsection-title">Índice de módulos</h2>
          <span className="text-xs text-muted">Atalho para todas as seções</span>
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="group -mx-2 flex cursor-pointer items-start gap-3 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-subtle"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-accent" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">{item.title}</span>
                  <span className="block text-xs text-muted">{item.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
