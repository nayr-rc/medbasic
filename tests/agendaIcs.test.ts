import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  agendaItemIdFromIcsUid,
  buildAgendaIcs,
  buildAgendaIcsFilename,
  escapeIcsText,
  foldIcsLine,
  formatIcsUtc,
  MAX_AGENDA_ICS_BYTES,
  mergeImportedAgendaItems,
  parseAgendaIcs,
} from '../src/lib/agendaIcs.ts';
import type { AgendaItem } from '../src/types/index.ts';

const item = (overrides: Partial<AgendaItem> = {}): AgendaItem => ({
  id: 'agenda-1',
  title: 'Prova de Bioquímica',
  category: 'prova',
  startsAt: '2027-01-10T19:30:00',
  details: 'Sala 3; levar documento, caneta',
  remindersSent: [],
  ...overrides,
});

test('escapeIcsText escapa barra invertida, quebras de linha, ponto e vírgula e vírgula', () => {
  assert.equal(escapeIcsText('a\\b'), 'a\\\\b');
  assert.equal(escapeIcsText('linha 1\nlinha 2\r\nlinha 3'), 'linha 1\\nlinha 2\\nlinha 3');
  assert.equal(escapeIcsText('um; dois, três'), 'um\\; dois\\, três');
});

test('foldIcsLine dobra em 75 octetos sem dividir caracteres multibyte', () => {
  const text = 'DESCRIPTION:' + 'áção çãõé íúü—'.repeat(20);
  const folded = foldIcsLine(text);
  const lines = folded.split('\r\n');
  assert.ok(lines.length > 1);
  for (const line of lines) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `linha longa: ${line}`);
  }
  assert.ok(lines.slice(1).every((line) => line.startsWith(' ')));
  // Desdobrar (remover CRLF + espaço) devolve a linha original.
  assert.equal(folded.replace(/\r\n /g, ''), text);
  // Linha curta permanece intacta.
  assert.equal(foldIcsLine('VERSION:2.0'), 'VERSION:2.0');
});

test('buildAgendaIcs gera VCALENDAR com eventos ordenados, escape e lembretes', () => {
  const now = new Date('2026-12-30T12:00:00.000Z');
  const first = item();
  const second = item({
    id: 'agenda-2',
    title: 'Entrega; trabalho, final',
    category: 'trabalho',
    startsAt: '2027-01-05T08:00:00',
    details: '',
  });
  const invalid = item({ id: 'agenda-invalido', startsAt: 'data-invalida' });

  const ics = buildAgendaIcs([first, second, invalid], { now });
  assert.ok(ics.endsWith('\r\n'));
  assert.equal(/(?<!\r)\n/.test(ics), false, 'somente CRLF como quebra de linha');

  const unfolded = ics.replace(/\r\n /g, '');
  assert.match(unfolded, /^BEGIN:VCALENDAR\r\n/);
  assert.match(unfolded, /\r\nEND:VCALENDAR\r\n$/);
  assert.match(unfolded, /\r\nVERSION:2\.0\r\n/);
  assert.match(unfolded, /\r\nPRODID:-\/\/MedBasic Hub\/\/Agenda Academica\/\/PT-BR\r\n/);
  assert.match(unfolded, /\r\nCALSCALE:GREGORIAN\r\n/);
  assert.equal((unfolded.match(/BEGIN:VEVENT\r\n/g) ?? []).length, 2);
  assert.equal((unfolded.match(/BEGIN:VALARM\r\n/g) ?? []).length, 8);
  assert.equal((unfolded.match(/TRIGGER:-PT1H\r\n/g) ?? []).length, 2);
  assert.ok(!unfolded.includes('agenda-invalido'));

  // Ordenação por data: o evento de 5/jan vem antes do de 10/jan.
  assert.ok(unfolded.indexOf('UID:agenda-2@medbasic-hub') < unfolded.indexOf('UID:agenda-1@medbasic-hub'));

  assert.ok(unfolded.includes(`DTSTAMP:${formatIcsUtc(now)}\r\n`));
  const startsAt = new Date(first.startsAt);
  const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
  assert.ok(unfolded.includes(`DTSTART:${formatIcsUtc(startsAt)}\r\n`));
  assert.ok(unfolded.includes(`DTEND:${formatIcsUtc(endsAt)}\r\n`));
  assert.ok(unfolded.includes('SUMMARY:Prova de Bioquímica\r\n'));
  assert.ok(unfolded.includes('CATEGORIES:Prova\r\n'));
  assert.ok(unfolded.includes('DESCRIPTION:Sala 3\\; levar documento\\, caneta\r\n'));
  assert.ok(unfolded.includes('SUMMARY:Entrega\\; trabalho\\, final\r\n'));
  // Evento sem detalhes não ganha DESCRIPTION vazio.
  const secondEvent = unfolded.slice(unfolded.indexOf('UID:agenda-2@medbasic-hub'));
  const secondEventBlock = secondEvent.slice(0, secondEvent.indexOf('END:VEVENT'));
  assert.ok(!secondEventBlock.includes('\r\nDESCRIPTION:\r\n'));

  // Lembretes de 3, 2 e 1 dia antes às 9h locais + 1 hora antes.
  for (const days of [3, 2, 1]) {
    const reminder = new Date(startsAt);
    reminder.setDate(reminder.getDate() - days);
    reminder.setHours(9, 0, 0, 0);
    assert.ok(
      unfolded.includes(`TRIGGER;VALUE=DATE-TIME:${formatIcsUtc(reminder)}\r\n`),
      `lembrete de ${days} dia(s)`
    );
  }
});

test('buildAgendaIcs sem eventos gera um calendário vazio válido', () => {
  const ics = buildAgendaIcs([], { now: new Date('2026-12-30T12:00:00.000Z'), calendarName: 'Meu calendário' });
  const unfolded = ics.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('X-WR-CALNAME:Meu calendário\r\n'));
  assert.ok(!unfolded.includes('BEGIN:VEVENT'));
  assert.match(unfolded, /END:VCALENDAR\r\n$/);
});

test('buildAgendaIcsFilename usa a data local no formato YYYY-MM-DD', () => {
  assert.equal(buildAgendaIcsFilename(new Date(2027, 0, 5, 23, 59)), 'medbasic-agenda-2027-01-05.ics');
  assert.equal(formatIcsUtc(new Date('2026-12-30T01:02:03.000Z')), '20261230T010203Z');
});

const pad2 = (value: number) => String(value).padStart(2, '0');

/** Formata um instante como `YYYY-MM-DDTHH:MM` no fuso local de quem roda o teste. */
const localInput = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
  `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;

const icsCalendar = (...vevents: string[]): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Teste//Teste//PT-BR',
    ...vevents,
    'END:VCALENDAR',
    '',
  ].join('\r\n');

test('parseAgendaIcs converte data UTC para o horário local', () => {
  const instant = new Date(Date.UTC(2027, 0, 10, 22, 30, 0));
  const { items, ignored } = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:utc-1@example.com',
      'DTSTART:20270110T223000Z',
      'SUMMARY:Prova de Fisiologia',
      'END:VEVENT'
    )
  );
  assert.deepEqual(ignored, { invalid: 0, recurring: 0, cancelled: 0 });
  assert.equal(items.length, 1);
  assert.equal(items[0].startsAt, localInput(instant));
  assert.equal(items[0].title, 'Prova de Fisiologia');
  assert.equal(items[0].category, 'prova');
  assert.equal(items[0].details, '');
  assert.equal(items[0].id, agendaItemIdFromIcsUid('utc-1@example.com'));
  assert.match(items[0].id, /^agenda-ics-[0-9a-z]+$/);
});

test('parseAgendaIcs mantém data/hora local sem Z e aceita DTSTART sem segundos', () => {
  const { items } = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:local-1',
      'DTSTART:20270110T193000',
      'SUMMARY:Aula de Anatomia',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:local-2',
      'DTSTART:20270111T0830',
      'SUMMARY:Monitoria',
      'END:VEVENT'
    )
  );
  assert.equal(items.length, 2);
  assert.equal(items[0].startsAt, '2027-01-10T19:30');
  assert.equal(items[1].startsAt, '2027-01-11T08:30');
  assert.equal(items[0].category, 'atividade');
});

test('parseAgendaIcs coloca eventos de dia inteiro às 09:00 e registra no detalhe', () => {
  const { items } = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:allday-1',
      'DTSTART;VALUE=DATE:20270115',
      'SUMMARY:Entrega do relatório',
      'END:VEVENT'
    )
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].startsAt, '2027-01-15T09:00');
  assert.equal(items[0].category, 'trabalho');
  assert.equal(items[0].details, 'Evento de dia inteiro.');
});

test('parseAgendaIcs converte TZID IANA, inclusive com barra inicial, e usa hora local se o fuso for desconhecido', () => {
  // America/Sao_Paulo não tem horário de verão desde 2019: 19:30 locais = 22:30 UTC.
  const instant = new Date(Date.UTC(2027, 0, 10, 22, 30, 0));
  const expected = localInput(instant);

  for (const tzid of ['America/Sao_Paulo', '/America/Sao_Paulo']) {
    const { items } = parseAgendaIcs(
      icsCalendar(
        'BEGIN:VEVENT',
        `UID:tz-${tzid}`,
        `DTSTART;TZID=${tzid}:20270110T193000`,
        'SUMMARY:Consulta',
        'END:VEVENT'
      )
    );
    assert.equal(items.length, 1, tzid);
    assert.equal(items[0].startsAt, expected, tzid);
  }

  const unknown = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:tz-unknown',
      'DTSTART;TZID=Horário de Brasília Custom:20270110T193000',
      'SUMMARY:Consulta',
      'END:VEVENT'
    )
  );
  assert.equal(unknown.items.length, 1);
  assert.equal(unknown.items[0].startsAt, '2027-01-10T19:30');
});

test('parseAgendaIcs desdobra linhas, faz unescape e ignora propriedades de VALARM', () => {
  const summary = 'Revisão de; bioquímica, carboidratos e lipídios — parte 2';
  const description = 'Linha 1\nLinha 2 com \\\\ e \\; e \\,';
  const foldedSummary = foldIcsLine(`SUMMARY:${escapeIcsText(summary)}`);
  const foldedDescription = foldIcsLine(`DESCRIPTION:${escapeIcsText(description)}`);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'UID:esc-1',
    'DTSTART:20270110T193000',
    ...foldedSummary.split('\r\n'),
    ...foldedDescription.split('\r\n'),
    'LOCATION:Sala 3\\, bloco B',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Alarme que não deve virar detalhe',
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const { items } = parseAgendaIcs(ics);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, summary);
  assert.equal(items[0].category, 'atividade');
  assert.equal(items[0].details, `Local: Sala 3, bloco B\n\n${description}`);
  assert.ok(!items[0].details.includes('Alarme'));
});

test('parseAgendaIcs aceita parâmetros entre aspas com dois-pontos e descarta cabeçalhos sem valor', () => {
  const { items, ignored } = parseAgendaIcs(
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:quoted-1',
      'ORGANIZER;CN="Silva: João":mailto:joao@example.com',
      'ATTENDEE;CN="Souza; Ana":mailto:ana@example.com',
      'DTSTART;VALUE=DATE-TIME:20270110T193000',
      'SUMMARY:Reunião de grupo',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n')
  );
  assert.deepEqual(ignored, { invalid: 0, recurring: 0, cancelled: 0 });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Reunião de grupo');
  assert.equal(items[0].startsAt, '2027-01-10T19:30');
});

test('parseAgendaIcs ignora recorrentes e cancelados e contabiliza inválidos', () => {
  const { items, ignored } = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:rec-1',
      'DTSTART:20270110T080000',
      'RRULE:FREQ=WEEKLY;COUNT=10',
      'SUMMARY:Aula semanal',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:rec-2',
      'DTSTART:20270110T080000',
      'RRULE:FREQ=DAILY',
      'STATUS:CANCELLED',
      'SUMMARY:Aula cancelada e recorrente',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:cancel-1',
      'DTSTART:20270110T080000',
      'STATUS:CANCELLED',
      'SUMMARY:Consulta cancelada',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:no-dtstart',
      'SUMMARY:Sem data',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:bad-date',
      'DTSTART:20270230T100000',
      'SUMMARY:Data inexistente',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:bad-hour',
      'DTSTART:20270110T250000',
      'SUMMARY:Hora inválida',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:truncated',
      'DTSTART:20270110T100000',
      'SUMMARY:Evento sem END'
    )
  );
  assert.equal(items.length, 0);
  assert.deepEqual(ignored, { invalid: 4, recurring: 1, cancelled: 2 });
});

test('parseAgendaIcs usa ID determinístico quando o evento não tem UID', () => {
  const withoutUid = (summary: string, start: string) =>
    icsCalendar(
      'BEGIN:VEVENT',
      `DTSTART:${start}`,
      `SUMMARY:${summary}`,
      'END:VEVENT'
    );
  const first = parseAgendaIcs(withoutUid('Consulta médica', '20270110T193000'));
  const second = parseAgendaIcs(withoutUid('Consulta médica', '20270110T193000'));
  const different = parseAgendaIcs(withoutUid('Consulta médica', '20270110T200000'));
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0].id, second.items[0].id);
  assert.notEqual(first.items[0].id, different.items[0].id);
  assert.match(first.items[0].id, /^agenda-ics-/);

  // Sem SUMMARY usa título padrão.
  const untitled = parseAgendaIcs(
    icsCalendar('BEGIN:VEVENT', 'DTSTART:20270110T193000', 'END:VEVENT')
  );
  assert.equal(untitled.items.length, 1);
  assert.equal(untitled.items[0].title, 'Compromisso importado');
});

test('parseAgendaIcs infere categoria por CATEGORIES ou pelo texto', () => {
  const categories = [
    ['CATEGORIES:Prova', 'Reunião', 'prova'],
    ['CATEGORIES:Entrega', 'Reunião', 'trabalho'],
    ['CATEGORIES:Monitoria', 'Reunião', 'atividade'],
    ['CATEGORIES:Outro', 'Reunião', 'outro'],
    ['', 'Simulado de farmacologia', 'prova'],
    ['', 'Seminário de histologia', 'trabalho'],
    ['', 'Plantão de revisão', 'atividade'],
    ['', 'Consulta médica', 'outro'],
  ] as const;
  for (const [categoryLine, summary, expected] of categories) {
    const lines = ['BEGIN:VEVENT', 'UID:cat', 'DTSTART:20270110T193000', `SUMMARY:${summary}`];
    if (categoryLine) lines.push(categoryLine);
    lines.push('END:VEVENT');
    const { items } = parseAgendaIcs(icsCalendar(...lines));
    assert.equal(items[0].category, expected, `${categoryLine} / ${summary}`);
  }
});

test('buildAgendaIcs e parseAgendaIcs fazem round-trip preservando título, categoria, data local e detalhes', () => {
  const original = item({
    id: 'agenda-roundtrip',
    title: 'Prova de Bioquímica; com vírgula, acentos e ação',
    details: 'Sala 3\nLevar documento; caneta, lápis',
    startsAt: '2027-01-10T19:30:00',
  });
  const parsed = parseAgendaIcs(buildAgendaIcs([original], { now: new Date('2026-12-30T12:00:00.000Z') }));
  assert.deepEqual(parsed.ignored, { invalid: 0, recurring: 0, cancelled: 0 });
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].title, original.title);
  assert.equal(parsed.items[0].category, 'prova');
  assert.equal(parsed.items[0].startsAt, '2027-01-10T19:30');
  assert.equal(parsed.items[0].details, original.details);
  assert.equal(parsed.items[0].id, agendaItemIdFromIcsUid(`${original.id}@medbasic-hub`));

  // O mesmo arquivo gera o mesmo ID (reimportação é deduplicada).
  const again = parseAgendaIcs(buildAgendaIcs([original]));
  assert.equal(again.items[0].id, parsed.items[0].id);
});

test('mergeImportedAgendaItems adiciona apenas IDs novos e não altera nem duplica existentes', () => {
  const parsed = parseAgendaIcs(
    icsCalendar(
      'BEGIN:VEVENT',
      'UID:existente',
      'DTSTART:20270110T193000',
      'SUMMARY:Já na agenda (versão nova no arquivo)',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:novo-1',
      'DTSTART:20270111T080000',
      'SUMMARY:Aula nova',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:novo-2',
      'DTSTART:20270112T100000',
      'SUMMARY:Prova nova',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:novo-1',
      'DTSTART:20270111T080000',
      'SUMMARY:Aula nova (repetida no arquivo)',
      'END:VEVENT'
    )
  );
  assert.equal(parsed.items.length, 4);

  const existingItem = item({
    id: parsed.items[0].id,
    title: 'Já na agenda',
    details: 'Detalhes originais',
  });
  const existing = [existingItem];

  const merged = mergeImportedAgendaItems(existing, parsed.items);
  assert.equal(merged.addedCount, 2);
  assert.equal(merged.duplicateCount, 2);
  assert.equal(merged.items.length, 3);
  // O item existente é preservado sem sobrescrita.
  assert.equal(merged.items[0], existingItem);
  assert.equal(merged.items[0].title, 'Já na agenda');
  assert.equal(merged.items[0].details, 'Detalhes originais');
  assert.deepEqual(
    merged.items.slice(1).map((entry) => entry.title),
    ['Aula nova', 'Prova nova']
  );
  assert.ok(merged.items.slice(1).every((entry) => entry.id.startsWith('agenda-ics-')));
  assert.ok(merged.items.slice(1).every((entry) => entry.remindersSent.length === 0));

  // Reimportar o mesmo arquivo não adiciona nada.
  const again = mergeImportedAgendaItems(merged.items, parsed.items);
  assert.equal(again.addedCount, 0);
  assert.equal(again.duplicateCount, 4);
  assert.equal(again.items.length, 3);
  assert.equal(again.items[0], existingItem);
  // O array original não é modificado.
  assert.equal(existing.length, 1);
});

test('MAX_AGENDA_ICS_BYTES limita a importação a 2 MB', () => {
  assert.equal(MAX_AGENDA_ICS_BYTES, 2 * 1024 * 1024);
});
