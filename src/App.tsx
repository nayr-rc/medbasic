import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Layout } from './components/Layout';
import { AuthPage } from './components/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Flashcards } from './pages/Flashcards';
import { Agenda } from './pages/Agenda';
import { QBank } from './pages/QBank';
import { Errata } from './pages/Errata';
import { Calculators } from './pages/Calculators';
import { Notes } from './pages/Notes';
import { Planner } from './pages/Planner';
import { Cases } from './pages/Cases';

const Landing = lazy(() => import('./landing/Landing').then((m) => ({ default: m.Landing })));
const Anatomy3D = lazy(() => import('./pages/Anatomy3D').then((m) => ({ default: m.Anatomy3D })));
const Radiology = lazy(() => import('./pages/Radiology').then((m) => ({ default: m.Radiology })));
const Simulations = lazy(() => import('./pages/Simulations').then((m) => ({ default: m.Simulations })));
const StudyAI = lazy(() => import('./pages/StudyAI').then((m) => ({ default: m.StudyAI })));
const Admin = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Admin })));

import { checkIsAdmin } from './lib/adminApi';
import { exportAllData, loadStorage, saveStorage, storageKey } from './lib/storage';
import { useSupabaseAuth } from './lib/auth';
import { authRouteFromHash, LOGIN_HASH, SIGNUP_HASH } from './landing/authRoute';
import {
  initializeUserData,
  useSyncedUserStorageState,
  type SyncState,
  type UserDataKey,
} from './lib/userData';
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from './lib/supabase';
import { isDueToday } from './lib/fsrs';
import { AGENDA_REMINDER_LABELS, getDueAgendaReminders } from './lib/agenda';
import type {
  AgendaItem,
  ContentReport,
  CornellNote,
  ExamPlan,
  Flashcard,
  MockExam,
  ModuleId,
  NoteFolder,
  PomodoroLog,
  Question,
  QuestionAttempt,
  Subject,
  AgendaReminderId,
  SubjectId,
} from './types';

import { appendMissingExamples, EXAMPLE_DATA, EXAMPLE_IDS, hasExampleData } from './data/examples';
import { BUILT_IN_QUESTIONS, mergeBuiltInQuestions } from './data/questions';
import { DEFAULT_SUBJECTS, mergeDefaultSubjects } from './data/subjects';
import type { SubjectManagementProps } from './components/SubjectManager';

const USER_DATA_DEFAULTS: Record<UserDataKey, unknown> = {
  subjects: DEFAULT_SUBJECTS,
  flashcards: [],
  questions: BUILT_IN_QUESTIONS,
  attempts: [],
  notes: [],
  note_folders: [],
  exams: [],
  pomodoro_logs: [],
  agenda_items: [],
  mock_exams: [],
  reports: [],
};

type SubjectModuleId = 'flashcards' | 'qbank';
interface SubjectFocusRequest {
  id: number;
  subject: SubjectId | null;
}

function getInitialTheme(): boolean {
  const saved = loadStorage<'dark' | 'light' | null>('theme', null);
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function ModuleLoading() {
  return (
    <div role="status" className="flex flex-col gap-3 py-6">
      <span className="sr-only">Carregando módulo…</span>
      <div
        aria-hidden="true"
        className="h-8 w-1/2 rounded-md bg-subtle motion-safe:animate-pulse"
      />
      <div
        aria-hidden="true"
        className="h-4 w-3/4 rounded-md bg-subtle/70 motion-safe:animate-pulse"
      />
      <div
        aria-hidden="true"
        className="mt-2 h-40 w-full rounded-lg bg-subtle/60 motion-safe:animate-pulse"
      />
    </div>
  );
}

function AppStatus({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <section className="card w-full max-w-lg p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{detail}</p>
        {children && <div className="mt-5 flex flex-wrap gap-2.5">{children}</div>}
      </section>
    </main>
  );
}

function AuthenticatedWorkspace({ userId, email }: { userId: string; email: string }) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  // O papel vem do banco (RPC is_admin); o frontend apenas decide se mostra a aba.
  useEffect(() => {
    let current = true;
    void checkIsAdmin().then((result) => {
      if (current) setIsAdmin(result);
    });
    return () => {
      current = false;
    };
  }, [userId]);

  useEffect(() => {
    let current = true;
    initializeUserData(userId, USER_DATA_DEFAULTS)
      .then(() => {
        if (current) setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!current) return;
        setErrorMessage(
          error instanceof Error ? error.message : 'Não foi possível carregar os dados da conta.'
        );
        setStatus('error');
      });
    return () => {
      current = false;
    };
  }, [attempt, userId]);

  if (status === 'loading') {
    return (
      <AppStatus title="Carregando seus estudos…" detail="Validando sua conta e sincronizando seus dados." />
    );
  }

  if (status === 'error') {
    return (
      <AppStatus
        title="Não foi possível abrir sua conta"
        detail={errorMessage}
      >
        <button
          type="button"
          onClick={() => {
            setStatus('loading');
            setAttempt((value) => value + 1);
          }}
          className="btn-primary"
        >
          Tentar novamente
        </button>
        <button
          type="button"
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([exportAllData(userId)], { type: 'application/json' })
            );
            const link = document.createElement('a');
            link.href = url;
            link.download = 'medbasic-copia-local.json';
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          className="btn-secondary"
        >
          Baixar cópia local
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              if (!supabase) throw new Error('O Supabase não está configurado.');
              const { error } = await supabase.auth.signOut();
              if (error) throw error;
            } catch (error) {
              setErrorMessage(
                error instanceof Error ? error.message : 'Não foi possível sair da conta.'
              );
            }
          }}
          className="btn-secondary"
        >
          Sair da conta
        </button>
      </AppStatus>
    );
  }

  return <Workspace key={userId} userId={userId} userEmail={email} isAdmin={isAdmin} />;
}

/** Página inicial, login ou cadastro, para quem não está logado. */
function PublicSite() {
  const [route, setRoute] = useState(() => authRouteFromHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      const next = authRouteFromHash(window.location.hash);
      setRoute((current) => {
        if (current !== next) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (route !== 'landing') return <AuthPage key={route} initialView={route} />;
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#06211f]" />}>
      <Landing />
    </Suspense>
  );
}

export default function App() {
  const auth = useSupabaseAuth();
  const [recoveryCompleted, setRecoveryCompleted] = useState(false);
  const isPasswordRecovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';

  // Depois do login, o endereço volta a ser o do app.
  useEffect(() => {
    const { hash, pathname, search } = window.location;
    if (auth.user && (hash === LOGIN_HASH || hash === SIGNUP_HASH)) {
      window.history.replaceState(null, '', `${pathname}${search}`);
    }
  }, [auth.user]);

  if (supabaseConfigurationError) {
    return (
      <AppStatus
        title="Configuração do backend incompleta"
        detail={`${supabaseConfigurationError} Use um arquivo .env.local em desenvolvimento ou configure as variáveis de build do GitHub Actions.`}
      />
    );
  }

  if (!isSupabaseConfigured) return <Workspace userId={null} />;
  if (auth.loading) {
    return <AppStatus title="Conectando…" detail="Verificando a sessão da sua conta." />;
  }
  if (isPasswordRecovery && auth.user && !recoveryCompleted) {
    return <AuthPage recovery onPasswordUpdated={() => setRecoveryCompleted(true)} />;
  }
  if (!auth.user) return <PublicSite />;

  return (
    <AuthenticatedWorkspace
      userId={auth.user.id}
      email={auth.user.email ?? 'Conta MedBasic'}
    />
  );
}

function Workspace({
  userId,
  userEmail,
  isAdmin = false,
}: {
  userId: string | null;
  userEmail?: string;
  isAdmin?: boolean;
}) {
  const [active, setActive] = useState<ModuleId>('dashboard');
  const [visited, setVisited] = useState<Set<ModuleId>>(() => new Set<ModuleId>(['dashboard']));
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
  const [flashcardFocusRequest, setFlashcardFocusRequest] = useState<SubjectFocusRequest | null>(null);
  const [qbankFocusRequest, setQbankFocusRequest] = useState<SubjectFocusRequest | null>(null);
  const [qbankErrorRequest, setQbankErrorRequest] = useState(0);
  const [qbankExamRunning, setQbankExamRunning] = useState(false);
  const subjectFocusRequestId = useRef(0);
  const [syncStates, setSyncStates] = useState<
    Partial<Record<UserDataKey, { state: SyncState; error?: string }>>
  >({});
  const handleSyncState = useCallback(
    (key: UserDataKey, state: SyncState, error?: string) => {
      setSyncStates((current) => ({ ...current, [key]: { state, error } }));
    },
    []
  );
  const syncError = Object.entries(syncStates).find(([, result]) => result?.state === 'error');
  const isSyncing = Object.values(syncStates).some((result) => result?.state === 'syncing');
  const syncStatus = syncError
    ? { state: 'error' as const, message: `${syncError[0]}: ${syncError[1]?.error ?? 'falha ao sincronizar'}` }
    : isSyncing
      ? { state: 'syncing' as const }
      : { state: 'saved' as const };
  const handleSignOut = async () => {
    if (!userId || !supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  // Persisted app data
  const [subjects, setSubjects] = useSyncedUserStorageState<Subject[]>(
    'subjects',
    DEFAULT_SUBJECTS,
    userId,
    handleSyncState
  );
  const [flashcards, setFlashcards] = useSyncedUserStorageState<Flashcard[]>(
    'flashcards',
    [],
    userId,
    handleSyncState
  );
  const [questions, setQuestions] = useSyncedUserStorageState<Question[]>(
    'questions',
    BUILT_IN_QUESTIONS,
    userId,
    handleSyncState
  );
  const [attempts, setAttempts] = useSyncedUserStorageState<QuestionAttempt[]>(
    'attempts',
    [],
    userId,
    handleSyncState
  );

  // When new built-in questions or subjects are shipped, add only the missing ones to older saves.
  useEffect(() => {
    setQuestions((prev) => mergeBuiltInQuestions(prev));
    setSubjects((prev) => mergeDefaultSubjects(prev));
  }, [setQuestions, setSubjects]);
  const [notes, setNotes] = useSyncedUserStorageState<CornellNote[]>(
    'notes',
    [],
    userId,
    handleSyncState
  );
  const [noteFolders, setNoteFolders] = useSyncedUserStorageState<NoteFolder[]>(
    'note_folders',
    [],
    userId,
    handleSyncState
  );
  const [exams, setExams] = useSyncedUserStorageState<ExamPlan[]>(
    'exams',
    [],
    userId,
    handleSyncState
  );
  const [pomodoroLogs, setPomodoroLogs] = useSyncedUserStorageState<PomodoroLog[]>(
    'pomodoro_logs',
    [],
    userId,
    handleSyncState
  );
  const [agendaItems, setAgendaItems] = useSyncedUserStorageState<AgendaItem[]>(
    'agenda_items',
    [],
    userId,
    handleSyncState
  );
  const [mockExams, setMockExams] = useSyncedUserStorageState<MockExam[]>(
    'mock_exams',
    [],
    userId,
    handleSyncState
  );
  const [reports, setReports] = useSyncedUserStorageState<ContentReport[]>(
    'reports',
    [],
    userId,
    handleSyncState
  );
  const notifiedAgendaReminders = useRef(new Set<string>());

  const handleDeleteSubjectContents = (
    subjectId: SubjectId,
    keepContents: boolean,
    destinationSubjectId: SubjectId | null
  ) => {
    const relatedQuestionIds = new Set(
      questions.filter((question) => question.subject === subjectId).map((question) => question.id)
    );

    if (keepContents) {
      if (!destinationSubjectId) {
        throw new Error('A destination subject is required when keeping subject contents.');
      }
      setFlashcards((current) =>
        current.map((card) =>
          card.subject === subjectId ? { ...card, subject: destinationSubjectId } : card
        )
      );
      setQuestions((current) =>
        current.map((question) =>
          question.subject === subjectId
            ? { ...question, subject: destinationSubjectId }
            : question
        )
      );
      setNotes((current) =>
        current.map((note) =>
          note.subject === subjectId ? { ...note, subject: destinationSubjectId } : note
        )
      );
      setNoteFolders((current) =>
        current.map((folder) =>
          folder.subject === subjectId ? { ...folder, subject: destinationSubjectId } : folder
        )
      );
      setExams((current) =>
        current.map((exam) =>
          exam.subject === subjectId ? { ...exam, subject: destinationSubjectId } : exam
        )
      );
      setPomodoroLogs((current) =>
        current.map((log) =>
          log.subject === subjectId ? { ...log, subject: destinationSubjectId } : log
        )
      );
      setMockExams((current) =>
        current.map((exam) => ({
          ...exam,
          subjectId: exam.subjectId === subjectId ? destinationSubjectId : exam.subjectId,
          items: exam.items.map((item) =>
            item.subject === subjectId ? { ...item, subject: destinationSubjectId } : item
          ),
        }))
      );
      return;
    }

    setFlashcards((current) => current.filter((card) => card.subject !== subjectId));
    setQuestions((current) => current.filter((question) => question.subject !== subjectId));
    setAttempts((current) =>
      current.filter((attempt) => !relatedQuestionIds.has(attempt.questionId))
    );
    setNotes((current) => current.filter((note) => note.subject !== subjectId));
    setNoteFolders((current) => current.filter((folder) => folder.subject !== subjectId));
    setExams((current) => current.filter((exam) => exam.subject !== subjectId));
    setPomodoroLogs((current) => current.filter((log) => log.subject !== subjectId));
    setMockExams((current) => current.filter((exam) => exam.subjectId !== subjectId));
  };

  const subjectContentCounts = subjects.reduce<Record<SubjectId, number>>((counts, subject) => {
    counts[subject.id] =
      flashcards.filter((card) => card.subject === subject.id).length +
      questions.filter((question) => question.subject === subject.id).length +
      notes.filter((note) => note.subject === subject.id).length +
      noteFolders.filter((folder) => folder.subject === subject.id).length +
      exams.filter((exam) => exam.subject === subject.id).length +
      pomodoroLogs.filter((log) => log.subject === subject.id).length +
      mockExams.filter((exam) => exam.subjectId === subject.id).length;
    return counts;
  }, {});
  const subjectManagementProps: SubjectManagementProps = {
    subjects,
    setSubjects,
    subjectContentCounts,
    onDeleteSubject: handleDeleteSubjectContents,
  };

  useEffect(() => {
    const notifyDueItems = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

      const delivered = new Map<string, AgendaReminderId[]>();
      const now = new Date();
      for (const item of agendaItems) {
        for (const reminder of getDueAgendaReminders(item, now)) {
          const reminderKey = `${item.id}:${reminder}`;
          if (notifiedAgendaReminders.current.has(reminderKey)) continue;
          new Notification(item.title, {
            body: `Lembrete: ${AGENDA_REMINDER_LABELS[reminder]}.`,
            tag: `medbasic-${reminderKey}`,
          });
          notifiedAgendaReminders.current.add(reminderKey);
          delivered.set(item.id, [...(delivered.get(item.id) ?? []), reminder]);
        }
      }

      if (delivered.size === 0) return;
      setAgendaItems((current) =>
        current.map((item) => {
          const newReminders = delivered.get(item.id);
          return newReminders
            ? { ...item, remindersSent: [...new Set([...item.remindersSent, ...newReminders])] }
            : item;
        })
      );
    };

    const onVisibilityChange = () => {
      if (!document.hidden) notifyDueItems();
    };

    notifyDueItems();
    const intervalId = window.setInterval(notifyDueItems, 30_000);
    window.addEventListener('focus', notifyDueItems);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', notifyDueItems);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [agendaItems, setAgendaItems]);

  // Apply theme class to <html>, sync the browser chrome color and persist through the shared storage helper.
  // The inline script in index.html applies the same class before first paint to avoid a light flash.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    saveStorage('theme', isDark ? 'dark' : 'light');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0e1213' : '#f3f6f6');
  }, [isDark]);

  // Keep theme in sync across open tabs.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey('theme')) return;
      const saved = loadStorage<'dark' | 'light' | null>('theme', null);
      if (saved === 'dark' || saved === 'light') setIsDark(saved === 'dark');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleSelect = (id: ModuleId) => {
    setActive(id);
    setVisited((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  };

  const focusSubjectModule = (module: SubjectModuleId, subject: SubjectId | null) => {
    // Um simulado em andamento vive no QBank montado: não remonte a tela (perderia a prova).
    if (module === 'qbank' && qbankExamRunning) {
      handleSelect('qbank');
      return;
    }
    subjectFocusRequestId.current += 1;
    const request = { id: subjectFocusRequestId.current, subject };
    if (module === 'flashcards') setFlashcardFocusRequest(request);
    else setQbankFocusRequest(request);
    handleSelect(module);
  };

  const openQbankErrors = () => {
    setQbankErrorRequest((value) => value + 1);
    handleSelect('qbank');
  };

  const loadExamples = () => {
    setFlashcards((current) => appendMissingExamples(current, EXAMPLE_DATA.flashcards));
    setNotes((current) => appendMissingExamples(current, EXAMPLE_DATA.notes));
    setExams((current) => appendMissingExamples(current, EXAMPLE_DATA.exams));
    setPomodoroLogs((current) => appendMissingExamples(current, EXAMPLE_DATA.pomodoroLogs));
  };

  const clearExamples = () => {
    if (
      !confirm(
        'Remover os dados de exemplo? Apenas os itens de exemplo serão excluídos; seus flashcards, notas, provas e sessões próprios serão mantidos.'
      )
    ) {
      return;
    }
    setFlashcards((current) => current.filter((item) => !EXAMPLE_IDS.flashcards.has(item.id)));
    setNotes((current) => current.filter((item) => !EXAMPLE_IDS.notes.has(item.id)));
    setExams((current) => current.filter((item) => !EXAMPLE_IDS.exams.has(item.id)));
    setPomodoroLogs((current) => current.filter((item) => !EXAMPLE_IDS.pomodoroLogs.has(item.id)));
  };

  // Keep visited modules mounted (hidden when inactive) so in-progress work is preserved,
  // while lazy modules are only fetched on first visit.
  const renderModule = (id: ModuleId, content: ReactNode) =>
    visited.has(id) ? (
      <div key={id} hidden={active !== id} className={active === id ? undefined : 'hidden'}>
        {content}
      </div>
    ) : null;

  const dueCount = flashcards.filter(isDueToday).length;

  return (
    <Layout
      active={active}
      onSelect={handleSelect}
      isDark={isDark}
      onToggleTheme={() => setIsDark((v) => !v)}
      dueCount={dueCount}
      userId={userId}
      userEmail={userEmail}
      isAdmin={isAdmin}
      syncStatus={syncStatus}
      onSignOut={userId ? handleSignOut : undefined}
    >
      {renderModule(
        'dashboard',
        <Dashboard
          onNavigate={handleSelect}
          onPracticeSubject={(subject) => focusSubjectModule('qbank', subject)}
          onReviewSubject={(subject) => focusSubjectModule('flashcards', subject)}
          onReviewAll={() => focusSubjectModule('flashcards', null)}
          onReviewErrors={openQbankErrors}
          flashcards={flashcards}
          questions={questions}
          attempts={attempts}
          notes={notes}
          subjects={subjects}
          subjectManagementProps={subjectManagementProps}
          exams={exams}
          pomodoroLogs={pomodoroLogs}
          cloudSyncEnabled={Boolean(userId)}
          examplesActive={hasExampleData({ flashcards, notes, exams, pomodoroLogs })}
          onLoadExamples={loadExamples}
          onClearExamples={clearExamples}
        />
      )}

      {renderModule(
        'flashcards',
        <Flashcards
          userId={userId}
          subjects={subjects}
          key={flashcardFocusRequest?.id}
          cards={flashcards}
          setCards={setFlashcards}
          setReports={setReports}
          initialSubject={flashcardFocusRequest?.subject}
        />
      )}

      {renderModule(
        'errata',
        <Errata
          reports={reports}
          flashcards={flashcards}
          questions={questions}
          onDeleteReport={(reportId) =>
            setReports((current) => current.filter((report) => report.id !== reportId))
          }
        />
      )}

      {renderModule(
        'qbank',
        <QBank
          key={qbankFocusRequest?.id}
          {...subjectManagementProps}
          questions={questions}
          setQuestions={setQuestions}
          setReports={setReports}
          attempts={attempts}
          setAttempts={setAttempts}
          mockExams={mockExams}
          setMockExams={setMockExams}
          initialSubject={qbankFocusRequest?.subject}
          errorReviewRequest={qbankErrorRequest}
          onExamRunningChange={setQbankExamRunning}
        />
      )}

      {renderModule(
        'anatomia',
        <Suspense fallback={<ModuleLoading />}>
          <Anatomy3D />
        </Suspense>
      )}

      {renderModule('calculadoras', <Calculators />)}

      {renderModule(
        'notas',
        <Notes
          subjects={subjects}
          notes={notes}
          setNotes={setNotes}
          folders={noteFolders}
          setFolders={setNoteFolders}
          isActive={active === 'notas'}
        />
      )}

      {renderModule('agenda', <Agenda items={agendaItems} setItems={setAgendaItems} />)}

      {renderModule(
        'radiologia',
        <Suspense fallback={<ModuleLoading />}>
          <Radiology />
        </Suspense>
      )}

      {renderModule(
        'simulacoes',
        <Suspense fallback={<ModuleLoading />}>
          <Simulations />
        </Suspense>
      )}

      {renderModule(
        'planner',
        <Planner
          subjects={subjects}
          exams={exams}
          setExams={setExams}
          logs={pomodoroLogs}
          setLogs={setPomodoroLogs}
        />
      )}

      {renderModule('casos', <Cases subjects={subjects} />)}

      {renderModule(
        'ia',
        <Suspense fallback={<ModuleLoading />}>
          <StudyAI />
        </Suspense>
      )}

      {isAdmin &&
        renderModule(
          'admin',
          <Suspense fallback={<ModuleLoading />}>
            <Admin />
          </Suspense>
        )}
    </Layout>
  );
}
