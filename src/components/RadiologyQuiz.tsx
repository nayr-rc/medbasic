import { CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../lib/radiologyQuiz';

export function QuizPanel({
  question,
  answerId,
  hint,
  onAnswer,
  onNext,
  onExit,
}: {
  question: QuizQuestion;
  answerId: string | null;
  hint?: string;
  onAnswer: (id: string) => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const correct = answerId === question.targetId;
  return (
    <section className="card p-5">
      <div className="eyebrow">Prática</div>
      <h2 className="mt-1 font-serif text-lg font-semibold text-ink">Qual é a estrutura destacada?</h2>
      <div className="mt-4 space-y-2">
        {question.options.map((option) => {
          const isTarget = answerId !== null && option.id === question.targetId;
          const isWrong = answerId === option.id && !isTarget;
          return (
            <button
              type="button"
              key={option.id}
              disabled={answerId !== null}
              onClick={() => onAnswer(option.id)}
              className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default ${
                isTarget
                  ? 'border-ok/50 bg-ok-soft font-medium text-ok'
                  : isWrong
                    ? 'border-danger/50 bg-danger-soft font-medium text-danger'
                    : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle'
              }`}
            >
              <span>{option.name}</span>
              {isTarget && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {isWrong && <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-muted" role="status">
        {answerId !== null && (correct ? 'Certo!' : 'Não foi dessa vez.')}
        {answerId !== null && hint ? ` ${hint}` : ''}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {answerId !== null && (
          <button type="button" onClick={onNext} className="btn-primary">
            Próxima pergunta
          </button>
        )}
        <button type="button" onClick={onExit} className="btn-secondary">
          Sair da prática
        </button>
      </div>
    </section>
  );
}
