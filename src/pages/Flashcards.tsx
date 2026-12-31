import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Eye,
  Pencil,
  Upload,
  Layers,
  X,
} from 'lucide-react';
import type {
  Flashcard,
  FsrsRating,
  OcclusionRegion,
  Subject,
  SubjectId,
} from '../types';
import { isDueToday, previewIntervalLabel, scheduleCard, todayISO } from '../lib/fsrs';
import { formatDateBR } from '../lib/format';
import { ModuleHeader } from '../components/ModuleHeader';
import { SubjectBadge } from '../components/SubjectBadge';
import { AnkiImportDialog } from '../components/AnkiImportDialog';
import { FlashcardMediaView } from '../components/FlashcardMediaView';
import { OcclusionEditor } from '../components/OcclusionEditor';
import { buildEditedFlashcard, getFlashcardMediaId } from '../lib/flashcardEdit';
import {
  collectUsedMediaIds,
  deleteMedia,
  loadMediaBlob,
  saveMediaFile,
  validateImageFile,
} from '../lib/mediaStore';

interface FlashcardsProps {
  userId?: string | null;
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
  userId,
  cards,
  setCards,
  subjects,
  initialSubject,
}: FlashcardsProps) {
  const [filterSubject, setFilterSubject] = useState<'all' | SubjectId>(
    initialSubject ?? 'all'
  );
  const [mode, setMode] = useState<'review' | 'browse' | 'create' | 'edit'>('review');
  const [showAnswer, setShowAnswer] = useState(false);
  const [ankiOpen, setAnkiOpen] = useState(false);

  // Create / edit form
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [existingMediaId, setExistingMediaId] = useState<string | null>(null);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [subject, setSubject] = useState<SubjectId>(subjects[0]?.id ?? 'fisiologia');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [source, setSource] = useState('');
  const [createKind, setCreateKind] = useState<'text' | 'image' | 'occlusion'>('text');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageAlt, setImageAlt] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imagePosition, setImagePosition] = useState<'front' | 'back'>('front');
  const [occlusionRegions, setOcclusionRegions] = useState<OcclusionRegion[]>([]);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [createError, setCreateError] = useState('');
  const [savingCard, setSavingCard] = useState(false);
  const imagePreviewRef = useRef<string | null>(null);
  // Identifica a sessão de edição atual para descartar carregamentos de imagem antigos.
  const editSessionRef = useRef(0);

  useEffect(() => {
    return () => {
      editSessionRef.current += 1;
      if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    };
  }, []);

  const setPreviewUrl = (url: string | null) => {
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    imagePreviewRef.current = url;
    setImagePreviewUrl(url);
  };

  const replaceImagePreview = (file: File | null) => {
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const showExistingMediaPreview = (mediaId: string) => {
    editSessionRef.current += 1;
    const session = editSessionRef.current;
    setPreviewUrl(null);
    setLoadingMedia(true);
    void loadMediaBlob(mediaId, userId)
      .then((blob) => {
        if (editSessionRef.current !== session) return;
        setLoadingMedia(false);
        if (!blob) {
          setCreateError('Não foi possível carregar a imagem atual deste flashcard.');
          return;
        }
        setPreviewUrl(URL.createObjectURL(blob));
      })
      .catch(() => {
        if (editSessionRef.current !== session) return;
        setLoadingMedia(false);
        setCreateError('Não foi possível carregar a imagem atual deste flashcard.');
      });
  };

  const resetForm = (nextSubject: SubjectId = subjects[0]?.id ?? 'fisiologia') => {
    editSessionRef.current += 1;
    setEditingCardId(null);
    setExistingMediaId(null);
    setLoadingMedia(false);
    setSubject(nextSubject);
    setFront('');
    setBack('');
    setSource('');
    setCreateKind('text');
    setImageFile(null);
    replaceImagePreview(null);
    setImageAlt('');
    setImageCaption('');
    setImagePosition('front');
    setOcclusionRegions([]);
    setCreateError('');
  };

  const openCreate = () => {
    resetForm();
    setMode('create');
  };

  const startEdit = (card: Flashcard) => {
    const mediaId = getFlashcardMediaId(card);
    setEditingCardId(card.id);
    setExistingMediaId(mediaId);
    setLoadingMedia(false);
    setSubject(card.subject);
    setFront(card.front);
    setBack(card.back);
    setSource(card.source ?? '');
    setCreateKind(card.occlusion ? 'occlusion' : card.image ? 'image' : 'text');
    setImageFile(null);
    setImageAlt(card.occlusion?.alt ?? card.image?.alt ?? '');
    setImageCaption(card.image?.caption ?? '');
    setImagePosition(card.image?.position ?? 'front');
    setOcclusionRegions(
      card.occlusion ? card.occlusion.hidden.map((region) => ({ ...region })) : []
    );
    setCreateError('');
    setSavingCard(false);
    setMode('edit');
    if (mediaId) showExistingMediaPreview(mediaId);
    else replaceImagePreview(null);
  };

  const editingCard = editingCardId
    ? (cards.find((card) => card.id === editingCardId) ?? null)
    : null;
  const isEditing = mode === 'edit';
  const hasMediaSource = Boolean(imageFile || (isEditing && existingMediaId));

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

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    // Invalida qualquer carregamento assíncrono da mídia atual que ainda esteja pendente.
    editSessionRef.current += 1;
    setLoadingMedia(false);
    setCreateError('');
    if (file) {
      const error = validateImageFile(file);
      if (error) {
        setImageFile(null);
        event.target.value = '';
        if (isEditing && existingMediaId) showExistingMediaPreview(existingMediaId);
        else replaceImagePreview(null);
        setCreateError(error);
        return;
      }
    }
    setImageFile(file);
    if (file) {
      replaceImagePreview(file);
      setOcclusionRegions([]);
      setImageAlt(file.name.replace(/\.[^.]+$/, ''));
      setImageCaption('');
    } else if (isEditing && existingMediaId) {
      showExistingMediaPreview(existingMediaId);
    } else {
      replaceImagePreview(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim() || !activeCreateSubject) return;
    if (isEditing && !editingCard) {
      setCreateError('Este flashcard não existe mais.');
      return;
    }
    if (createKind !== 'text' && !hasMediaSource) {
      setCreateError('Selecione uma imagem para este flashcard.');
      return;
    }
    if (createKind !== 'text' && !imageAlt.trim()) {
      setCreateError('Preencha uma descrição para a imagem.');
      return;
    }
    if (createKind === 'occlusion' && occlusionRegions.length === 0) {
      setCreateError('Marque pelo menos uma região para ocultar.');
      return;
    }

    setSavingCard(true);
    setCreateError('');
    try {
      let mediaId: string | null =
        createKind !== 'text' ? (imageFile ? null : existingMediaId) : null;
      if (createKind !== 'text' && imageFile) {
        const saved = await saveMediaFile(imageFile, { userId });
        mediaId = saved.mediaId;
      }

      let image: Flashcard['image'];
      let occlusion: Flashcard['occlusion'];
      if (createKind === 'image' && mediaId) {
        image = {
          mediaId,
          alt: imageAlt.trim(),
          position: imagePosition,
          ...(imageCaption.trim() ? { caption: imageCaption.trim() } : {}),
        };
      } else if (createKind === 'occlusion' && mediaId) {
        occlusion = {
          mediaId,
          alt: imageAlt.trim(),
          hidden: occlusionRegions,
        };
      }

      if (editingCard) {
        const updated = buildEditedFlashcard(editingCard, {
          subject: activeCreateSubject,
          front,
          back,
          source,
          image,
          occlusion,
        });
        setCards((prev) => prev.map((card) => (card.id === updated.id ? updated : card)));
        const previousMediaId = getFlashcardMediaId(editingCard);
        if (previousMediaId && previousMediaId !== mediaId) {
          const usedByAnotherCard = cards.some(
            (card) =>
              card.id !== editingCard.id && getFlashcardMediaId(card) === previousMediaId
          );
          if (!usedByAnotherCard) void deleteMedia(previousMediaId, userId);
        }
        resetForm();
        setMode('browse');
        return;
      }

      const newCard: Flashcard = {
        id: createCardId(),
        subject: activeCreateSubject,
        front: front.trim(),
        back: back.trim(),
        source: source.trim() || undefined,
        tags: [],
        ...(image ? { image } : {}),
        ...(occlusion ? { occlusion } : {}),
        stability: 1,
        difficulty: 5,
        reps: 0,
        lapses: 0,
        dueDate: todayISO(),
      };
      setCards((prev) => [newCard, ...prev]);
      resetForm(activeCreateSubject);
      setMode('review');
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : 'Não foi possível salvar o flashcard.'
      );
    } finally {
      setSavingCard(false);
    }
  };

  const handleDelete = (id: string) => {
    if (!confirm('Excluir este flashcard? Essa ação não pode ser desfeita.')) return;
    const remaining = cards.filter((c) => c.id !== id);
    const removed = cards.find((c) => c.id === id);
    setCards(remaining);
    const mediaId = removed ? getFlashcardMediaId(removed) : null;
    if (mediaId && !collectUsedMediaIds(remaining).has(mediaId)) {
      void deleteMedia(mediaId, userId);
    }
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
        title="Flashcards"
        description="Revise um pouco por dia: cada card volta na hora em que você está quase esquecendo."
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
              onClick={openCreate}
              aria-pressed={mode === 'create'}
              className="btn-secondary"
            >
              <Plus className="h-4 w-4" />
              Novo card
            </button>
          </>
        }
      />

      {/* Filtrar só faz sentido quando há cards */}
      {cards.length > 0 && (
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
      )}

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
                <div className="w-full">
                  {currentCard.occlusion && (
                    <FlashcardMediaView
                      mediaId={currentCard.occlusion.mediaId}
                      alt={currentCard.occlusion.alt}
                      regions={currentCard.occlusion.hidden}
                      revealRegions={showAnswer}
                      userId={userId}
                    />
                  )}
                  {currentCard.image?.position === 'front' && (
                    <FlashcardMediaView
                      mediaId={currentCard.image.mediaId}
                      alt={currentCard.image.alt}
                      caption={currentCard.image.caption}
                      userId={userId}
                    />
                  )}
                  <p className="text-xl leading-snug font-medium text-ink sm:text-2xl">
                    {currentCard.front}
                  </p>
                </div>
              </div>

              {showAnswer ? (
                <>
                  <div className="my-6 border-t border-line" />
                  <div className="leading-relaxed text-ink">
                    {currentCard.back}
                    {currentCard.image?.position === 'back' && (
                      <FlashcardMediaView
                        mediaId={currentCard.image.mediaId}
                        alt={currentCard.image.alt}
                        caption={currentCard.image.caption}
                        userId={userId}
                      />
                    )}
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
              <h3 className="text-lg font-semibold text-ink">
                Nenhum flashcard ainda
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                Crie seu primeiro flashcard para começar a revisar. Seus dados começam zerados.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={openCreate} className="btn-primary">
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
              <h3 className="text-lg font-semibold text-ink">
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
              <h3 className="text-lg font-semibold text-ink">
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
              <p className="text-lg font-semibold text-ink">
                {cards.length === 0
                  ? 'Nenhum flashcard criado ainda.'
                  : 'Nenhum card nesta disciplina.'}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {cards.length === 0 ? (
                  <button type="button" onClick={openCreate} className="btn-primary">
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
                    {card.occlusion && (
                      <FlashcardMediaView
                        mediaId={card.occlusion.mediaId}
                        alt={card.occlusion.alt}
                        regions={card.occlusion.hidden}
                        userId={userId}
                      />
                    )}
                    {card.image && (
                      <FlashcardMediaView
                        mediaId={card.image.mediaId}
                        alt={card.image.alt}
                        caption={card.image.caption}
                        userId={userId}
                      />
                    )}
                    <p className="text-sm leading-relaxed font-medium text-ink">{card.front}</p>
                    <p className="mt-2 line-clamp-3 text-sm text-muted">{card.back}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-2">
                    <span className="min-w-0 flex-1 truncate text-xs text-muted">
                      {card.source || 'Sem fonte'}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(card)}
                        aria-label={`Editar flashcard: ${card.front.slice(0, 60)}`}
                        className="icon-btn h-8 w-8"
                        title="Editar card"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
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
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {(mode === 'create' || mode === 'edit') && (
        <form onSubmit={handleSave} className="card mx-auto max-w-2xl space-y-5 p-5 sm:p-6">
          <div>
            <h2 className="subsection-title">
              {isEditing ? 'Editar flashcard' : 'Novo flashcard'}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {isEditing
                ? 'As alterações preservam o progresso de revisão (FSRS) deste card.'
                : 'Um conceito por card: pergunta objetiva na frente, resposta direta no verso.'}
            </p>
          </div>
          <div>
            <label htmlFor="flashcard-kind" className="label">
              Tipo de card
            </label>
            <select
              id="flashcard-kind"
              value={createKind}
              onChange={(event) =>
                setCreateKind(event.target.value as 'text' | 'image' | 'occlusion')
              }
              className="field"
            >
              <option value="text">Texto</option>
              <option value="image">Imagem na frente ou no verso</option>
              <option value="occlusion">Image Occlusion</option>
            </select>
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
          {createKind !== 'text' && (
            <div className="space-y-4 rounded-lg border border-line bg-paper p-4">
              <div>
                <label htmlFor="flashcard-image" className="label">
                  Imagem (JPG, PNG, WebP ou GIF; até 5 MB)
                </label>
                <input
                  id="flashcard-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="field"
                />
                {isEditing && existingMediaId && (
                  <p className="mt-1.5 text-xs text-muted">
                    {imageFile
                      ? 'A nova imagem substituirá a atual ao salvar.'
                      : 'Mantendo a imagem atual. Escolha um arquivo apenas para trocá-la; para remover, mude o tipo para Texto.'}
                  </p>
                )}
              </div>
              {hasMediaSource && (
                <>
                  <div>
                    <label htmlFor="flashcard-image-alt" className="label">
                      Descrição acessível da imagem
                    </label>
                    <input
                      id="flashcard-image-alt"
                      value={imageAlt}
                      onChange={(event) => setImageAlt(event.target.value)}
                      maxLength={300}
                      required
                      className="field"
                      placeholder="Descreva o que a imagem mostra"
                    />
                  </div>
                  {createKind === 'image' && (
                    <>
                      <div>
                        <label htmlFor="flashcard-image-position" className="label">
                          Exibir imagem em
                        </label>
                        <select
                          id="flashcard-image-position"
                          value={imagePosition}
                          onChange={(event) =>
                            setImagePosition(event.target.value as 'front' | 'back')
                          }
                          className="field"
                        >
                          <option value="front">Frente</option>
                          <option value="back">Verso</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="flashcard-image-caption" className="label">
                          Legenda (opcional)
                        </label>
                        <input
                          id="flashcard-image-caption"
                          value={imageCaption}
                          onChange={(event) => setImageCaption(event.target.value)}
                          maxLength={300}
                          className="field"
                        />
                      </div>
                    </>
                  )}
                  {loadingMedia && (
                    <p role="status" className="text-sm text-muted">
                      Carregando imagem atual…
                    </p>
                  )}
                  {!loadingMedia && !imagePreviewUrl && isEditing && existingMediaId && (
                    <p className="text-sm text-muted">
                      Não foi possível exibir a imagem atual. Você ainda pode salvar mantendo-a ou
                      escolher outro arquivo.
                    </p>
                  )}
                  {imagePreviewUrl && createKind === 'image' && (
                    <img
                      src={imagePreviewUrl}
                      alt={imageAlt || 'Prévia da imagem selecionada'}
                      className="mx-auto max-h-72 max-w-full rounded-lg object-contain"
                    />
                  )}
                  {imagePreviewUrl && createKind === 'occlusion' && (
                    <>
                      <OcclusionEditor
                        src={imagePreviewUrl}
                        regions={occlusionRegions}
                        onChange={setOcclusionRegions}
                      />
                      {occlusionRegions.length > 0 && (
                        <div className="space-y-2">
                          <p className="label">Rótulos das regiões (opcionais)</p>
                          {occlusionRegions.map((region, index) => (
                            <div key={region.id} className="flex items-center gap-2">
                              <input
                                aria-label={`Rótulo da região ${index + 1}`}
                                value={region.label ?? ''}
                                onChange={(event) =>
                                  setOcclusionRegions((current) =>
                                    current.map((item) =>
                                      item.id === region.id
                                        ? { ...item, label: event.target.value }
                                        : item
                                    )
                                  )
                                }
                                maxLength={100}
                                placeholder={`Região ${index + 1}`}
                                className="field"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setOcclusionRegions((current) =>
                                    current.filter((item) => item.id !== region.id)
                                  )
                                }
                                className="icon-btn h-9 w-9 shrink-0 hover:text-danger"
                                aria-label={`Remover região ${index + 1}`}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            {createError && (
              <p role="alert" className="mr-auto self-center text-sm text-danger">
                {createError}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                const nextMode = isEditing ? 'browse' : 'review';
                resetForm();
                setMode(nextMode);
              }}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={savingCard} className="btn-primary">
              {savingCard
                ? 'Salvando…'
                : isEditing
                  ? 'Salvar alterações'
                  : 'Salvar flashcard'}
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
