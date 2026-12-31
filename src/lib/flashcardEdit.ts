import type { Flashcard, FlashcardImage, FlashcardOcclusion, SubjectId } from '../types';

export interface FlashcardEditDraft {
  subject: SubjectId;
  front: string;
  back: string;
  source: string;
  image?: FlashcardImage;
  occlusion?: FlashcardOcclusion;
}

/** ID da mídia usada pelo card (imagem comum ou Image Occlusion), se houver. */
export function getFlashcardMediaId(card: Pick<Flashcard, 'image' | 'occlusion'>): string | null {
  return card.image?.mediaId ?? card.occlusion?.mediaId ?? null;
}

/**
 * Aplica uma edição preservando ID, tags, selo de revisão e todo o estado FSRS.
 * Trocar o tipo do card remove a mídia do tipo anterior; a limpeza do arquivo órfão
 * é feita pela tela depois de salvar.
 */
export function buildEditedFlashcard(existing: Flashcard, draft: FlashcardEditDraft): Flashcard {
  const source = draft.source.trim();
  let image: FlashcardImage | undefined;
  if (draft.image && !draft.occlusion) {
    const caption = draft.image.caption?.trim();
    image = {
      mediaId: draft.image.mediaId,
      alt: draft.image.alt.trim(),
      position: draft.image.position,
      ...(caption ? { caption } : {}),
    };
  }
  const occlusion = !draft.image && draft.occlusion ? draft.occlusion : undefined;

  return {
    id: existing.id,
    subject: draft.subject,
    front: draft.front.trim(),
    back: draft.back.trim(),
    tags: [...(existing.tags ?? [])],
    stability: existing.stability,
    difficulty: existing.difficulty,
    reps: existing.reps,
    lapses: existing.lapses,
    dueDate: existing.dueDate,
    ...(source ? { source } : {}),
    ...(existing.lastReviewed !== undefined ? { lastReviewed: existing.lastReviewed } : {}),
    ...(existing.reviewedBy !== undefined ? { reviewedBy: existing.reviewedBy } : {}),
    ...(existing.reviewedAt !== undefined ? { reviewedAt: existing.reviewedAt } : {}),
    ...(image ? { image } : {}),
    ...(occlusion ? { occlusion } : {}),
  };
}
