import type { ContentReport, ReportReason, ReportTargetType } from '../types';

/** Motivos aceitos no formulário "Reportar erro". */
export const REPORT_REASONS: readonly ReportReason[] = [
  'gabarito',
  'enunciado',
  'alternativas',
  'explicacao',
  'imagem',
  'referencia',
  'outro',
] as const;

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  gabarito: 'Gabarito incorreto',
  enunciado: 'Enunciado com erro ou ambíguo',
  alternativas: 'Problema nas alternativas',
  explicacao: 'Comentário / explicação',
  imagem: 'Imagem ou tabela',
  referencia: 'Fonte ou referência bibliográfica',
  outro: 'Outro',
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  question: 'Questão',
  flashcard: 'Flashcard',
};

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
  suggestion?: string;
}

function newReportId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `report-${crypto.randomUUID()}`;
  }
  return `report-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Cria um relato normalizado, pronto para salvar em `reports`. */
export function createReport(
  input: ReportInput,
  options?: { id?: string; now?: Date }
): ContentReport {
  const suggestion = input.suggestion?.trim();
  return {
    id: options?.id ?? newReportId(),
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details.trim(),
    ...(suggestion ? { suggestion } : {}),
    createdAt: (options?.now ?? new Date()).toISOString(),
  };
}

export function isReportReason(value: string): value is ReportReason {
  return (REPORT_REASONS as readonly string[]).includes(value);
}

/** Rótulo curto para listar relatos na errata. */
export function describeReport(report: ContentReport): string {
  return `${REPORT_TARGET_LABELS[report.targetType]} · ${REPORT_REASON_LABELS[report.reason]}`;
}
