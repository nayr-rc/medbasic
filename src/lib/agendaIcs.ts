import type { AgendaCategory, AgendaItem } from '../types';

/**
 * Exportação e importação da Agenda acadêmica em iCalendar (RFC 5545).
 * Tudo é processado no navegador; nada é enviado a servidores.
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

/** Limite de tamanho aceito na importação de um arquivo .ics (2 MB). */
export const MAX_AGENDA_ICS_BYTES = 2 * 1024 * 1024;

export interface ImportedAgendaEvent {
  id: string;
  title: string;
  category: AgendaCategory;
  startsAt: string;
  details: string;
}

export interface AgendaIcsIgnored {
  invalid: number;
  recurring: number;
  cancelled: number;
}

export interface AgendaIcsParseResult {
  items: ImportedAgendaEvent[];
  ignored: AgendaIcsIgnored;
}

export interface MergeImportedAgendaResult {
  items: AgendaItem[];
  addedCount: number;
  duplicateCount: number;
}

interface IcsProperty {
  name: string;
  params: Record<string, string>;
  value: string;
}

interface RawIcsEvent {
  uid?: string;
  summary?: string;
  description?: string;
  location?: string;
  categories?: string;
  status?: string;
  dtstart?: IcsProperty;
  hasRrule?: boolean;
}

function unfoldIcsLines(text: string): string[] {
  const normalized = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  return normalized.replace(/\n[ \t]/g, '').split('\n');
}

function parseIcsProperty(line: string): IcsProperty | null {
  // O primeiro ":" fora de aspas separa nome/parâmetros do valor.
  let colonIndex = -1;
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') inQuotes = !inQuotes;
    else if (char === ':' && !inQuotes) {
      colonIndex = index;
      break;
    }
  }
  if (colonIndex <= 0) return null;
  const left = line.slice(0, colonIndex);
  const value = line.slice(colonIndex + 1);
  const [rawName, ...rawParams] = left.split(';');
  const name = rawName.trim().toUpperCase();
  if (!name) return null;
  const params: Record<string, string> = {};
  for (const rawParam of rawParams) {
    const eqIndex = rawParam.indexOf('=');
    if (eqIndex <= 0) continue;
    const paramName = rawParam.slice(0, eqIndex).trim().toUpperCase();
    const paramValue = rawParam
      .slice(eqIndex + 1)
      .trim()
      .replace(/^"|"$/g, '');
    params[paramName] = paramValue;
  }
  return { name, params, value };
}

function unescapeIcsText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_match, char: string) =>
    char === 'n' || char === 'N' ? '\n' : char
  );
}

function normalizeForCategory(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function inferAgendaCategory(rawCategories: string, text: string): AgendaCategory {
  const explicit = normalizeForCategory(rawCategories);
  if (/prova|avaliacao|exame|simulado/.test(explicit)) return 'prova';
  if (/trabalho|entrega|seminario|relatorio|projeto|tcc/.test(explicit)) return 'trabalho';
  if (/atividade|aula|estudo|curso|palestra|monitoria|plantao|revisao/.test(explicit)) {
    return 'atividade';
  }

  const haystack = normalizeForCategory(`${rawCategories}\n${text}`);
  if (/\b(prova|provas|avaliacao|avaliacoes|exame|exames|simulado|simulados)\b/.test(haystack)) {
    return 'prova';
  }
  if (
    /\b(trabalho|trabalhos|entrega|entregas|seminario|seminarios|relatorio|relatorios|tcc|projeto|projetos)\b/.test(
      haystack
    )
  ) {
    return 'trabalho';
  }
  if (
    /\b(aula|aulas|estudo|estudos|revisao|revisoes|monitoria|plantao|curso|palestra|atividade|atividades)\b/.test(
      haystack
    )
  ) {
    return 'atividade';
  }
  return 'outro';
}

const icsTimeZoneFormatters = new Map<string, Intl.DateTimeFormat>();

function getIcsTimeZoneFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = icsTimeZoneFormatters.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  icsTimeZoneFormatters.set(timeZone, formatter);
  return formatter;
}

function getZonedDateParts(date: Date, timeZone: string) {
  const formatter = getIcsTimeZoneFormatter(timeZone);
  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour === 24 ? 0 : values.hour,
    minute: values.minute,
    second: values.second,
  };
}

/** Converte uma hora de parede em um fuso IANA para o instante UTC correspondente. */
function zonedWallTimeToInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  const target = Date.UTC(year, month - 1, day, hour, minute, second);
  let guess = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = getZonedDateParts(new Date(guess), timeZone);
    const observed = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const difference = target - observed;
    if (difference === 0) break;
    guess += difference;
  }
  return new Date(guess);
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatLocalInputValue(date: Date): string {
  return (
    `${String(date.getFullYear()).padStart(4, '0')}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  );
}

function parseIcsStartsAt(property: IcsProperty): { startsAt: string; allDay: boolean } | null {
  const value = property.value.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (!isValidCalendarDate(year, month, day)) return null;
    return {
      startsAt: `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}T09:00`,
      allDay: true,
    };
  }

  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(value);
  if (!dateTime) return null;
  const year = Number(dateTime[1]);
  const month = Number(dateTime[2]);
  const day = Number(dateTime[3]);
  const hour = Number(dateTime[4]);
  const minute = Number(dateTime[5]);
  const second = dateTime[6] ? Number(dateTime[6]) : 0;
  if (
    !isValidCalendarDate(year, month, day) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  if (dateTime[7]) {
    const instant = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    return { startsAt: formatLocalInputValue(instant), allDay: false };
  }

  const tzid = property.params.TZID?.trim();
  if (tzid) {
    const candidates = [tzid];
    if (tzid.startsWith('/')) {
      const segments = tzid.split('/').filter(Boolean);
      if (segments.length >= 2) candidates.push(segments.slice(-2).join('/'));
    }
    for (const candidate of candidates) {
      try {
        const instant = zonedWallTimeToInstant(
          year,
          month,
          day,
          hour,
          minute,
          second,
          candidate
        );
        if (!Number.isNaN(instant.getTime())) {
          return { startsAt: formatLocalInputValue(instant), allDay: false };
        }
      } catch {
        // Fuso desconhecido (ex.: nomes do Windows): usa a hora local informada.
      }
    }
  }

  const local = new Date(year, month - 1, day, hour, minute, second);
  if (Number.isNaN(local.getTime())) return null;
  return { startsAt: formatLocalInputValue(local), allDay: false };
}

/** Gera um ID estável e seguro para o AgendaItem a partir do UID do evento iCalendar. */
export function agendaItemIdFromIcsUid(uid: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < uid.length; index += 1) {
    hash ^= uid.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `agenda-ics-${(hash >>> 0).toString(36)}`;
}

/**
 * Lê eventos VEVENT de um arquivo .ics gerado por Google Agenda, Outlook, Apple Calendário etc.
 * Eventos recorrentes (RRULE) não são expandidos e são contabilizados em `ignored.recurring`.
 */
export function parseAgendaIcs(text: string): AgendaIcsParseResult {
  const items: ImportedAgendaEvent[] = [];
  const ignored: AgendaIcsIgnored = { invalid: 0, recurring: 0, cancelled: 0 };
  let current: RawIcsEvent | null = null;
  let inAlarm = false;

  const finishEvent = (event: RawIcsEvent) => {
    if (event.status?.trim().toUpperCase() === 'CANCELLED') {
      ignored.cancelled += 1;
      return;
    }
    if (event.hasRrule) {
      ignored.recurring += 1;
      return;
    }
    if (!event.dtstart) {
      ignored.invalid += 1;
      return;
    }
    const parsedStart = parseIcsStartsAt(event.dtstart);
    if (!parsedStart) {
      ignored.invalid += 1;
      return;
    }

    const title =
      unescapeIcsText(event.summary ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120) || 'Compromisso importado';
    const description = unescapeIcsText(event.description ?? '')
      .replace(/\r\n?/g, '\n')
      .trim();
    const location = unescapeIcsText(event.location ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    const detailParts: string[] = [];
    if (location) detailParts.push(`Local: ${location}`);
    if (description) detailParts.push(description);
    if (parsedStart.allDay) detailParts.push('Evento de dia inteiro.');
    const details = detailParts.join('\n\n').slice(0, 1000).trim();

    const rawUid = unescapeIcsText(event.uid ?? '').trim();
    const uid = rawUid || `${title}\u0000${parsedStart.startsAt}\u0000${details}`;
    items.push({
      id: agendaItemIdFromIcsUid(uid),
      title,
      category: inferAgendaCategory(event.categories ?? '', `${title}\n${description}`),
      startsAt: parsedStart.startsAt,
      details,
    });
  };

  for (const line of unfoldIcsLines(text)) {
    const property = parseIcsProperty(line);
    if (!property) continue;

    if (property.name === 'BEGIN') {
      const component = property.value.trim().toUpperCase();
      if (component === 'VEVENT') {
        current = {};
        inAlarm = false;
      } else if (component === 'VALARM' && current) {
        inAlarm = true;
      }
      continue;
    }
    if (property.name === 'END') {
      const component = property.value.trim().toUpperCase();
      if (component === 'VALARM') {
        inAlarm = false;
      } else if (component === 'VEVENT' && current) {
        const finished = current;
        current = null;
        inAlarm = false;
        finishEvent(finished);
      }
      continue;
    }
    if (!current || inAlarm) continue;

    switch (property.name) {
      case 'UID':
        current.uid ??= property.value;
        break;
      case 'SUMMARY':
        current.summary ??= property.value;
        break;
      case 'DESCRIPTION':
        current.description ??= property.value;
        break;
      case 'LOCATION':
        current.location ??= property.value;
        break;
      case 'CATEGORIES':
        current.categories = current.categories
          ? `${current.categories},${property.value}`
          : property.value;
        break;
      case 'STATUS':
        current.status = property.value;
        break;
      case 'DTSTART':
        current.dtstart = property;
        break;
      case 'RRULE':
        current.hasRrule = true;
        break;
      default:
        break;
    }
  }

  // VEVENT sem END:VEVENT (arquivo truncado).
  if (current) ignored.invalid += 1;

  return { items, ignored };
}

/**
 * Acrescenta à agenda os eventos importados que ainda não existem (mesmo ID),
 * sem sobrescrever nem duplicar itens já presentes.
 */
export function mergeImportedAgendaItems(
  existing: readonly AgendaItem[],
  imported: readonly ImportedAgendaEvent[]
): MergeImportedAgendaResult {
  const seenIds = new Set(existing.map((item) => item.id));
  const additions: AgendaItem[] = [];
  let duplicateCount = 0;
  for (const event of imported) {
    if (seenIds.has(event.id)) {
      duplicateCount += 1;
      continue;
    }
    seenIds.add(event.id);
    additions.push({
      id: event.id,
      title: event.title,
      category: event.category,
      startsAt: event.startsAt,
      details: event.details,
      remindersSent: [],
    });
  }
  return {
    items: [...existing, ...additions],
    addedCount: additions.length,
    duplicateCount,
  };
}
