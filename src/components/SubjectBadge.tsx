import { getSubject } from '../data/subjects';
import type { Subject, SubjectId } from '../types';

/**
 * Disciplina como marcador discreto: ponto na cor da matéria + nome em tinta neutra.
 * (Substitui os chips coloridos em arco-íris.)
 */
export function SubjectBadge({
  subject,
  subjects,
}: {
  subject: SubjectId;
  subjects?: readonly Subject[];
}) {
  const s = getSubject(subject, subjects);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: s.accentHex }}
      />
      {s.name}
    </span>
  );
}
