import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Check, Pencil, Plus, Settings2, Trash2, X } from 'lucide-react';
import { DEFAULT_SUBJECTS } from '../data/subjects';
import type { Subject, SubjectId } from '../types';

export interface SubjectManagementProps {
  subjects: Subject[];
  setSubjects: Dispatch<SetStateAction<Subject[]>>;
  subjectContentCounts: Record<SubjectId, number>;
  onDeleteSubject: (
    subjectId: SubjectId,
    keepContents: boolean,
    destinationSubjectId: SubjectId | null
  ) => void;
}

function shortName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 7)
    .toLocaleUpperCase('pt-BR');
}

function createSubjectId(): SubjectId {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `custom-${id}`;
}

export function SubjectManager({
  subjects,
  setSubjects,
  subjectContentCounts,
  onDeleteSubject,
}: SubjectManagementProps) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<SubjectId | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
  const [keepContents, setKeepContents] = useState(true);
  const [destinationSubjectId, setDestinationSubjectId] = useState<SubjectId>('');
  const [error, setError] = useState('');

  const isBuiltIn = (id: SubjectId) => DEFAULT_SUBJECTS.some((subject) => subject.id === id);
  const hasDuplicateName = (name: string, excludedId?: SubjectId) =>
    subjects.some(
      (subject) =>
        subject.id !== excludedId &&
        subject.name.trim().toLocaleLowerCase('pt-BR') === name.trim().toLocaleLowerCase('pt-BR')
    );

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) {
      setError('Digite o nome da matéria.');
      return;
    }
    if (hasDuplicateName(name)) {
      setError('Já existe uma matéria com esse nome.');
      return;
    }
    setSubjects((current) => [
      ...current,
      {
        id: createSubjectId(),
        name,
        short: shortName(name),
        color: 'bg-slate-100 text-slate-800 dark:bg-slate-950/60 dark:text-slate-300',
        accentHex: '#64748b',
      },
    ]);
    setNewName('');
    setError('');
  };

  const beginEdit = (subject: Subject) => {
    setEditingId(subject.id);
    setEditName(subject.name);
    setError('');
  };

  const saveEdit = (subject: Subject) => {
    const name = editName.trim();
    if (!name) {
      setError('O nome da matéria não pode ficar vazio.');
      return;
    }
    if (hasDuplicateName(name, subject.id)) {
      setError('Já existe uma matéria com esse nome.');
      return;
    }
    setSubjects((current) =>
      current.map((item) =>
        item.id === subject.id ? { ...item, name, short: shortName(name) } : item
      )
    );
    setEditingId(null);
    setError('');
  };

  const beginDelete = (subject: Subject) => {
    setDeletingSubject(subject);
    setKeepContents(true);
    setDestinationSubjectId(subjects.find((item) => item.id !== subject.id)?.id ?? '');
    setError('');
  };

  const confirmDelete = () => {
    if (!deletingSubject) return;
    const count = subjectContentCounts[deletingSubject.id] ?? 0;
    const hasDestination = subjects.some(
      (subject) => subject.id === destinationSubjectId && subject.id !== deletingSubject.id
    );
    if (keepContents && count > 0 && !hasDestination) {
      setError('Escolha a matéria que receberá os conteúdos.');
      return;
    }

    onDeleteSubject(
      deletingSubject.id,
      keepContents,
      keepContents ? destinationSubjectId : null
    );
    setSubjects((current) => current.filter((subject) => subject.id !== deletingSubject.id));
    setDeletingSubject(null);
    setError('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError('');
        }}
        aria-haspopup="dialog"
        className="btn-secondary"
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        Matérias
      </button>

      {open && !deletingSubject && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="subject-manager-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-line bg-surface p-5 shadow-xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="subject-manager-title"
                  className="font-serif text-xl font-semibold text-ink"
                >
                  Gerenciar matérias
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  As alterações aparecem nos filtros e formulários dos módulos de estudo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar gerenciamento de matérias"
                className="icon-btn h-8 w-8"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mb-5 flex gap-2">
              <input
                aria-label="Nome da nova matéria"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                maxLength={48}
                placeholder="Nova matéria"
                className="field min-w-0 flex-1"
              />
              <button type="submit" className="btn-primary shrink-0">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Adicionar
              </button>
            </form>

            <ul className="divide-y divide-line border-y border-line">
              {subjects.map((subject) => (
                <li key={subject.id} className="flex items-center gap-1.5 py-2">
                  {editingId === subject.id ? (
                    <>
                      <input
                        aria-label={`Editar matéria ${subject.name}`}
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        maxLength={48}
                        className="field min-w-0 flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => saveEdit(subject)}
                        aria-label={`Salvar matéria ${subject.name}`}
                        className="icon-btn text-accent hover:text-accent"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setError('');
                        }}
                        aria-label={`Cancelar edição de ${subject.name}`}
                        className="icon-btn"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        className="ml-1 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: subject.accentHex }}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {subject.name}
                      </span>
                      {isBuiltIn(subject.id) && (
                        <span className="text-xs text-muted">Padrão</span>
                      )}
                      <button
                        type="button"
                        onClick={() => beginEdit(subject)}
                        aria-label={`Renomear matéria ${subject.name}`}
                        className="icon-btn h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {!isBuiltIn(subject.id) && (
                        <button
                          type="button"
                          onClick={() => beginDelete(subject)}
                          aria-label={`Excluir matéria ${subject.name}`}
                          className="icon-btn h-8 w-8 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>

            {error && !deletingSubject && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {error}
              </p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Matérias padrão não podem ser excluídas porque organizam o conteúdo integrado.
            </p>
          </section>
        </div>
      )}

      {deletingSubject && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-subject-title"
            className="w-full max-w-lg rounded-lg border border-line bg-surface p-5 shadow-xl sm:p-6"
          >
            <h2
              id="delete-subject-title"
              className="font-serif text-xl font-semibold text-ink"
            >
              Excluir “{deletingSubject.name}”?
            </h2>
            {(subjectContentCounts[deletingSubject.id] ?? 0) > 0 ? (
              <div className="mt-3 space-y-3 text-sm text-ink">
                <p className="leading-relaxed text-muted">
                  Há {subjectContentCounts[deletingSubject.id]}{' '}
                  {subjectContentCounts[deletingSubject.id] === 1
                    ? 'item vinculado'
                    : 'itens vinculados'}
                  . Escolha se quer mantê-los ou apagá-los.
                </p>
                <label className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="keep-subject-content"
                    checked={keepContents}
                    onChange={() => setKeepContents(true)}
                    className="mt-1 accent-accent-solid"
                  />
                  <span>Manter os conteúdos e transferi-los para outra matéria</span>
                </label>
                {keepContents && (
                  <label className="block pl-6">
                    <span className="label">Matéria de destino</span>
                    <select
                      aria-label="Matéria de destino"
                      value={destinationSubjectId}
                      onChange={(event) => setDestinationSubjectId(event.target.value)}
                      className="field"
                    >
                      {subjects
                        .filter((subject) => subject.id !== deletingSubject.id)
                        .map((subject) => (
                          <option key={subject.id} value={subject.id}>
                            {subject.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <label className="flex items-start gap-2.5 text-danger">
                  <input
                    type="radio"
                    name="keep-subject-content"
                    checked={!keepContents}
                    onChange={() => setKeepContents(false)}
                    className="mt-1 accent-accent-solid"
                  />
                  <span className="leading-relaxed">
                    Não manter: apagar permanentemente flashcards, questões, histórico de respostas,
                    notas, pastas, provas e registros de foco associados.
                  </span>
                </label>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Não há conteúdos vinculados a esta matéria.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => {
                  setDeletingSubject(null);
                  setError('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className={keepContents ? 'btn-primary' : 'btn-danger'}
              >
                {(subjectContentCounts[deletingSubject.id] ?? 0) === 0
                  ? 'Excluir matéria'
                  : keepContents
                    ? 'Transferir e excluir'
                    : 'Excluir matéria e conteúdo'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
