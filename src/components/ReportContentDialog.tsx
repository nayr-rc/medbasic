import { useEffect, useState, type FormEvent } from 'react';
import { Flag, X } from 'lucide-react';
import type {
  ContentReport,
  ReportReason,
  ReportTargetType,
} from '../types';
import {
  REPORT_REASON_LABELS,
  REPORT_REASONS,
  createReport,
} from '../lib/reports';

interface ReportContentDialogProps {
  open: boolean;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  onClose: () => void;
  onSave: (report: ContentReport) => void;
}

export function ReportContentDialog(props: ReportContentDialogProps) {
  if (!props.open) return null;
  // O corpo só monta quando aberto: cada abertura começa com um formulário limpo.
  return <ReportDialogBody {...props} />;
}

function ReportDialogBody({
  targetType,
  targetId,
  targetLabel,
  onClose,
  onSave,
}: ReportContentDialogProps) {
  const [reason, setReason] = useState<ReportReason>('gabarito');
  const [details, setDetails] = useState('');
  const [suggestion, setSuggestion] = useState('');

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const description = details.trim();
    if (!description) return;
    onSave(
      createReport({
        targetType,
        targetId,
        reason,
        details: description,
        suggestion: suggestion.trim() || undefined,
      })
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="card max-h-full w-full max-w-lg overflow-y-auto p-5 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="report-title" className="subsection-title flex items-center gap-2">
              <Flag className="h-4 w-4" />
              Reportar erro
            </h2>
            <p className="mt-1 line-clamp-2 text-sm text-muted">{targetLabel}</p>
          </div>
          <button type="button" onClick={onClose} className="icon-btn h-8 w-8" aria-label="Fechar">
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mt-5 block">
          <span className="label">Tipo de problema</span>
          <select
            value={reason}
            onChange={(event) => setReason(event.target.value as ReportReason)}
            className="field"
          >
            {REPORT_REASONS.map((item) => (
              <option key={item} value={item}>
                {REPORT_REASON_LABELS[item]}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-4 block">
          <span className="label">Descrição</span>
          <textarea
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            className="field min-h-24 resize-y"
            placeholder="Explique o que está incorreto..."
            maxLength={2000}
            required
          />
        </label>

        <label className="mt-4 block">
          <span className="label">Sugestão de correção (opcional)</span>
          <textarea
            value={suggestion}
            onChange={(event) => setSuggestion(event.target.value)}
            className="field min-h-20 resize-y"
            maxLength={2000}
          />
        </label>

        <p className="mt-4 text-xs text-muted">
          O relato fica salvo na sua conta e aparece em Errata e relatos.
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" className="btn-primary">
            Enviar relatório
          </button>
        </div>
      </form>
    </div>
  );
}
