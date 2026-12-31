import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clearRunningMockExam,
  hasRunningMockExam,
  loadRunningMockExam,
  parseRunningMockExamSnapshot,
  RUNNING_MOCK_EXAM_VERSION,
  saveRunningMockExam,
  type RunningMockExamSession,
  type RunningMockExamSnapshot,
} from '../src/lib/mockExamSession.ts';
import { MAX_QUESTION_TIME_MS } from '../src/lib/qbankStats.ts';
import {
  clearAllData,
  clearLegacyData,
  exportAllData,
  IMPORTABLE_KEYS,
  importAllData,
  LOCAL_ONLY_KEYS,
  MOCK_EXAM_RUNNING_STORAGE_KEY,
  STORAGE_PREFIX,
} from '../src/lib/storage.ts';
import type { Question } from '../src/types/index.ts';

const question = (id: string, overrides: Partial<Question> = {}): Question => ({
  id,
  subject: 'anatomia',
  difficulty: 'Média',
  topic: 'Membro superior',
  stem: `Enunciado ${id}`,
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanation: 'Explicação',
  source: 'Teste',
  ...overrides,
});

const session = (overrides: Partial<RunningMockExamSession> = {}): RunningMockExamSession => ({
  createdAt: 1_800_000_000_000,
  deadline: 1_800_000_000_000 + 30 * 60_000,
  durationMinutes: 30,
  subjectId: null,
  origin: 'all',
  items: [
    { question: question('q-1'), selectedIndex: 1, timeSpentMs: 4_000 },
    { question: question('q-2', { options: ['A', 'B', 'C', 'D', 'E'] }), selectedIndex: null, timeSpentMs: 2_000 },
  ],
  ...overrides,
});

const snapshot = (overrides: Partial<RunningMockExamSnapshot> = {}): RunningMockExamSnapshot => ({
  version: RUNNING_MOCK_EXAM_VERSION,
  session: session(),
  currentIndex: 1,
  currentQuestionElapsedMs: 1_500,
  savedAt: 1_800_000_050_000,
  ...overrides,
});

// ---------- Parsing / validação pura ----------

test('parseRunningMockExamSnapshot restaura a sessão e soma o tempo parcial só na questão atual', () => {
  const restored = parseRunningMockExamSnapshot(snapshot());
  assert.ok(restored);
  assert.equal(restored.currentIndex, 1);
  assert.equal(restored.session.createdAt, 1_800_000_000_000);
  assert.equal(restored.session.deadline, 1_800_000_000_000 + 30 * 60_000);
  assert.equal(restored.session.durationMinutes, 30);
  assert.equal(restored.session.subjectId, null);
  assert.equal(restored.session.origin, 'all');
  assert.equal(restored.session.items[0].timeSpentMs, 4_000);
  assert.equal(restored.session.items[1].timeSpentMs, 2_000 + 1_500);
  assert.equal(restored.session.items[0].selectedIndex, 1);
  assert.equal(restored.session.items[1].selectedIndex, null);
  assert.equal(restored.session.items[1].question.options.length, 5);
});

test('parseRunningMockExamSnapshot aceita simulado sem cronômetro e questão mínima', () => {
  const minimalQuestion = question('q-min');
  delete (minimalQuestion as { topic?: string }).topic;
  delete (minimalQuestion as { source?: string }).source;
  const raw = snapshot({
    session: session({
      durationMinutes: null,
      deadline: null,
      subjectId: 'bioquimica',
      origin: 'minhas',
      items: [{ question: minimalQuestion, selectedIndex: null, timeSpentMs: 0 }],
    }),
    currentIndex: 0,
    currentQuestionElapsedMs: 0,
  });
  const restored = parseRunningMockExamSnapshot(raw);
  assert.ok(restored);
  assert.equal(restored.session.durationMinutes, null);
  assert.equal(restored.session.deadline, null);
  assert.equal(restored.session.subjectId, 'bioquimica');
  assert.equal(restored.session.origin, 'minhas');
  assert.equal(restored.session.items[0].timeSpentMs, 0);
});

test('parseRunningMockExamSnapshot arredonda tempos e limita o tempo parcial ao teto por questão', () => {
  const rounded = parseRunningMockExamSnapshot(
    snapshot({
      currentQuestionElapsedMs: 100.6,
      session: session({
        items: [
          { question: question('q-1'), selectedIndex: null, timeSpentMs: 10.4 },
          { question: question('q-2'), selectedIndex: null, timeSpentMs: 0 },
        ],
      }),
    })
  );
  assert.ok(rounded);
  assert.equal(rounded.session.items[0].timeSpentMs, 10);
  assert.equal(rounded.session.items[1].timeSpentMs, 101);

  const capped = parseRunningMockExamSnapshot(
    snapshot({ currentQuestionElapsedMs: MAX_QUESTION_TIME_MS * 3 })
  );
  assert.ok(capped);
  // O total da questão (tempo já salvo + parcial) também respeita o teto por questão.
  assert.equal(capped.session.items[1].timeSpentMs, MAX_QUESTION_TIME_MS);

  const alreadyCapped = parseRunningMockExamSnapshot(
    snapshot({
      currentQuestionElapsedMs: 10_000,
      session: session({
        items: [
          { question: question('q-1'), selectedIndex: null, timeSpentMs: 0 },
          { question: question('q-2'), selectedIndex: null, timeSpentMs: MAX_QUESTION_TIME_MS },
        ],
      }),
    })
  );
  assert.ok(alreadyCapped);
  assert.equal(alreadyCapped.session.items[1].timeSpentMs, MAX_QUESTION_TIME_MS);
});

test('parseRunningMockExamSnapshot rejeita snapshots inválidos', () => {
  const base = snapshot();
  const withSession = (patch: Record<string, unknown>) => {
    const raw = snapshot();
    return { ...raw, session: { ...raw.session, ...patch } };
  };
  const withItem = (patch: Record<string, unknown>) => {
    const raw = snapshot();
    return {
      ...raw,
      session: {
        ...raw.session,
        items: [{ ...raw.session.items[0], ...patch }, raw.session.items[1]],
      },
    };
  };

  const invalid: unknown[] = [
    null,
    undefined,
    'texto',
    [],
    {},
    { ...base, version: 2 },
    { ...base, version: '1' },
    { ...base, session: null },
    { ...base, session: [] },
    snapshot({ currentIndex: -1 }),
    snapshot({ currentIndex: 2 }),
    snapshot({ currentIndex: 0.5 }),
    snapshot({ currentIndex: '1' as unknown as number }),
    snapshot({ currentQuestionElapsedMs: -1 }),
    snapshot({ currentQuestionElapsedMs: '10' as unknown as number }),
    snapshot({ currentQuestionElapsedMs: Number.NaN }),
    snapshot({ savedAt: -1 }),
    snapshot({ savedAt: undefined as unknown as number }),
    withSession({ createdAt: 0 }),
    withSession({ createdAt: '2027-01-10' }),
    withSession({ deadline: 1_800_000_000_000 + 30 * 60_000 + 5 }),
    withSession({ deadline: 1_800_000_000_000 + 31 * 60_000 }),
    withSession({ deadline: null, durationMinutes: 30 }),
    withSession({ durationMinutes: null, deadline: 1_800_000_000_000 + 30 * 60_000 }),
    withSession({ durationMinutes: 0, deadline: 1_800_000_000_000 }),
    withSession({ durationMinutes: 601 }),
    withSession({ durationMinutes: 1.5, deadline: 1_800_000_000_000 + 90_000 }),
    withSession({ subjectId: 42 }),
    withSession({ subjectId: '' }),
    withSession({ origin: 'outra' }),
    withSession({ items: [] }),
    withSession({ items: 'não é lista' }),
    withSession({
      items: Array.from({ length: 501 }, (_, index) => ({
        question: question(`q-${index}`),
        selectedIndex: null,
        timeSpentMs: 0,
      })),
    }),
    withSession({ items: [{ question: question('q-1'), selectedIndex: null }] }),
    withSession({
      items: [{ question: question('q-1'), selectedIndex: null, timeSpentMs: -1 }, base.session.items[1]],
    }),
    withItem({ selectedIndex: 4 }),
    withItem({ selectedIndex: -1 }),
    withItem({ selectedIndex: 1.2 }),
    withItem({ selectedIndex: '0' }),
    withItem({ timeSpentMs: -10 }),
    withItem({ timeSpentMs: '10' }),
    withItem({ question: null }),
    withItem({ question: { ...question('q-1'), id: '' } }),
    withItem({ question: { ...question('q-1'), subject: '' } }),
    withItem({ question: { ...question('q-1'), stem: '' } }),
    withItem({ question: { ...question('q-1'), explanation: '' } }),
    withItem({ question: { ...question('q-1'), difficulty: 'Impossível' } }),
    withItem({ question: { ...question('q-1'), options: ['A', 'B', 'C'] } }),
    withItem({ question: { ...question('q-1'), options: ['A', 'B', 'C', 'D', 'E', 'F'] } }),
    withItem({ question: { ...question('q-1'), options: ['A', 'B', '', 'D'] } }),
    withItem({ question: { ...question('q-1'), correctIndex: 4 } }),
    withItem({ question: { ...question('q-1'), correctIndex: -1 } }),
    withItem({ question: { ...question('q-1'), correctIndex: 0.5 } }),
    withItem({ question: { ...question('q-1'), topic: '' } }),
    withItem({ question: { ...question('q-1'), source: 12 } }),
    withItem({ question: { ...question('q-1'), references: ['ok', ''] } }),
    withItem({ question: { ...question('q-1'), references: 'referência' } }),
    withItem({ question: { ...question('q-1'), reviewedBy: '' } }),
    withItem({ question: { ...question('q-1'), reviewedAt: 20270110 } }),
    withItem({ question: { ...question('q-1'), image: { src: '', alt: 'x' } } }),
    withItem({ question: { ...question('q-1'), image: { src: 'a.png' } } }),
    withItem({
      question: {
        ...question('q-1'),
        table: { headers: ['A', 'B'], rows: [['1']] },
      },
    }),
    withItem({
      question: {
        ...question('q-1'),
        table: { headers: ['A'], rows: [['1']] },
      },
    }),
    withItem({
      question: {
        ...question('q-1'),
        table: { headers: ['A', 'B'], rows: [['1', 2]] },
      },
    }),
  ];

  for (const value of invalid) {
    assert.equal(parseRunningMockExamSnapshot(value), null, JSON.stringify(value));
  }
});

test('parseRunningMockExamSnapshot aceita questão com imagem, tabela e referências válidas', () => {
  const richQuestion = question('q-rich', {
    image: { src: 'radiology/rx-mao.webp', alt: 'Raio X da mão', caption: 'Legenda' },
    table: { headers: ['A', 'B'], rows: [['1', '2']] },
    references: ['Ref 1', 'Ref 2'],
    reviewedBy: 'Curador',
    reviewedAt: '2027-01-01',
  });
  const restored = parseRunningMockExamSnapshot(
    snapshot({
      session: session({
        items: [{ question: richQuestion, selectedIndex: 0, timeSpentMs: 0 }],
      }),
      currentIndex: 0,
      currentQuestionElapsedMs: 0,
    })
  );
  assert.ok(restored);
  assert.deepEqual(restored.session.items[0].question.image, richQuestion.image);
  assert.deepEqual(restored.session.items[0].question.table, richQuestion.table);
});

// ---------- Persistência local (stub de localStorage) ----------

function createMemoryStorage(): { storage: Storage; raw: Map<string, string> } {
  const raw = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return raw.size;
    },
    clear() {
      raw.clear();
    },
    getItem(key: string) {
      return raw.has(key) ? (raw.get(key) as string) : null;
    },
    key(index: number) {
      return Array.from(raw.keys())[index] ?? null;
    },
    removeItem(key: string) {
      raw.delete(key);
    },
    setItem(key: string, value: string) {
      raw.set(key, String(value));
    },
  };
  return { storage, raw };
}

function withMemoryStorage(run: (raw: Map<string, string>) => void): void {
  const { storage, raw } = createMemoryStorage();
  const target = globalThis as unknown as { localStorage?: Storage };
  const hadOwn = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(target, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
  try {
    run(raw);
  } finally {
    if (hadOwn && previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete target.localStorage;
  }
}

const runningKey = (userId?: string) =>
  `${STORAGE_PREFIX}${userId ? `user_${userId}_` : ''}${MOCK_EXAM_RUNNING_STORAGE_KEY}`;

test('save/load/has/clear do simulado funcionam por usuário e somam o tempo parcial', () => {
  withMemoryStorage((raw) => {
    const input = {
      session: session(),
      currentIndex: 1,
      currentQuestionElapsedMs: 1_200,
    };

    assert.equal(hasRunningMockExam('u1'), false);
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(saveRunningMockExam('u1', input), true);
    assert.equal(raw.has(runningKey('u1')), true);
    assert.equal(raw.has(runningKey('u2')), false);

    assert.equal(hasRunningMockExam('u1'), true);
    assert.equal(hasRunningMockExam('u2'), false);
    assert.equal(hasRunningMockExam(), false);

    const restored = loadRunningMockExam('u1');
    assert.ok(restored);
    assert.equal(restored.currentIndex, 1);
    assert.equal(restored.session.items[1].timeSpentMs, 2_000 + 1_200);
    assert.equal(restored.session.items[0].timeSpentMs, 4_000);

    // A restauração não grava de volta: o tempo parcial não é contado duas vezes.
    const again = loadRunningMockExam('u1');
    assert.ok(again);
    assert.equal(again.session.items[1].timeSpentMs, 2_000 + 1_200);

    clearRunningMockExam('u1');
    assert.equal(hasRunningMockExam('u1'), false);
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(raw.has(runningKey('u1')), false);
  });
});

test('sessão anônima usa chave sem usuário e não vaza para contas', () => {
  withMemoryStorage((raw) => {
    assert.equal(
      saveRunningMockExam(null, {
        session: session(),
        currentIndex: 0,
        currentQuestionElapsedMs: 0,
      }),
      true
    );
    assert.equal(raw.has(`${STORAGE_PREFIX}${MOCK_EXAM_RUNNING_STORAGE_KEY}`), true);
    assert.equal(hasRunningMockExam('u1'), false);
    assert.ok(loadRunningMockExam());
    assert.equal(loadRunningMockExam('u1'), null);

    // Tempo parcial negativo é limitado a zero ao salvar.
    saveRunningMockExam(undefined, {
      session: session(),
      currentIndex: 0,
      currentQuestionElapsedMs: -500,
    });
    const stored = JSON.parse(raw.get(runningKey()) as string) as RunningMockExamSnapshot;
    assert.equal(stored.currentQuestionElapsedMs, 0);
    assert.equal(stored.version, RUNNING_MOCK_EXAM_VERSION);
    assert.ok(stored.savedAt > 0);
  });
});

test('snapshot corrompido, inválido ou com versão antiga é descartado ao carregar', () => {
  withMemoryStorage((raw) => {
    raw.set(runningKey('u1'), '{json quebrado');
    assert.equal(hasRunningMockExam('u1'), false);
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(raw.has(runningKey('u1')), false);

    const oldVersion = { ...snapshot(), version: 99 };
    raw.set(runningKey('u1'), JSON.stringify(oldVersion));
    assert.equal(hasRunningMockExam('u1'), false);
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(raw.has(runningKey('u1')), false);

    raw.set(runningKey('u1'), JSON.stringify({ ...snapshot(), currentIndex: 5 }));
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(raw.has(runningKey('u1')), false);
  });
});

test('falhas do localStorage não derrubam o simulado', () => {
  withMemoryStorage(() => {
    const target = globalThis as unknown as { localStorage?: Storage };
    const failing: Storage = {
      get length() {
        return 0;
      },
      clear() {},
      getItem() {
        throw new Error('bloqueado');
      },
      key() {
        return null;
      },
      removeItem() {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('cheio');
      },
    };
    Object.defineProperty(target, 'localStorage', {
      value: failing,
      configurable: true,
      writable: true,
    });
    assert.equal(
      saveRunningMockExam('u1', {
        session: session(),
        currentIndex: 0,
        currentQuestionElapsedMs: 0,
      }),
      false
    );
    assert.equal(loadRunningMockExam('u1'), null);
    assert.equal(hasRunningMockExam('u1'), false);
    // clearRunningMockExam não lança.
    clearRunningMockExam('u1');
  });
});

test('chave do simulado é apenas local: fora do backup, da importação e limpa com os dados', () => {
  assert.equal((IMPORTABLE_KEYS as readonly string[]).includes(MOCK_EXAM_RUNNING_STORAGE_KEY), false);
  assert.deepEqual([...LOCAL_ONLY_KEYS], [MOCK_EXAM_RUNNING_STORAGE_KEY]);

  withMemoryStorage((raw) => {
    raw.set(`${STORAGE_PREFIX}theme`, JSON.stringify('dark'));
    raw.set(`${STORAGE_PREFIX}flashcards`, JSON.stringify([]));
    raw.set(`${STORAGE_PREFIX}${MOCK_EXAM_RUNNING_STORAGE_KEY}`, JSON.stringify(snapshot()));
    raw.set(`${STORAGE_PREFIX}legacy_migration_owner`, JSON.stringify('x'));
    raw.set(`${STORAGE_PREFIX}user_u1_flashcards`, JSON.stringify([]));
    raw.set(runningKey('u1'), JSON.stringify(snapshot()));
    raw.set(runningKey('u2'), JSON.stringify(snapshot()));

    // Backup anônimo: inclui dados locais e tema, mas não a sessão do simulado nem dados de contas.
    const anonymous = JSON.parse(exportAllData()) as Record<string, unknown>;
    assert.deepEqual(Object.keys(anonymous).sort(), ['flashcards', 'theme']);
    assert.equal('mock_exam_running' in anonymous, false);

    // Backup da conta u1: exclui a sessão local do simulado dessa conta.
    const account = JSON.parse(exportAllData('u1')) as Record<string, unknown>;
    assert.deepEqual(Object.keys(account).sort(), ['flashcards', 'theme']);
    assert.equal('mock_exam_running' in account, false);

    // Backup com apenas a chave local do simulado não é aceito na importação.
    const before = new Map(raw);
    assert.equal(
      importAllData(JSON.stringify({ mock_exam_running: snapshot() }), 'u1'),
      false
    );
    assert.deepEqual(raw, before);

    // Importar um backup normal não sobrescreve nem apaga a sessão local do simulado.
    assert.equal(importAllData(JSON.stringify({ flashcards: [] }), 'u1'), true);
    assert.equal(raw.has(runningKey('u1')), true);
    assert.equal(raw.has(runningKey('u2')), true);

    // Limpar dados de uma conta remove a sessão local dela, sem tocar nas outras.
    clearAllData('u1');
    assert.equal(raw.has(runningKey('u1')), false);
    assert.equal(raw.has(`${STORAGE_PREFIX}user_u1_flashcards`), false);
    assert.equal(raw.has(runningKey('u2')), true);
    assert.equal(raw.has(`${STORAGE_PREFIX}${MOCK_EXAM_RUNNING_STORAGE_KEY}`), true);

    // Limpeza legada remove dados anônimos, inclusive a sessão anônima.
    raw.set(`${STORAGE_PREFIX}flashcards`, JSON.stringify([]));
    clearLegacyData();
    assert.equal(raw.has(`${STORAGE_PREFIX}flashcards`), false);
    assert.equal(raw.has(`${STORAGE_PREFIX}${MOCK_EXAM_RUNNING_STORAGE_KEY}`), false);
    assert.equal(raw.has(runningKey('u2')), true);
  });
});
