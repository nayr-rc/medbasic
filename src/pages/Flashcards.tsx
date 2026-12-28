import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2, CheckCircle2, Eye, Upload, Layers } from 'lucide-react';
import type { Flashcard, FsrsRating, Subject, SubjectId } from '../types';
import { isDueToday, previewIntervalLabel, scheduleCard, todayISO } from '../lib/fsrs';
import { formatDateBR } from '../lib/format';
import { ModuleHeader } from '../components/ModuleHeader';
import { SubjectBadge } from '../components/SubjectBadge';
import { SubjectManager, type SubjectManagementProps } from '../components/SubjectManager';
import { AnkiImportDialog } from '../components/AnkiImportDialog';

interface FlashcardsProps extends SubjectManagementProps {
  cards: Flashcard[];
  setCards: React.Dispatch<React.SetStateAction<Flashcard[]>>;
  subjects: Subject[];
  initialSubject?: SubjectId | null;
}

function createCardId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `fc-${crypto.randomUUID()}`;
  }
  return `fc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function Flashcards({
  cards,
  setCards,
  subjects,
  initialSubject,
  ...subjectManagementProps
}: FlashcardsProps) {
  const [filterSubject, setFilterSubject] = useState<'all' | SubjectId>(
    initialSubject ?? 'all'
  );
  const [mode, setMode] = useState<'review' | 'browse' | 'create'>('review');
  const [showAnswer, setShowAnswer] = useState(false);
  const [ankiOpen, setAnkiOpen] = useState(false);

  // Create form
  const [subject, setSubject] = useState<SubjectId>(subjects[0]?.id ?? 'fisiologia');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [source, setSource] = useState('');

  const activeFilterSubject =
    filterSubject === 'all' || subjects.some((item) => item.id === filterSubject)
      ? filterSubject
      : 'all';
  const activeCreateSubject = subjects.some((item) => item.id === subject)
    ? subject
    : subjects[0]?.id ?? '';

  const filtered = useMemo(
    () =>
      activeFilterSubject === 'all'
        ? cards
        : cards.filter((card) => card.subject === activeFilterSubject),
    [cards, activeFilterSubject]
  );

  const dueQueue = useMemo(() => filtered.filter(isDueToday), [filtered]);
  const currentCard = dueQueue[0] ?? null;
  const filterLabel =
    activeFilterSubject === 'all'
      ? null
      : subjects.find((item) => item.id === activeFilterSubject)?.name ?? null;

  const selectFilter = (value: 'all' | SubjectId) => {
    setFilterSubject(value);
    setShowAnswer(false);
  };

  const handleRate = (rating: FsrsRating) => {
    if (!currentCard) return;
    const updated = scheduleCard(currentCard, rating);
    setCards((prev) => {
      if (rating !== 1) return prev.map((c) => (c.id === updated.id ? updated : c));
      // "Errei" keeps the card due today but moves it to the end of the queue,
      // so it is not shown again before the other due cards.
      return [...prev.filter((c) => c.id !== updated.id), updated];
    });
    setShowAnswer(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim() || !activeCreateSubject) return;
    const newCard: Flashcard = {
      id: createCardId(),
      subject: activeCreateSubject,
      front: front.trim(),
      back: back.trim(),
      source: source.trim() || undefined,
      tags: [],
      stability: 1,
      difficulty: 5,
      reps: 0,
      lapses: 0,
      dueDate: todayISO(),
    };
    setCards((prev) => [newCard, ...prev]);
    setFront('');
    setBack('');
    setSource('');
    setMode('review');
  };

  const handleDelete = (id: string) => {
    if (!confirm('Excluir este flashcard? Essa ação não pode ser desfeita.')) return;
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleResetToday = () => {
    const scopeLabel = filterLabel
      ? `todos os flashcards de ${filterLabel}`
      : 'todos os flashcards';
    if (
      !confirm(
        `Reagendar ${scopeLabel} para hoje (prática livre)? Isso altera a data de revisão dos cards.`
      )
    ) {
      return;
    }
    const today = todayISO();
    const ids = new Set(filtered.map((c) => c.id));
    setCards((prev) => prev.map((c) => (ids.has(c.id) ? { ...c, dueDate: today } : c)));
    setShowAnswer(false);
  };

  const handleAnkiApply = (finalCards: Flashcard[], distinctSubjects: SubjectId[]) => {
    setCards(finalCards);
    setFilterSubject(distinctSubjects.length === 1 ? distinctSubjects[0] : 'all');
    setMode('browse');
    setShowAnswer(false);
  };

  const ratings: { value: FsrsRating; label: string; labelClass: string }[] = [
    { value: 1, label: 'Errei', labelClass: 'text-danger' },
    { value: 2, label: 'Difícil', labelClass: 'text-warn' },
    { value: 3, label: 'Bom', labelClass: 'text-ok' },
    { value: 4, label: 'Fácil', labelClass: 'text-accent' },
  ];

  return (
    <div>
      <ModuleHeader
        eyebrow="Estudo diário"
        title="Flashcards"
        description="Revisão espaçada no estilo FSRS, organizada pelas disciplinas do ciclo básico."
        actions={
          <>
            <div
              className="segmented"
              role="group"
              aria-label="Modo de visualização dos flashcards"
            >
              <button
                type="button"
                onClick={() => setMode('review')}
                aria-pressed={mode === 'review'}
                className={`segment ${mode === 'review' ? 'segment-active' : ''}`}
              >
                Revisar ({dueQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('browse')}
                aria-pressed={mode === 'browse'}
                className={`segment ${mode === 'browse' ? 'segment-active' : ''}`}
              >
                Todos ({filtered.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAnkiOpen(true)}
              className="btn-secondary"
            >
              <Upload className="h-4 w-4" />
              Importar do Anki
            </button>
            <button
              type="button"
              onClick={() => setMode('create')}
              aria-pressed={mode === 'create'}
              className={mode === 'create' ? 'btn-secondary' : 'btn-primary'}
            >
              <Plus className="h-4 w-4" />
              Novo card
            </button>
            <SubjectManager {...subjectManagementProps} subjects={subjects} />
          </>
        }
      />

      {/* Subject filter */}
      <div
        className="mb-6 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filtrar flashcards por disciplina"
      >
        <button
          type="button"
          onClick={() => selectFilter('all')}
          aria-pressed={activeFilterSubject === 'all'}
          className={`chip ${activeFilterSubject === 'all' ? 'chip-active' : ''}`}
        >
          Todas
        </button>
        {subjects.map((s) => (
          <button
            type="button"
            key={s.id}
            onClick={() => selectFilter(s.id)}
            aria-pressed={activeFilterSubject === s.id}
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

      {mode === 'review' && (
        <div className="mx-auto max-w-2xl">
          {currentCard ? (
            <div className="card p-6 sm:p-8">
              <div className="mb-5 flex items-center justify-between gap-2">
                <SubjectBadge subject={currentCard.subject} subjects={subjects} />
                <span className="text-xs tabular-nums text-muted">
                  Fila restante: {dueQueue.length} · Repetições: {currentCard.reps}
                </span>
              </div>

              <div className="flex min-h-[130px] items-center justify-center py-2 text-center">
                <p className="font-serif text-xl leading-snug font-medium text-ink sm:text-2xl">
                  {currentCard.front}
                </p>
              </div>

              {showAnswer ? (
                <>
                  <div className="my-6 border-t border-line" />
                  <div className="leading-relaxed text-ink">
                    {currentCard.back}
                    {currentCard.source && (
                      <div className="mt-3 text-xs text-muted">Fonte: {currentCard.source}</div>
                    )}
                  </div>

                  <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {ratings.map((r) => (
                      <button
                        type="button"
                        key={r.value}
                        onClick={() => handleRate(r.value)}
                        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-semibold transition-colors hover:border-line-strong hover:bg-subtle"
                      >
                        <span className={r.labelClass}>{r.label}</span>
                        <span className="text-xs font-normal text-muted">
                          {previewIntervalLabel(currentCard, r.value)}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mt-8 flex justify-center border-t border-line pt-6">
                  <button
                    type="button"
                    onClick={() => setShowAnswer(true)}
                    className="btn-primary px-6 py-2.5"
                  >
                    <Eye className="h-4 w-4" />
                    Mostrar resposta
                  </button>
                </div>
              )}
            </div>
          ) : cards.length === 0 ? (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <Layers className="h-5 w-5" />
              </span>
              <h3 className="font-serif text-lg font-semibold text-ink">
                Nenhum flashcard ainda
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                Crie seu primeiro flashcard para começar a revisar. Seus dados começam zerados.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setMode('create')} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Criar primeiro flashcard
                </button>
                <button type="button" onClick={() => setAnkiOpen(true)} className="btn-secondary">
                  <Upload className="h-4 w-4" />
                  Importar do Anki
                </button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty">
              <h3 className="font-serif text-lg font-semibold text-ink">
                Nenhum card nesta disciplina
              </h3>
              <p className="text-sm text-muted">Escolha outra disciplina ou limpe o filtro.</p>
              <button
                type="button"
                onClick={() => selectFilter('all')}
                className="btn-secondary mt-3"
              >
                Ver todas as disciplinas
              </button>
            </div>
          ) : (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h3 className="font-serif text-lg font-semibold text-ink">
                Tudo revisado por hoje
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                {filterLabel
                  ? `Não há flashcards pendentes em ${filterLabel}.`
                  : 'Não há flashcards pendentes.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={handleResetToday} className="btn-secondary">
                  <RotateCcw className="h-4 w-4" />
                  {filterLabel
                    ? 'Reagendar esta disciplina para hoje'
                    : 'Reagendar todos para hoje'}{' '}
                  (prática livre)
                </button>
                {filterLabel && (
                  <button
                    type="button"
                    onClick={() => selectFilter('all')}
                    className="btn-ghost"
                  >
                    Ver todas as disciplinas
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'browse' && (
        <>
          {filtered.length === 0 ? (
            <div className="empty">
              <p className="font-serif text-lg font-semibold text-ink">
                {cards.length === 0
                  ? 'Nenhum flashcard criado ainda.'
                  : 'Nenhum card nesta disciplina.'}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {cards.length === 0 ? (
                  <button type="button" onClick={() => setMode('create')} className="btn-primary">
                    <Plus className="h-4 w-4" />
                    Criar flashcard
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => selectFilter('all')}
                    className="btn-secondary"
                  >
                    Ver todas as disciplinas
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filtered.map((card) => (
                <div key={card.id} className="card flex flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <SubjectBadge subject={card.subject} subjects={subjects} />
                      <span className="text-xs tabular-nums text-muted">
                        Próx.: {formatDateBR(card.dueDate, { short: true })}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed font-medium text-ink">{card.front}</p>
                    <p className="mt-2 line-clamp-3 text-sm text-muted">{card.back}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-2">
                    <span className="max-w-[80%] truncate text-xs text-muted">
                      {card.source || 'Sem fonte'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(card.id)}
                      aria-label={`Excluir flashcard: ${card.front.slice(0, 60)}`}
                      className="icon-btn h-8 w-8 hover:text-danger"
                      title="Excluir card"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {mode === 'create' && (
        <form onSubmit={handleCreate} className="card mx-auto max-w-2xl space-y-5 p-5 sm:p-6">
          <div>
            <h2 className="subsection-title">Novo flashcard</h2>
            <p className="mt-0.5 text-sm text-muted">
              Um conceito por card: pergunta objetiva na frente, resposta direta no verso.
            </p>
          </div>
          <div>
            <label htmlFor="flashcard-subject" className="label">
              Disciplina
            </label>
            <select
              id="flashcard-subject"
              value={activeCreateSubject}
              onChange={(e) => setSubject(e.target.value as SubjectId)}
              className="field"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="flashcard-front" className="label">
              Frente (pergunta / estímulo)
            </label>
            <textarea
              id="flashcard-front"
              required
              rows={3}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Ex.: Qual o mecanismo de ação da atropina?"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="flashcard-back" className="label">
              Verso (resposta objetiva)
            </label>
            <textarea
              id="flashcard-back"
              required
              rows={4}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Ex.: Antagonista competitivo reversível de receptores muscarínicos..."
              className="field"
            />
          </div>
          <div>
            <label htmlFor="flashcard-source" className="label">
              Fonte / citação{' '}
              <span className="font-normal text-muted">(opcional, recomendado)</span>
            </label>
            <input
              id="flashcard-source"
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Ex.: Guyton Cap. 9 / Aula 4 Slide 12"
              className="field"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => setMode('review')} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Salvar flashcard
            </button>
          </div>
        </form>
      )}

      {ankiOpen && (
        <AnkiImportDialog
          cards={cards}
          subjects={subjects}
          onApply={handleAnkiApply}
          onClose={() => setAnkiOpen(false)}
        />
      )}
    </div>
  );
}
