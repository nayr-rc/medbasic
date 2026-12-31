import type { Question } from '../../types';
import { SEED_QUESTIONS } from '../seedQuestions.ts';
import { QUESTIONS_ANATOMIA } from './anatomia.ts';
import { QUESTIONS_BIOQUIMICA } from './bioquimica.ts';
import { QUESTIONS_EMBRIOLOGIA } from './embriologia.ts';
import { QUESTIONS_ENAMED } from './enamed.ts';
import { QUESTIONS_ENAMED_PROVAS } from './enamedProvas.ts';
import { QUESTIONS_FARMACOLOGIA } from './farmacologia.ts';
import { QUESTIONS_FISIOLOGIA } from './fisiologia.ts';
import { QUESTIONS_GENETICA } from './genetica.ts';
import { QUESTIONS_HISTOLOGIA } from './histologia.ts';
import { QUESTIONS_IMUNOLOGIA } from './imunologia.ts';
import { QUESTIONS_MICROBIOLOGIA } from './microbiologia.ts';
import { QUESTIONS_PARASITOLOGIA } from './parasitologia.ts';
import { QUESTIONS_PATOLOGIA } from './patologia.ts';
import { QUESTIONS_AULAS_1SEMESTRE_UFRB } from './aulasPrimeiroSemestreUfrb.ts';
import { QUESTIONS_AULAS_FARMACOLOGIA_UFRB } from './aulasFarmacologiaUfrb.ts';
import { QUESTIONS_AULAS_EMBRIOLOGIA_UFRB_1 } from './aulasEmbriologiaUfrb1.ts';
import { QUESTIONS_AULAS_EMBRIOLOGIA_UFRB_2 } from './aulasEmbriologiaUfrb2.ts';
import { QUESTIONS_AULAS_BIOQ_TAMPAO_MEMBRANA_UFRB } from './aulasBioquimicaTampaoMembranaUfrb.ts';
import { QUESTIONS_AULAS_BIOQ_CARBOIDRATOS_UFRB } from './aulasBioquimicaCarboidratosUfrb.ts';
import { QUESTIONS_AULAS_BIOQ_LIPIDIOS_PROTEINAS_UFRB } from './aulasBioquimicaLipidiosProteinasUfrb.ts';

/**
 * Built-in question bank: original didactic MCQs covering the 11 ciclo-básico
 * subjects, questions authored from the student's own class materials,
 * Enamed-style clinical vignettes and official Enamed items (INEP) whose
 * resolution depends on ciclo-básico mechanisms.
 * User-created questions live alongside these in localStorage.
 */
export const BUILT_IN_QUESTIONS: Question[] = [
  ...SEED_QUESTIONS,
  ...QUESTIONS_ANATOMIA,
  ...QUESTIONS_BIOQUIMICA,
  ...QUESTIONS_EMBRIOLOGIA,
  ...QUESTIONS_FARMACOLOGIA,
  ...QUESTIONS_FISIOLOGIA,
  ...QUESTIONS_GENETICA,
  ...QUESTIONS_HISTOLOGIA,
  ...QUESTIONS_IMUNOLOGIA,
  ...QUESTIONS_MICROBIOLOGIA,
  ...QUESTIONS_PARASITOLOGIA,
  ...QUESTIONS_PATOLOGIA,
  ...QUESTIONS_AULAS_1SEMESTRE_UFRB,
  ...QUESTIONS_AULAS_FARMACOLOGIA_UFRB,
  ...QUESTIONS_AULAS_EMBRIOLOGIA_UFRB_1,
  ...QUESTIONS_AULAS_EMBRIOLOGIA_UFRB_2,
  ...QUESTIONS_AULAS_BIOQ_TAMPAO_MEMBRANA_UFRB,
  ...QUESTIONS_AULAS_BIOQ_CARBOIDRATOS_UFRB,
  ...QUESTIONS_AULAS_BIOQ_LIPIDIOS_PROTEINAS_UFRB,
  ...QUESTIONS_ENAMED,
  ...QUESTIONS_ENAMED_PROVAS,
];

/**
 * Built-in questions withdrawn from the bank (e.g. inéditas replaced by the
 * official Enamed item on the same scenario). They are dropped from saved
 * copies on load/sync; orphan attempts are already ignored by the QBank stats.
 */
const RETIRED_BUILT_IN_IDS = new Set([
  'q-enamed-farma-01',
  'q-enamed-farma-03',
  'q-enamed-fisio-01',
  'q-enamed-imuno-04',
]);

/**
 * Sync built-in questions with the shipped bank:
 * - retired built-in IDs are removed from saved copies;
 * - built-in IDs (`q-*` except `q-user-*`) are reserved; stale saved copies are
 *   replaced by the current definition (e.g. fixed stem, source or answer key);
 * - newly shipped built-in questions are appended;
 * - user questions (`q-user-*`) and all attempt history are untouched.
 */
function sameOptional(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

export function mergeBuiltInQuestions(stored: Question[]): Question[] {
  const canonicalById = new Map(BUILT_IN_QUESTIONS.map((q) => [q.id, q]));
  let changed = false;
  const refreshed: Question[] = [];
  for (const saved of stored) {
    if (RETIRED_BUILT_IN_IDS.has(saved.id)) {
      changed = true;
      continue;
    }
    const current = canonicalById.get(saved.id);
    if (!current) {
      refreshed.push(saved);
      continue;
    }
    const upToDate =
      saved.subject === current.subject &&
      saved.difficulty === current.difficulty &&
      saved.stem === current.stem &&
      saved.correctIndex === current.correctIndex &&
      saved.explanation === current.explanation &&
      (saved.source ?? '') === (current.source ?? '') &&
      (saved.topic ?? '') === (current.topic ?? '') &&
      sameOptional(saved.image, current.image) &&
      sameOptional(saved.table, current.table) &&
      sameOptional(saved.references, current.references) &&
      (saved.reviewedBy ?? '') === (current.reviewedBy ?? '') &&
      (saved.reviewedAt ?? '') === (current.reviewedAt ?? '') &&
      saved.options.length === current.options.length &&
      saved.options.every((option, index) => option === current.options[index]);
    if (upToDate) {
      refreshed.push(saved);
      continue;
    }
    changed = true;
    refreshed.push(current);
  }
  const storedIds = new Set(refreshed.map((q) => q.id));
  const missing = BUILT_IN_QUESTIONS.filter((q) => !storedIds.has(q.id));
  return changed || missing.length > 0 ? [...refreshed, ...missing] : stored;
}
