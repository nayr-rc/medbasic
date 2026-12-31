import type { PendingWrongQuestion } from './qbankStats';
import type { Question } from '../types';

/**
 * Caderno de erros imprimível (A4) — HTML autocontido e sem dependências externas.
 * O usuário salva em PDF pela janela de impressão do navegador (destino "Salvar como PDF").
 */

export interface ErrorNotebookReviewInfo {
  dueAt: number;
  intervalDays: number;
  isDue: boolean;
}

export interface ErrorNotebookEntry extends PendingWrongQuestion {
  review?: ErrorNotebookReviewInfo;
}

export interface ErrorNotebookOptions {
  /** Disciplinas para exibir o nome em vez do id. */
  subjects: readonly { id: string; name: string }[];
  /** Instante da geração (cabeçalho e prazos). */
  generatedAt?: Date;
  /** URL absoluta base para resolver imagens relativas (ex.: `https://site/medbasic/`). */
  baseUrl?: string;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveImageSrc(src: string, baseUrl?: string): string {
  if (/^https:\/\//i.test(src) || !baseUrl) return src;
  return `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}${src.replace(/^\/+/, '')}`;
}

function formatDate(value: string | number | Date, withTime = true): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function formatReviewLabel(review: ErrorNotebookReviewInfo | undefined, now: Date): string {
  if (!review) return '';
  const dueDate = formatDate(review.dueAt, false);
  if (review.isDue) return `Revisão D+${review.intervalDays} vencida (${dueDate})`;
  const diffMs = review.dueAt - now.getTime();
  const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  return `Revisão D+${review.intervalDays} em ${days} ${days === 1 ? 'dia' : 'dias'} (${dueDate})`;
}

function renderQuestionFigure(question: Question, baseUrl?: string): string {
  const image = question.image;
  if (!image) return '';
  const caption = [image.caption, image.credit].filter(Boolean).join(' · ');
  return `
      <figure class="figure">
        <img src="${escapeHtml(resolveImageSrc(image.src, baseUrl))}" alt="${escapeHtml(image.alt)}">
        ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}
      </figure>`;
}

function renderQuestionTable(question: Question): string {
  const table = question.table;
  if (!table) return '';
  const headers = table.headers
    .map((header) => `<th scope="col">${escapeHtml(header)}</th>`)
    .join('');
  const rows = table.rows
    .map(
      (row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
    )
    .join('');
  return `
      <table class="data-table">
        ${table.caption ? `<caption>${escapeHtml(table.caption)}</caption>` : ''}
        <thead><tr>${headers}</tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
}

function renderEntry(entry: ErrorNotebookEntry, index: number, options: ErrorNotebookOptions): string {
  const { question, lastAttempt } = entry;
  const now = options.generatedAt ?? new Date();
  const subjectName =
    options.subjects.find((subject) => subject.id === question.subject)?.name ?? question.subject;
  const metaParts = [
    escapeHtml(subjectName),
    question.topic ? escapeHtml(question.topic) : '',
    question.difficulty ? `Dificuldade: ${escapeHtml(question.difficulty)}` : '',
    `Erro em ${formatDate(lastAttempt.timestamp)}`,
  ].filter(Boolean);
  const reviewLabel = formatReviewLabel(entry.review, now);

  const optionsHtml = question.options
    .map((option, optionIndex) => {
      const letter = LETTERS[optionIndex] ?? String(optionIndex + 1);
      const isCorrect = optionIndex === question.correctIndex;
      const isChosenWrong = optionIndex === lastAttempt.selectedIndex && !isCorrect;
      const classes = ['option'];
      if (isCorrect) classes.push('option-correct');
      if (isChosenWrong) classes.push('option-wrong');
      const tag = isCorrect
        ? '<span class="tag tag-correct">gabarito</span>'
        : isChosenWrong
          ? '<span class="tag tag-wrong">sua resposta</span>'
          : '';
      return `<li class="${classes.join(' ')}"><span class="letter">${letter}</span><span class="option-text">${escapeHtml(option)}</span>${tag}</li>`;
    })
    .join('\n        ');

  const chosenLetter =
    lastAttempt.selectedIndex >= 0 && lastAttempt.selectedIndex < question.options.length
      ? LETTERS[lastAttempt.selectedIndex]
      : '—';
  const correctLetter = LETTERS[question.correctIndex] ?? String(question.correctIndex + 1);
  const references =
    question.references && question.references.length > 0
      ? `<p class="meta"><strong>Referências:</strong> ${question.references.map(escapeHtml).join(' · ')}</p>`
      : '';
  const source = question.source
    ? `<p class="meta"><strong>Fonte:</strong> ${escapeHtml(question.source)}</p>`
    : '';
  const reviewedBy = question.reviewedBy
    ? `<p class="meta">Revisado por ${escapeHtml(question.reviewedBy)}${question.reviewedAt ? ` em ${escapeHtml(question.reviewedAt)}` : ''}</p>`
    : '';

  return `
    <article class="entry">
      <header class="entry-header">
        <div class="entry-number">${index + 1}</div>
        <div class="entry-meta">
          <p class="meta">${metaParts.join(' · ')}</p>
          ${reviewLabel ? `<p class="meta meta-review">${escapeHtml(reviewLabel)}</p>` : ''}
        </div>
      </header>
      <p class="stem">${escapeHtml(question.stem)}</p>${renderQuestionFigure(question, options.baseUrl)}${renderQuestionTable(question)}
      <ol class="options">
        ${optionsHtml}
      </ol>
      <p class="answer-line">Sua resposta: <strong class="wrong-text">${chosenLetter}</strong> · Gabarito: <strong class="correct-text">${correctLetter}</strong></p>
      <div class="explanation">
        <h3>Comentário</h3>
        <p>${escapeHtml(question.explanation)}</p>
        ${source}
        ${references}
        ${reviewedBy}
      </div>
      <div class="notes">
        <span class="notes-label">Anotações</span>
        <div class="notes-lines"></div>
      </div>
    </article>`;
}

const NOTEBOOK_CSS = `
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    background: #f4f4f5;
    color: #18181b;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    font-size: 11.5pt;
    line-height: 1.5;
  }
  .sheet { max-width: 190mm; margin: 0 auto; padding: 14mm 0 20mm; }
  .doc-header { border-bottom: 2px solid #18181b; padding-bottom: 10px; margin-bottom: 18px; }
  .doc-header h1 { margin: 0; font-size: 20pt; line-height: 1.15; letter-spacing: -0.01em; }
  .doc-header p { margin: 6px 0 0; color: #52525b; font-size: 10pt; }
  .entry {
    background: #fff;
    border: 1px solid #d4d4d8;
    border-radius: 8px;
    padding: 14px 16px 12px;
    margin: 0 0 16px;
    break-inside: avoid-page;
  }
  .entry-header { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 8px; }
  .entry-number {
    flex: none; width: 26px; height: 26px; border-radius: 50%;
    background: #18181b; color: #fff; font-weight: 700; font-size: 10.5pt;
    display: flex; align-items: center; justify-content: center;
  }
  .entry-meta { min-width: 0; }
  .meta { margin: 0; color: #52525b; font-size: 9.5pt; line-height: 1.4; }
  .meta-review { color: #b91c1c; font-weight: 600; margin-top: 2px; }
  .stem { margin: 8px 0 10px; white-space: pre-line; font-size: 12pt; font-weight: 600; line-height: 1.45; }
  .figure { margin: 0 0 10px; text-align: center; break-inside: avoid; }
  .figure img { max-width: 100%; max-height: 250px; border-radius: 6px; border: 1px solid #d4d4d8; object-fit: contain; }
  .figure figcaption { margin-top: 4px; color: #52525b; font-size: 9pt; }
  .data-table { width: 100%; border-collapse: collapse; margin: 0 0 10px; font-size: 10pt; break-inside: avoid; }
  .data-table caption { text-align: left; font-size: 9pt; color: #52525b; padding-bottom: 4px; }
  .data-table th, .data-table td { border: 1px solid #d4d4d8; padding: 5px 8px; text-align: left; vertical-align: top; }
  .data-table th { background: #f4f4f5; font-weight: 600; }
  .options { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 4px; }
  .option { display: flex; gap: 8px; align-items: baseline; border: 1px solid #e4e4e7; border-radius: 6px; padding: 5px 8px; }
  .option .letter { font-weight: 700; min-width: 14px; }
  .option .option-text { flex: 1; }
  .option-correct { border-color: #15803d; background: #f0fdf4; }
  .option-wrong { border-color: #b91c1c; background: #fef2f2; }
  .tag { flex: none; font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 1px 6px; border-radius: 999px; }
  .tag-correct { background: #dcfce7; color: #166534; }
  .tag-wrong { background: #fee2e2; color: #991b1b; }
  .answer-line { margin: 0 0 10px; font-size: 10.5pt; }
  .wrong-text { color: #b91c1c; }
  .correct-text { color: #15803d; }
  .explanation { border-left: 3px solid #18181b; padding: 2px 0 2px 12px; margin-bottom: 12px; }
  .explanation h3 { margin: 0 0 4px; font-size: 10pt; text-transform: uppercase; letter-spacing: 0.04em; color: #3f3f46; }
  .explanation p { margin: 0 0 6px; white-space: pre-line; }
  .explanation .meta { margin: 4px 0 0; }
  .notes { border-top: 1px dashed #a1a1aa; padding-top: 6px; }
  .notes-label { font-size: 9pt; font-weight: 600; color: #52525b; text-transform: uppercase; letter-spacing: 0.04em; }
  .notes-lines { height: 44px; background: repeating-linear-gradient(to bottom, transparent 0, transparent 21px, #d4d4d8 21px, #d4d4d8 22px); }
  .empty { padding: 24px; text-align: center; color: #52525b; border: 1px dashed #a1a1aa; border-radius: 8px; }
  @media print {
    body { background: #fff; }
    .sheet { max-width: none; padding: 0; }
    .entry { border-color: #a1a1aa; }
    .doc-header, .entry, .options, .explanation { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

export function buildErrorNotebookHtml(
  entries: readonly ErrorNotebookEntry[],
  options: ErrorNotebookOptions
): string {
  const generatedAt = options.generatedAt ?? new Date();
  const title = 'Caderno de erros — MedBasic Hub';
  const header = `
    <header class="doc-header">
      <h1>Caderno de erros</h1>
      <p>MedBasic Hub · ${entries.length} ${entries.length === 1 ? 'questão para revisar' : 'questões para revisar'} · gerado em ${escapeHtml(formatDate(generatedAt))}</p>
    </header>`;
  const body =
    entries.length === 0
      ? '<p class="empty">Nenhuma questão errada pendente.</p>'
      : entries.map((entry, index) => renderEntry(entry, index, options)).join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${NOTEBOOK_CSS}</style>
</head>
<body>
  <main class="sheet">${header}
${body}
  </main>
</body>
</html>`;
}

/**
 * Abre a janela de impressão do navegador (de onde o usuário escolhe "Salvar como PDF")
 * usando um iframe oculto, sem bloquear pop-ups.
 */
export function printHtmlDocument(html: string, title = 'Caderno de erros'): void {
  const previous = document.getElementById('medbasic-print-frame');
  previous?.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'medbasic-print-frame';
  iframe.title = title;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  Object.assign(iframe.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
  });
  iframe.srcdoc = html;

  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) return;
    frameWindow.document.title = title;
    const cleanup = () => window.setTimeout(() => iframe.remove(), 300);
    frameWindow.addEventListener('afterprint', cleanup, { once: true });
    frameWindow.focus();
    frameWindow.print();
  };

  document.body.appendChild(iframe);
}
