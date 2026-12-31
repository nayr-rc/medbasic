import type { AgendaCategory, AgendaItem } from '../types';

/**
 * Exportação da Agenda acadêmica em iCalendar (RFC 5545).
 * Tudo é gerado no navegador; nada é enviado a servidores.
 */

const CATEGORY_LABELS: Record<AgendaCategory, string> = {
  atividade: 'Atividade',
  prova: 'Prova',
  trabalho: 'Trabalho',
  outro: 'Outro',
};

const DAY_REMINDERS = [3, 2, 1] as const;

const PRODID = '-//MedBasic Hub//Agenda Academica//PT-BR';

/** Escapa texto para propriedades TEXT do iCalendar (RFC 5545, seção 3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Dobra uma linha de conteúdo em 75 octetos (UTF-8), com continuação iniciada por espaço.
 * Nunca divide um caractere multibyte.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    const limit = chunks.length === 0 ? 75 : 74;
    if (current.length > 0 && currentBytes + charBytes > limit) {
      chunks.push(current);
      current = '';
      currentBytes = 0;
    }
    current += char;
    currentBytes += charBytes;
  }
  chunks.push(current);
  return chunks.join('\r\n ');
}

/** Formata uma data em UTC no padrão `YYYYMMDDTHHMMSSZ`. */
export function formatIcsUtc(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function reminderDate(startsAt: Date, daysBefore: number): Date {
  const reminder = new Date(startsAt);
  reminder.setDate(reminder.getDate() - daysBefore);
  reminder.setHours(9, 0, 0, 0);
  return reminder;
}

function alarmLines(description: string, trigger: string): string[] {
  return [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(description)}`,
    trigger,
    'END:VALARM',
  ];
}

export interface AgendaIcsOptions {
  /** Instante usado em DTSTAMP (padrão: agora). */
  now?: Date;
  /** Nome do calendário exibido no app de calendário. */
  calendarName?: string;
}

/** Gera o arquivo .ics com os compromissos (ordenados por data) e seus lembretes. */
export function buildAgendaIcs(items: readonly AgendaItem[], options: AgendaIcsOptions = {}): string {
  const now = options.now ?? new Date();
  const dtstamp = formatIcsUtc(now);
  const sorted = items
    .map((item) => ({ item, startsAt: new Date(item.startsAt) }))
    .filter(({ startsAt }) => !Number.isNaN(startsAt.getTime()))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    `PRODID:${PRODID}`,
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(options.calendarName ?? 'Agenda acadêmica — MedBasic Hub')}`,
  ];

  for (const { item, startsAt } of sorted) {
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
    const categoryLabel = CATEGORY_LABELS[item.category] ?? item.category;
    const summary = item.title.trim() || 'Compromisso';
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${escapeIcsText(item.id)}@medbasic-hub`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART:${formatIcsUtc(startsAt)}`);
    lines.push(`DTEND:${formatIcsUtc(endsAt)}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`CATEGORIES:${escapeIcsText(categoryLabel)}`);
    if (item.details.trim()) {
      lines.push(`DESCRIPTION:${escapeIcsText(item.details.trim())}`);
    }
    for (const days of DAY_REMINDERS) {
      lines.push(
        ...alarmLines(
          `${summary} — ${days} ${days === 1 ? 'dia' : 'dias'} antes (${categoryLabel})`,
          `TRIGGER;VALUE=DATE-TIME:${formatIcsUtc(reminderDate(startsAt, days))}`
        )
      );
    }
    lines.push(...alarmLines(`${summary} — 1 hora antes (${categoryLabel})`, 'TRIGGER:-PT1H'));
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

/** Nome de arquivo sugerido para o .ics (data local, seguro para qualquer sistema). */
export function buildAgendaIcsFilename(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `medbasic-agenda-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.ics`;
}
