import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildAgendaIcs,
  buildAgendaIcsFilename,
  escapeIcsText,
  foldIcsLine,
  formatIcsUtc,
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
