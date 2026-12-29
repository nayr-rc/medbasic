import type { Flashcard, Subject, SubjectId } from '../types';

/**
 * Pure helpers for the Anki importer (.txt / .apkg): HTML cleanup, cloze
 * rendering, template field resolution, text export parsing and import
 * planning. Everything here runs locally and is covered by node:test.
 */

export type AnkiSkipReason =
  | 'empty'
  | 'image-occlusion'
  | 'no-cloze'
  | 'duplicate'
  | 'invalid';

export const ANKI_SKIP_LABELS: Record<AnkiSkipReason, string> = {
  empty: 'Sem frente ou verso após limpar o conteúdo',
  'image-occlusion': 'Image Occlusion (não suportado)',
  'no-cloze': 'Cloze sem a lacuna correspondente',
  duplicate: 'Cards repetidos no arquivo',
  invalid: 'Registro inválido no arquivo',
};

export interface AnkiCardDraft {
  id: string;
  deck: string;
  noteType: string;
  front: string;
  back: string;
  tags: string[];
  cloze?: boolean;
}

export interface AnkiSkipGroup {
  reason: AnkiSkipReason;
  message: string;
  count: number;
}

export interface AnkiDeckSummary {
  name: string;
  count: number;
}

export interface AnkiParseResult {
  format: 'apkg' | 'txt';
  cards: AnkiCardDraft[];
  decks: AnkiDeckSummary[];
  skipped: AnkiSkipGroup[];
  notesWithoutCards: number;
  mediaMentions: number;
  warnings: string[];
}

export const ANKI_DEFAULT_DECK = 'Importado (Anki)';
export const ANKI_TEXT_DECK = 'Anki (texto)';
export const ANKI_MAX_CARDS = 20000;
export const ANKI_MAX_NOTES = 50000;

function tooManyTextCards(): Error {
  return new Error(
    `O arquivo de texto contém cards demais para importar de uma vez (limite: ${ANKI_MAX_CARDS.toLocaleString('pt-BR')}). No Anki, exporte apenas o subbaralho desejado.`
  );
}

/* -------------------------------------------------------------------------- */
/* Deterministic IDs and tags                                                 */
/* -------------------------------------------------------------------------- */

function fnv1a(text: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** Stable 64-bit-ish hash so reimporting the same file updates instead of duplicating. */
export function hashAnkiSeed(seed: string): string {
  return `${fnv1a(seed, 0x811c9dc5)}${fnv1a(seed, 0x9e3779b9)}`;
}

export function makeAnkiCardId(seed: string): string {
  return `fc-anki-${hashAnkiSeed(seed)}`;
}

export function normalizeTags(raw: string | readonly string[] | null | undefined): string[] {
  if (!raw) return [];
  const parts = Array.isArray(raw) ? raw : String(raw).split(/\s+/);
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of parts) {
    const tag = String(part).trim().slice(0, 80);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= 50) break;
  }
  return tags;
}

/* -------------------------------------------------------------------------- */
/* HTML cleanup                                                               */
/* -------------------------------------------------------------------------- */

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  middot: '·',
  deg: '°',
  ordf: 'ª',
  ordm: 'º',
  times: '×',
  divide: '÷',
  plusmn: '±',
  micro: 'µ',
  sup2: '²',
  sup3: '³',
  frac12: '½',
  aacute: 'á',
  agrave: 'à',
  acirc: 'â',
  atilde: 'ã',
  eacute: 'é',
  ecirc: 'ê',
  iacute: 'í',
  oacute: 'ó',
  ocirc: 'ô',
  otilde: 'õ',
  uacute: 'ú',
  uuml: 'ü',
  ccedil: 'ç',
  rarr: '→',
  larr: '←',
  harr: '↔',
  infin: '∞',
  ne: '≠',
  le: '≤',
  ge: '≥',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const hex = entity[1] === 'x' || entity[1] === 'X';
      const code = hex ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    const mapped = HTML_ENTITIES[entity.toLowerCase()];
    if (!mapped) return match;
    return entity[0] >= 'A' && entity[0] <= 'Z' && mapped.length === 1
      ? mapped.toUpperCase()
      : mapped;
  });
}

/** Convert Anki field HTML into clean plain text (safe to render as text, never HTML). */
export function cleanAnkiHtml(input: string): string {
  if (!input) return '';
  let text = input.replace(/\r\n?/g, '\n');
  text = text.replace(/<!--[\s\S]*?-->/g, ' ');
  text = text.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
  text = text.replace(/\[sound:[^\]]*\]/gi, '[som]');
  text = text.replace(/<img\b[^>]*>/gi, '[imagem]');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<hr\b[^>]*>/gi, '\n');
  text = text.replace(/<li\b[^>]*>/gi, '\n• ');
  text = text.replace(/<\/(p|div|li|tr|h[1-6]|blockquote|section|article|table|ul|ol|pre)\s*>/gi, '\n');
  text = text.replace(/<(td|th)\b[^>]*>/gi, ' ');
  text = text.replace(/<\/?(?:span|a|b|strong|i|em|u|s|sub|sup|font|small|big|center|mark|code)\b[^>]*>/gi, '');
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
  text = decodeEntities(text);
  text = text
    .replaceAll('\u00a0', ' ')
    .replace(/\u200b|\u200c|\u200d|\ufeff/g, '')
    .replaceAll(String.fromCharCode(0), '');
  const rawLines = text.split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim());
  const lines: string[] = [];
  for (let index = 0; index < rawLines.length; index += 1) {
    const line = rawLines[index];
    if (line !== '') {
      lines.push(line);
      continue;
    }
    const previous = lines[lines.length - 1];
    const next = rawLines.slice(index + 1).find((candidate) => candidate !== '');
    // Keep a single blank line between paragraphs, but not around bullet items.
    if (!previous || previous === '' || previous.startsWith('• ')) continue;
    if (next && next.startsWith('• ')) continue;
    lines.push('');
  }
  return lines.join('\n').trim();
}

/* -------------------------------------------------------------------------- */
/* Cloze                                                                       */
/* -------------------------------------------------------------------------- */

const CLOZE_RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

export function hasClozeMarkup(text: string): boolean {
  return /\{\{c\d+::/.test(text);
}

export function getClozeNumbers(text: string): number[] {
  const numbers = new Set<number>();
  CLOZE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CLOZE_RE.exec(text))) numbers.add(Number(match[1]));
  return [...numbers].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b);
}

/** Render a cloze field for the active cloze number (1-based, as in {{c1::...}}). */
export function renderCloze(
  text: string,
  active: number
): { front: string; back: string; found: boolean } {
  const frontParts: string[] = [];
  const backParts: string[] = [];
  let found = false;
  let last = 0;
  CLOZE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CLOZE_RE.exec(text))) {
    const before = text.slice(last, match.index);
    frontParts.push(before);
    backParts.push(before);
    const number = Number(match[1]);
    const answer = match[2] ?? '';
    const hint = (match[3] ?? '').trim();
    if (number === active) {
      found = true;
      frontParts.push(hint ? `[${hint}]` : '[...]');
      backParts.push(answer);
    } else {
      frontParts.push(answer);
      backParts.push(answer);
    }
    last = match.index + match[0].length;
  }
  const tail = text.slice(last);
  frontParts.push(tail);
  backParts.push(tail);
  return { front: frontParts.join('').trim(), back: backParts.join('').trim(), found };
}

/* -------------------------------------------------------------------------- */
/* Note type templates                                                        */
/* -------------------------------------------------------------------------- */

export interface AnkiFieldValue {
  name: string;
  value: string;
}

/** Field names referenced for display by an Anki card template (qfmt/afmt). */
export function extractTemplateFieldNames(template: string, fieldNames: readonly string[]): string[] {
  if (!template) return [];
  const lookup = new Map<string, string>();
  for (const name of fieldNames) lookup.set(name.trim().toLowerCase(), name);
  const seen = new Set<string>();
  const result: string[] = [];
  const re = /\{\{([\s\S]*?)\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(template))) {
    const inner = match[1].trim();
    if (!inner) continue;
    // Conditions/closings and input/hint placeholders are not displayed content.
    if (/^[#^/]/.test(inner)) continue;
    if (/^(type|hint)\s*:/i.test(inner)) continue;
    const parts = inner.split(/[:|]/).map((part) => part.trim());
    let matched: string | null = null;
    for (const part of parts) {
      const name = lookup.get(part.toLowerCase());
      if (name) {
        matched = name;
        break;
      }
    }
    if (matched && !seen.has(matched)) {
      seen.add(matched);
      result.push(matched);
    }
  }
  return result;
}

export interface NormalCardContent {
  front: string;
  back: string;
}

function fallbackFront(values: readonly string[], ord: number): string {
  const hasTwo = values.length >= 2;
  if (ord === 1 && hasTwo) return values[1] ?? '';
  return values[0] ?? '';
}

function fallbackBack(values: readonly string[], front: string, ord: number): string {
  const others = values.filter((value) => value && value !== front);
  if (!others.length) return '';
  // Reversed card: the original front becomes the answer, plus any extra fields.
  if (ord === 1 && values.length >= 2) {
    const first = values[0] ?? '';
    const rest = values.slice(2).filter(Boolean);
    return [first, ...rest].filter((value) => value && value !== front).join('\n');
  }
  return others.join('\n');
}

/**
 * Build front/back for a normal (non-cloze) card using the card template.
 * Field values are expected to be already cleaned via `cleanAnkiHtml`.
 */
export function buildNormalContent(
  fields: readonly AnkiFieldValue[],
  qfmt: string,
  afmt: string,
  ord: number
): NormalCardContent {
  const fieldNames = fields.map((field) => field.name);
  const values = fields.map((field) => field.value.trim());
  const byName = new Map<string, string>();
  fields.forEach((field, index) => byName.set(field.name, values[index] ?? ''));

  const frontNames = extractTemplateFieldNames(qfmt, fieldNames);
  const frontSet = new Set(frontNames);
  const backNames = extractTemplateFieldNames(afmt, fieldNames).filter((name) => !frontSet.has(name));
  const join = (names: readonly string[]) =>
    names
      .map((name) => (byName.get(name) ?? '').trim())
      .filter(Boolean)
      .join('\n');

  const front = join(frontNames) || fallbackFront(values, ord);
  let back = join(backNames);
  if (!back || back === front) back = fallbackBack(values, front, ord);
  return { front: front.trim(), back: back.trim() };
}

/* -------------------------------------------------------------------------- */
/* Subject guessing                                                           */
/* -------------------------------------------------------------------------- */

const SUBJECT_SYNONYMS: Record<string, string[]> = {
  anatomia: ['anatomia', 'anato', 'anatomy', 'anatomico', 'anatomica'],
  fisiologia: ['fisiologia', 'fisio', 'physiology', 'fisiologica', 'fisiologico'],
  bioquimica: ['bioquimica', 'bioq', 'biochemistry', 'bioquimico'],
  histologia: ['histologia', 'histo', 'histology', 'histologica'],
  farmacologia: ['farmacologia', 'farma', 'pharmacology', 'farmacologica', 'farmaco'],
  microbiologia: ['microbiologia', 'micro', 'microbiology', 'microbiologica'],
  patologia: ['patologia', 'pato', 'pathology', 'patologica'],
  imunologia: ['imunologia', 'imuno', 'immunology', 'imunologica'],
  embriologia: ['embriologia', 'embrio', 'embryology', 'embriologica'],
  genetica: ['genetica', 'genet', 'genetics', 'genetico'],
  parasitologia: ['parasitologia', 'parasito', 'parasitology', 'parasitas', 'parasitos'],
};

function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Guess which MedBasic subject a deck name belongs to (null when unsure). */
export function guessSubjectId(deckName: string, subjects: readonly Subject[]): SubjectId | null {
  const deck = normalizeForMatch(deckName.replace(/::/g, ' ').replace(/[\\/|>]/g, ' '));
  if (!deck) return null;
  let best: { id: SubjectId; score: number } | null = null;
  for (const subject of subjects) {
    const candidates = new Set<string>(
      [subject.id, subject.name, ...(SUBJECT_SYNONYMS[subject.id] ?? [])].map(normalizeForMatch)
    );
    let score = 0;
    for (const candidate of candidates) {
      if (!candidate) continue;
      if (deck === candidate) {
        score = Math.max(score, 300 + candidate.length * 4);
        continue;
      }
      const boundary = new RegExp(`(^|[^a-z0-9])${escapeRegex(candidate)}([^a-z0-9]|$)`);
      if (boundary.test(deck)) {
        score = Math.max(score, 100 + candidate.length * 4);
      } else if (candidate.length >= 5 && deck.includes(candidate)) {
        score = Math.max(score, 30 + candidate.length * 2);
      }
    }
    if (score > 0 && (!best || score > best.score)) best = { id: subject.id, score };
  }
  return best?.id ?? null;
}

export function isImageOcclusionName(name: string): boolean {
  return /image\s*occlusion|oclu[sã]o\s+de\s+imagem/i.test(name);
}

export function isClozeNoteTypeName(name: string): boolean {
  return /\bcloze\b|oculta[cç][aã]o/i.test(name);
}

/* -------------------------------------------------------------------------- */
/* Text export (.txt / .tsv / .csv exported from Anki)                        */
/* -------------------------------------------------------------------------- */

function resolveSeparator(raw: string): string {
  const named: Record<string, string> = {
    tab: '\t',
    '\\t': '\t',
    comma: ',',
    semicolon: ';',
    pipe: '|',
    colon: ':',
    space: ' ',
  };
  const lower = raw.toLowerCase();
  if (named[lower]) return named[lower];
  const trimmedLower = raw.trim().toLowerCase();
  if (trimmedLower && named[trimmedLower]) return named[trimmedLower];
  // A single character is used literally, including a tab or a space.
  if (raw.length === 1) return raw;
  return '\t';
}

/**
 * Mirrors Anki's metadata cleanup for older exports that mistakenly padded
 * directives with the column delimiter (e.g. "#separator:Pipe,,,,").
 */
function stripMetaPadding(value: string): string {
  const first = value.codePointAt(0);
  if (first === undefined) return value;
  const firstLength = first > 0xffff ? 2 : 1;
  if (value.length <= firstLength) return value;
  const rest = value.slice(firstLength);
  const boundary = rest.search(/[^A-Za-z0-9]/);
  return boundary === -1 ? value : value.slice(0, firstLength + boundary);
}

/** Minimal CSV parser (quotes, escaped quotes, embedded newlines) for Anki text exports. */
function parseDelimited(
  text: string,
  delimiter: string,
  maxRows: number,
  tooManyRowsMessage: string
): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;
  let i = 0;
  const pushField = () => {
    row.push(field);
    field = '';
    fieldStarted = false;
  };
  const pushRow = () => {
    pushField();
    // Blank lines between records are ignored (and do not count toward the limit).
    if (!(row.length === 1 && row[0] === '')) {
      rows.push(row);
      if (rows.length > maxRows) throw new Error(tooManyRowsMessage);
    }
    row = [];
  };
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && !fieldStarted && field === '') {
      inQuotes = true;
      fieldStarted = true;
      i += 1;
      continue;
    }
    if (ch === delimiter) {
      pushField();
      i += 1;
      continue;
    }
    if (ch === '\n') {
      pushRow();
      i += 1;
      continue;
    }
    field += ch;
    fieldStarted = true;
    i += 1;
  }
  if (field !== '' || row.length > 0 || fieldStarted) pushRow();
  return rows;
}

interface TextHeader {
  cursor: number;
  separator: string;
  columnsRaw: string | null;
  fixedNoteType: string;
  fixedDeck: string;
  notetypeColumn: number;
  deckColumn: number;
  tagsColumn: number;
  guidColumn: number;
  globalTags: string[];
}

function parseTextHeader(text: string): TextHeader {
  const header: TextHeader = {
    cursor: 0,
    separator: '\t',
    columnsRaw: null,
    fixedNoteType: '',
    fixedDeck: '',
    notetypeColumn: 0,
    deckColumn: 0,
    tagsColumn: 0,
    guidColumn: 0,
    globalTags: [],
  };
  const parsePositiveInt = (value: string): number => {
    const compact = value.trim();
    if (!/^\d+$/.test(compact)) return 0;
    const n = Number.parseInt(compact, 10);
    return Number.isInteger(n) && n > 0 ? n : 0;
  };
  let firstLine = true;
  while (header.cursor < text.length) {
    const newline = text.indexOf('\n', header.cursor);
    const line = newline === -1 ? text.slice(header.cursor) : text.slice(header.cursor, newline);
    const lineEnd = newline === -1 ? text.length : newline + 1;
    if (firstLine) {
      firstLine = false;
      if (/^tags:/i.test(line)) {
        header.globalTags = normalizeTags(line.slice(5));
        header.cursor = lineEnd;
        continue;
      }
    }
    if (!line.trim()) {
      header.cursor = lineEnd;
      continue;
    }
    if (!line.startsWith('#')) break;
    header.cursor = lineEnd;
    const content = line.slice(1);
    const colon = content.indexOf(':');
    if (colon === -1) continue;
    const key = content.slice(0, colon).trim().toLowerCase().replace(/\s+/g, ' ');
    const value = content.slice(colon + 1);
    const compact = stripMetaPadding(value);
    switch (key) {
      case 'separator':
        header.separator = resolveSeparator(compact);
        break;
      case 'columns':
        header.columnsRaw = value;
        break;
      case 'tags':
        header.globalTags = normalizeTags([...header.globalTags, ...normalizeTags(value)]);
        break;
      case 'notetype':
        header.fixedNoteType = value.trim();
        break;
      case 'deck':
        header.fixedDeck = value.trim();
        break;
      case 'notetype column':
        header.notetypeColumn = parsePositiveInt(compact);
        break;
      case 'deck column':
        header.deckColumn = parsePositiveInt(compact);
        break;
      case 'tags column':
        header.tagsColumn = parsePositiveInt(compact);
        break;
      case 'guid column':
        header.guidColumn = parsePositiveInt(compact);
        break;
      default:
        break;
    }
  }
  return header;
}

function normalizeDeckName(name: string): string {
  const cleaned = name.replaceAll('\x1f', '::').trim();
  return cleaned || ANKI_TEXT_DECK;
}

export function humanizeDeckName(name: unknown): string {
  const text = String(name ?? '').replaceAll('\x1f', '::').trim();
  return text || ANKI_DEFAULT_DECK;
}

export function parseAnkiText(input: string): AnkiParseResult {
  const text = input.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  if (!text.trim()) throw new Error('O arquivo de texto está vazio.');
  const header = parseTextHeader(text);
  const rows = parseDelimited(
    text.slice(header.cursor),
    header.separator,
    ANKI_MAX_NOTES,
    `O arquivo de texto contém registros demais para importar de uma vez (limite: ${ANKI_MAX_NOTES.toLocaleString('pt-BR')}). No Anki, exporte apenas o subbaralho desejado.`
  );
  const metaColumns = new Set<number>();
  for (const column of [header.guidColumn, header.notetypeColumn, header.deckColumn, header.tagsColumn]) {
    if (column > 0) metaColumns.add(column);
  }
  const cards: AnkiCardDraft[] = [];
  const skipped = new Map<AnkiSkipReason, number>();
  const seenIds = new Set<string>();
  const skip = (reason: AnkiSkipReason) => skipped.set(reason, (skipped.get(reason) ?? 0) + 1);
  let mediaMentions = 0;

  for (const row of rows) {
    if (!row.length) continue;
    if (row.length === 1 && row[0].trim().startsWith('#')) continue;
    const cell = (column: number) => (column > 0 ? row[column - 1] ?? '' : '');
    const rawFields = row.filter((_, index) => !metaColumns.has(index + 1));
    const noteType = (cell(header.notetypeColumn) || header.fixedNoteType || '').trim();
    const deck = normalizeDeckName(cell(header.deckColumn) || header.fixedDeck);
    const tags = normalizeTags([...normalizeTags(cell(header.tagsColumn)), ...header.globalTags]);
    const guid = cell(header.guidColumn).trim();

    if (isImageOcclusionName(noteType)) {
      skip('image-occlusion');
      continue;
    }
    if (rawFields.length < 2) {
      skip('empty');
      continue;
    }
    if (rawFields.some((raw) => /<img\b|\[sound:/i.test(raw))) mediaMentions += 1;

    const fields = rawFields.map(cleanAnkiHtml);
    const first = fields[0] ?? '';
    const cloze = isClozeNoteTypeName(noteType) || hasClozeMarkup(first);
    const baseTags = tags;
    const pushCard = (
      seed: string,
      front: string,
      back: string,
      clozeFlag: boolean
    ) => {
      if (!front || !back) {
        skip('empty');
        return;
      }
      const id = makeAnkiCardId(seed);
      if (seenIds.has(id)) {
        skip('duplicate');
        return;
      }
      if (cards.length >= ANKI_MAX_CARDS) throw tooManyTextCards();
      seenIds.add(id);
      cards.push({
        id,
        deck,
        noteType: noteType || 'Anki',
        front,
        back,
        tags: baseTags,
        ...(clozeFlag ? { cloze: true } : {}),
      });
    };

    if (cloze) {
      const extra = fields.slice(1).filter(Boolean).join('\n');
      const numbers = getClozeNumbers(first);
      if (!numbers.length) {
        skip('no-cloze');
        continue;
      }
      for (const number of numbers) {
        const rendered = renderCloze(first, number);
        if (!rendered.found || !rendered.front || !rendered.back) {
          skip('no-cloze');
          continue;
        }
        const back = extra ? `${rendered.back}\n\n${extra}` : rendered.back;
        const seed = guid
          ? `txt:${guid}:c${number}`
          : `txt:${deck}:${noteType}:${rendered.front}:${back}`;
        pushCard(seed, rendered.front, back, true);
      }
      continue;
    }

    const front = first;
    const back = fields.slice(1).filter(Boolean).join('\n');
    const seed = guid ? `txt:${guid}` : `txt:${deck}:${noteType}:${front}:${back}`;
    pushCard(seed, front, back, false);
  }

  return finalizeResult({
    format: 'txt',
    cards,
    skipped,
    notesWithoutCards: 0,
    mediaMentions,
  });
}

/* -------------------------------------------------------------------------- */
/* Shared result builder                                                      */
/* -------------------------------------------------------------------------- */

export interface ResultInput {
  format: 'apkg' | 'txt';
  cards: AnkiCardDraft[];
  skipped: Map<AnkiSkipReason, number>;
  notesWithoutCards: number;
  mediaMentions: number;
  warnings?: string[];
}

export function finalizeResult(input: ResultInput): AnkiParseResult {
  const deckCounts = new Map<string, number>();
  for (const card of input.cards) {
    deckCounts.set(card.deck, (deckCounts.get(card.deck) ?? 0) + 1);
  }
  const decks = [...deckCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const skipped: AnkiSkipGroup[] = [...input.skipped.entries()]
    .filter(([, count]) => count > 0)
    .map(([reason, count]) => ({ reason, count, message: ANKI_SKIP_LABELS[reason] }));
  const warnings = [...(input.warnings ?? [])];
  if (input.mediaMentions > 0) {
    warnings.push(
      `${input.mediaMentions} card(s) mencionam imagens ou áudio do Anki. A mídia não é importada; o texto mantém os marcadores [imagem]/[som].`
    );
  }
  if (input.notesWithoutCards > 0) {
    warnings.push(
      `${input.notesWithoutCards} nota(s) não possuem cards no Anki e foram ignoradas.`
    );
  }
  return {
    format: input.format,
    cards: input.cards,
    decks,
    skipped,
    notesWithoutCards: input.notesWithoutCards,
    mediaMentions: input.mediaMentions,
    warnings,
  };
}

/* -------------------------------------------------------------------------- */
/* Import planning                                                            */
/* -------------------------------------------------------------------------- */

export interface AnkiImportPlanOptions {
  /** Effective subject for each deck name (already resolved by the dialog). */
  mapping: Record<string, SubjectId>;
  selectedDecks: readonly string[];
  updateExisting: boolean;
  defaultSubject: SubjectId;
  today: string;
}

export interface AnkiImportPlan {
  finalCards: Flashcard[];
  added: Flashcard[];
  updated: Flashcard[];
  newCount: number;
  updatedCount: number;
  unchangedCount: number;
  keptExistingCount: number;
  selectedCount: number;
  distinctSubjects: SubjectId[];
  estimatedBytes: number;
}

function sameCardContent(
  existing: Flashcard,
  incoming: { subject: SubjectId; front: string; back: string; source: string; tags: string[] }
): boolean {
  const existingTags = existing.tags ?? [];
  return (
    existing.subject === incoming.subject &&
    existing.front === incoming.front &&
    existing.back === incoming.back &&
    (existing.source ?? '') === incoming.source &&
    existingTags.length === incoming.tags.length &&
    existingTags.every((tag, index) => tag === incoming.tags[index])
  );
}

export function buildAnkiImportPlan(
  existingCards: readonly Flashcard[],
  parsed: AnkiParseResult,
  options: AnkiImportPlanOptions
): AnkiImportPlan {
  const selected = new Set(options.selectedDecks);
  const existingById = new Map<string, Flashcard>();
  for (const card of existingCards) existingById.set(card.id, card);
  const replacements = new Map<string, Flashcard>();
  const added: Flashcard[] = [];
  const updated: Flashcard[] = [];
  const distinctSubjects: SubjectId[] = [];
  const seenSubjects = new Set<SubjectId>();
  const processed = new Set<string>();
  let unchangedCount = 0;
  let keptExistingCount = 0;
  let selectedCount = 0;

  for (const draft of parsed.cards) {
    if (!selected.has(draft.deck)) continue;
    if (processed.has(draft.id)) continue;
    processed.add(draft.id);
    const subject = options.mapping[draft.deck] || options.defaultSubject;
    if (!subject) continue;
    selectedCount += 1;
    const source = `Anki · ${draft.deck}`;
    const tags = normalizeTags(draft.tags);
    const existing = existingById.get(draft.id);
    if (!existing) {
      added.push({
        id: draft.id,
        subject,
        front: draft.front,
        back: draft.back,
        source,
        tags,
        stability: 1,
        difficulty: 5,
        reps: 0,
        lapses: 0,
        dueDate: options.today,
      });
      if (!seenSubjects.has(subject)) {
        seenSubjects.add(subject);
        distinctSubjects.push(subject);
      }
      continue;
    }
    if (sameCardContent(existing, { subject, front: draft.front, back: draft.back, source, tags })) {
      unchangedCount += 1;
      continue;
    }
    if (options.updateExisting) {
      updated.push({
        ...existing,
        subject,
        front: draft.front,
        back: draft.back,
        source,
        tags,
      });
      replacements.set(existing.id, updated[updated.length - 1]);
      if (!seenSubjects.has(subject)) {
        seenSubjects.add(subject);
        distinctSubjects.push(subject);
      }
    } else {
      keptExistingCount += 1;
    }
  }

  const finalCards: Flashcard[] = [
    ...existingCards.map((card) => replacements.get(card.id) ?? card),
    ...added,
  ];
  const estimatedBytes = new TextEncoder().encode(JSON.stringify(finalCards)).length;
  return {
    finalCards,
    added,
    updated,
    newCount: added.length,
    updatedCount: updated.length,
    unchangedCount,
    keptExistingCount,
    selectedCount,
    distinctSubjects,
    estimatedBytes,
  };
}
