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
import { getNextStep } from '../lib/nextStep';

interface DashboardProps {
  onNavigate: (id: ModuleId) => void;
  onPracticeSubject: (subject: SubjectId) => void;
  onReviewSubject: (subject: SubjectId) => void;
  onReviewAll: () => void;
  onReviewErrors: () => void;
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
  onReviewErrors,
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

  const next = getNextStep(questions, attempts, flashcards);
  const hero =
    next.kind === 'cards'
      ? {
          title: `${next.due} ${next.due === 1 ? 'card' : 'cards'} para revisar hoje`,
          text: 'Comece por eles: são os que você está mais perto de esquecer.',
          action: 'Revisar agora',
          onClick: onReviewAll,
        }
      : next.kind === 'errors'
        ? {
            title: `${next.due} ${next.due === 1 ? 'erro' : 'erros'} para revisar hoje`,
            text: 'São questões que você errou e já voltaram na revisão espaçada (D+1, D+7 ou D+30).',
            action: 'Revisar erros',
            onClick: onReviewErrors,
          }
        : next.kind === 'subject'
        ? {
            title: `Continue em ${getSubject(next.subject, subjects).name}`,
            text: `Você já respondeu ${next.answered} de ${next.total} questões desta matéria.`,
            action: 'Continuar',
            onClick: () => onPracticeSubject(next.subject),
          }
        : next.kind === 'questions'
          ? {
              title: 'Escolha a próxima matéria',
              text: `Você já respondeu ${next.answered} de ${next.total} questões do banco.`,
              action: 'Ir para as questões',
              onClick: () => onNavigate('qbank'),
            }
          : {
              title: 'Comece com uma questão',
              text: `São ${next.totalQuestions} questões comentadas do ciclo básico. Responda uma e veja a explicação.`,
              action: 'Responder a primeira',
              onClick: () => onNavigate('qbank'),
            };
  const hasActivity =
    answeredCount > 0 || flashcards.length > 0 || focusMinutesToday > 0 || notes.length > 0;

  const shortcuts: { id: ModuleId; title: string; desc: string; icon: typeof Layers }[] = [
    { id: 'flashcards', title: 'Flashcards', desc: 'Revisão espaçada diária', icon: Layers },
    { id: 'qbank', title: 'Banco de Questões', desc: 'Tutor e caderno de erros', icon: ListChecks },
    { id: 'anatomia', title: 'Anatomia 3D', desc: 'Explorador interativo de sistemas', icon: Box },
    { id: 'radiologia', title: 'Radioanatomia', desc: 'Tomografias reais, raio X e quiz', icon: Scan },
    { id: 'calculadoras', title: 'Calculadoras', desc: 'Fórmulas e referências rápidas', icon: Calculator },
    { id: 'simulacoes', title: 'Simulador PK/PD', desc: 'Curva concentração × tempo', icon: Activity },
    { id: 'notas', title: 'Notas Cornell', desc: 'Notas estruturadas e revisão ativa', icon: BookOpen },
    { id: 'planner', title: 'Planner & Pomodoro', desc: 'Provas, metas e foco', icon: CalendarClock },
    { id: 'agenda', title: 'Agenda Acadêmica', desc: 'Atividades, provas e trabalhos', icon: CalendarDays },
    { id: 'casos', title: 'Casos Clínicos', desc: 'Raciocínio fisiopatológico', icon: Stethoscope },
    { id: 'ia', title: 'Estudo com IA', desc: 'Em breve', icon: Sparkles },
  ];

  const onboardingSteps = [
    {
      title: 'Crie um flashcard',
      desc: 'Ou traga seus baralhos do Anki',
      done: flashcards.length > 0,
      onClick: () => onNavigate('flashcards'),
    },
    {
      title: 'Cadastre sua próxima prova',
      desc: 'E liste os tópicos que caem nela',
      done: exams.length > 0,
      onClick: () => onNavigate('planner'),
    },
  ];
  const pendingSteps = onboardingSteps.filter((step) => !step.done);
  const showOnboarding = !examplesActive && !onboardingDismissed && pendingSteps.length > 0;

  return (
    <div className="space-y-10">
      <h1 className="sr-only">Visão geral</h1>

      <section
        aria-labelledby="next-step"
        className="panel-dark panel-hero relative isolate flex min-h-64 flex-col justify-end overflow-hidden rounded-xl p-6 sm:min-h-72 sm:p-9"
      >
        <img
          src={`${import.meta.env.BASE_URL}radiology/rx-mao.webp`}
          alt=""
          className="absolute inset-y-0 right-0 -z-10 h-full w-3/5 object-cover object-[50%_18%] opacity-35 mix-blend-screen [mask-image:linear-gradient(to_right,transparent,black_55%)] sm:w-1/2 sm:opacity-80"
        />
        <h2
          id="next-step"
          className="max-w-md text-3xl leading-[1.08] font-bold tracking-[-0.02em] sm:text-5xl"
        >
          {hero.title}
        </h2>
        <p className="mt-3 max-w-sm leading-relaxed text-muted">{hero.text}</p>
        <div className="mt-6">
          <button type="button" onClick={hero.onClick} className="btn-primary min-h-11 px-5 text-base">
            {hero.action}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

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
        <section aria-labelledby="first-steps">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="first-steps" className="subsection-title">
              Depois disso
            </h2>
            <button
              type="button"
              onClick={() => setOnboardingDismissed(true)}
              className="btn-ghost min-h-8 px-2.5 py-1 text-xs"
            >
              Dispensar
            </button>
          </div>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {pendingSteps.map((step) => (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={step.onClick}
                  className="group flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left"
                >
                  <span>
                    <span className="block font-semibold text-ink group-hover:text-accent">
                      {step.title}
                    </span>
                    <span className="block text-sm text-muted">{step.desc}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            Quer ver o site preenchido antes?{' '}
            <button
              type="button"
              onClick={onLoadExamples}
              className="cursor-pointer font-medium text-accent hover:underline"
            >
              Carregar dados de exemplo
            </button>
          </p>
        </section>
      )}

      {/* Números só depois que existe algo para contar */}
      {hasActivity && (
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
          <span className="block text-xs font-medium text-muted">Acerto nas questões</span>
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
      )}

      {/* Progress by subject */}
      <section>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="subsection-title">Progresso por disciplina</h2>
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
                  <span className="font-semibold text-ink">{subject.name}</span>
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
                      className="btn-secondary min-h-8 px-2.5 py-1 text-xs"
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
        <section className="flex flex-wrap items-center justify-between gap-3">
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
        <section>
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

      {/* No computador o menu lateral já faz este papel */}
      <section className="lg:hidden">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="subsection-title">Todas as seções</h2>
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
