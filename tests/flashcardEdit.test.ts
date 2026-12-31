import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildEditedFlashcard, getFlashcardMediaId } from '../src/lib/flashcardEdit.ts';
import { isValidPersisted } from '../src/lib/storage.ts';
import type { Flashcard } from '../src/types/index.ts';

const baseCard = (overrides: Partial<Flashcard> = {}): Flashcard => ({
  id: 'fc-1',
  subject: 'fisiologia',
  front: 'Pergunta antiga',
  back: 'Resposta antiga',
  source: 'Guyton cap. 9',
  tags: ['cardiovascular', 'prova'],
  stability: 12.5,
  difficulty: 6.2,
  reps: 7,
  lapses: 2,
  dueDate: '2027-01-15',
  lastReviewed: '2026-12-20T10:00:00.000Z',
  reviewedBy: 'Revisor',
  reviewedAt: '2026-12-01',
  ...overrides,
});

const imageCard = (overrides: Partial<Flashcard> = {}): Flashcard =>
  baseCard({
    image: {
      mediaId: 'media-old',
      alt: 'Imagem antiga',
      position: 'back',
      caption: 'Legenda antiga',
    },
    ...overrides,
  });

const occlusionCard = (overrides: Partial<Flashcard> = {}): Flashcard =>
  baseCard({
    occlusion: {
      mediaId: 'media-occ',
      alt: 'Esquema',
      hidden: [{ id: 'r1', x: 0.1, y: 0.2, width: 0.3, height: 0.4, label: 'Nervo' }],
    },
    ...overrides,
  });

test('getFlashcardMediaId lê imagem, oclusão ou nenhuma mídia', () => {
  assert.equal(getFlashcardMediaId(baseCard()), null);
  assert.equal(getFlashcardMediaId(imageCard()), 'media-old');
  assert.equal(getFlashcardMediaId(occlusionCard()), 'media-occ');
});

test('edição de card de texto preserva ID, FSRS, tags e campos editoriais', () => {
  const existing = baseCard();
  const updated = buildEditedFlashcard(existing, {
    subject: 'cardiologia',
    front: '  Nova frente  ',
    back: '\nNovo verso\n',
    source: '  Harrison cap. 2 ',
  });

  assert.equal(updated.id, 'fc-1');
  assert.equal(updated.subject, 'cardiologia');
  assert.equal(updated.front, 'Nova frente');
  assert.equal(updated.back, 'Novo verso');
  assert.equal(updated.source, 'Harrison cap. 2');
  assert.equal(updated.stability, 12.5);
  assert.equal(updated.difficulty, 6.2);
  assert.equal(updated.reps, 7);
  assert.equal(updated.lapses, 2);
  assert.equal(updated.dueDate, '2027-01-15');
  assert.equal(updated.lastReviewed, '2026-12-20T10:00:00.000Z');
  assert.equal(updated.reviewedBy, 'Revisor');
  assert.equal(updated.reviewedAt, '2026-12-01');
  assert.deepEqual(updated.tags, ['cardiovascular', 'prova']);
  // Tags são copiadas: editar o card não altera o objeto original.
  assert.notEqual(updated.tags, existing.tags);

  // O card original permanece intacto.
  assert.equal(existing.front, 'Pergunta antiga');
  assert.equal(existing.subject, 'fisiologia');
});

test('edição limpa fonte vazia e preserva a mídia quando o rascunho a repete', () => {
  const existing = imageCard();
  const updated = buildEditedFlashcard(existing, {
    subject: existing.subject,
    front: 'Frente',
    back: 'Verso',
    source: '   ',
    image: {
      mediaId: 'media-old',
      alt: '  Descrição nova  ',
      position: 'front',
      caption: '  Nova legenda  ',
    },
  });

  assert.equal('source' in updated, false);
  assert.deepEqual(updated.image, {
    mediaId: 'media-old',
    alt: 'Descrição nova',
    position: 'front',
    caption: 'Nova legenda',
  });
  assert.equal(updated.occlusion, undefined);
  assert.equal(isValidPersisted('flashcards', [updated]), true);
});

test('legenda em branco é removida e imagem substituída usa o novo mediaId', () => {
  const updated = buildEditedFlashcard(imageCard(), {
    subject: 'fisiologia',
    front: 'Frente',
    back: 'Verso',
    source: 'Fonte',
    image: {
      mediaId: 'media-new',
      alt: 'Outra imagem',
      position: 'back',
      caption: '   ',
    },
  });
  assert.deepEqual(updated.image, {
    mediaId: 'media-new',
    alt: 'Outra imagem',
    position: 'back',
  });
  assert.equal('caption' in (updated.image ?? {}), false);
});

test('trocar imagem por oclusão remove a imagem antiga e preserva as regiões', () => {
  const hidden = [{ id: 'r1', x: 0.25, y: 0.25, width: 0.2, height: 0.2, label: 'Artéria' }];
  const updated = buildEditedFlashcard(imageCard(), {
    subject: 'anatomia',
    front: 'Frente',
    back: 'Verso',
    source: '',
    occlusion: { mediaId: 'media-occ-new', alt: 'Corte', hidden },
  });

  assert.equal(updated.image, undefined);
  assert.deepEqual(updated.occlusion, { mediaId: 'media-occ-new', alt: 'Corte', hidden });
  assert.equal(isValidPersisted('flashcards', [updated]), true);
});

test('trocar oclusão por imagem comum remove a oclusão', () => {
  const updated = buildEditedFlashcard(occlusionCard(), {
    subject: 'anatomia',
    front: 'Frente',
    back: 'Verso',
    source: 'Atlas',
    image: { mediaId: 'media-occ', alt: 'Mesma imagem', position: 'front' },
  });

  assert.equal(updated.occlusion, undefined);
  assert.deepEqual(updated.image, {
    mediaId: 'media-occ',
    alt: 'Mesma imagem',
    position: 'front',
  });
  assert.equal(isValidPersisted('flashcards', [updated]), true);
});

test('trocar para texto remove imagem e oclusão do card', () => {
  const fromImage = buildEditedFlashcard(imageCard(), {
    subject: 'fisiologia',
    front: 'Frente',
    back: 'Verso',
    source: 'Fonte',
  });
  const fromOcclusion = buildEditedFlashcard(occlusionCard(), {
    subject: 'fisiologia',
    front: 'Frente',
    back: 'Verso',
    source: 'Fonte',
  });

  for (const updated of [fromImage, fromOcclusion]) {
    assert.equal(updated.image, undefined);
    assert.equal(updated.occlusion, undefined);
    assert.equal(getFlashcardMediaId(updated), null);
    assert.equal(isValidPersisted('flashcards', [updated]), true);
  }
});
