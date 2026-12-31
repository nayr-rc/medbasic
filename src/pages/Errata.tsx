import { Flag, History, MessageSquareWarning, Trash2 } from 'lucide-react';
import type { ContentReport, Flashcard, Question } from '../types';
import { CONTENT_CHANGELOG, CHANGELOG_KIND_LABELS } from '../data/changelog';
import { describeReport } from '../lib/reports';
import { formatDateBR } from '../lib/format';
import { ModuleHeader } from '../components/ModuleHeader';

interface ErrataProps {
  reports: ContentReport[];
  flashcards: Flashcard[];
  questions: Question[];
  onDeleteReport?: (reportId: string) => void;
}

function formatReportDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : date.toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });
}

export function Errata({ reports, flashcards, questions, onDeleteReport }: ErrataProps) {
  const sortedReports = [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const targetLabel = (report: ContentReport): string => {
    if (report.targetType === 'question') {
      return questions.find((question) => question.id === report.targetId)?.stem ?? report.targetId;
    }
    return flashcards.find((card) => card.id === report.targetId)?.front ?? report.targetId;
  };

  return (
    <div>
      <ModuleHeader
        title="Errata e relatos"
        description="Acompanhe as atualizações editoriais e consulte os erros que você relatou."
      />

      <section aria-labelledby="errata-changelog-title" className="mb-8">
        <h2 id="errata-changelog-title" className="subsection-title mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-accent" />
          Atualizações do conteúdo
        </h2>
        <div className="space-y-3">
          {CONTENT_CHANGELOG.map((entry) => (
            <article key={entry.id} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-solid">
                  {CHANGELOG_KIND_LABELS[entry.kind]}
                </span>
                <time dateTime={entry.date} className="text-xs text-muted">
                  {formatDateBR(entry.date)}
                </time>
              </div>
              <h3 className="mt-2 font-semibold text-ink">{entry.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{entry.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="errata-reports-title">
        <h2 id="errata-reports-title" className="subsection-title mb-3 flex items-center gap-2">
          <Flag className="h-4 w-4 text-accent" />
          Seus relatos ({sortedReports.length})
        </h2>
        {sortedReports.length > 0 ? (
          <div className="space-y-3">
            {sortedReports.map((report) => (
              <article key={report.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <MessageSquareWarning className="h-3.5 w-3.5 text-warn" />
                    {describeReport(report)}
                  </span>
                  <div className="flex items-center gap-2">
                    <time dateTime={report.createdAt} className="text-xs text-muted">
                      {formatReportDate(report.createdAt)}
                    </time>
                    {onDeleteReport && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Excluir este relato? Essa ação não pode ser desfeita.')) {
                            onDeleteReport(report.id);
                          }
                        }}
                        className="icon-btn h-8 w-8 hover:text-danger"
                        aria-label={`Excluir relato sobre ${targetLabel(report).slice(0, 50)}`}
                        title="Excluir relato"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 line-clamp-3 text-sm font-medium text-ink">{targetLabel(report)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                  {report.details}
                </p>
                {report.suggestion && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
                    <span className="font-medium text-ink">Sugestão:</span> {report.suggestion}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <span className="empty-icon" aria-hidden="true">
              <Flag className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-semibold text-ink">Você ainda não enviou relatos</h3>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Use “Reportar erro” em uma questão ou flashcard para registrar uma correção.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
