import type { Question, QuestionImage, QuestionTable } from '../types';

/** Resolve caminhos relativos do banco (em `public/`) respeitando o base do Vite. */
function resolveQuestionImageSrc(src: string): string {
  if (/^https:\/\//i.test(src)) return src;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${src.replace(/^\/+/, '')}`;
}

export function QuestionFigure({ image }: { image: QuestionImage }) {
  return (
    <figure className="mb-6">
      <img
        src={resolveQuestionImageSrc(image.src)}
        alt={image.alt}
        className="max-h-[420px] w-full rounded-lg border border-line bg-paper object-contain"
      />
      {(image.caption || image.credit) && (
        <figcaption className="mt-2 text-xs text-muted">
          {[image.caption, image.credit].filter(Boolean).join(' · ')}
        </figcaption>
      )}
    </figure>
  );
}

export function QuestionTableBlock({ table }: { table: QuestionTable }) {
  return (
    <div className="mb-6 overflow-x-auto rounded-lg border border-line">
      <table className="w-full border-collapse text-sm">
        {table.caption && (
          <caption className="border-b border-line px-3 py-2 text-left text-xs font-medium text-muted">
            {table.caption}
          </caption>
        )}
        <thead>
          <tr>
            {table.headers.map((header, index) => (
              <th
                key={index}
                scope="col"
                className="border-b border-line px-3 py-2 text-left font-semibold text-ink"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="odd:bg-paper/60">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-b border-line px-3 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Bloco comum de imagem + tabela do enunciado, usado no QBank, no simulado e na landing. */
export function QuestionMedia({ question }: { question: Pick<Question, 'image' | 'table'> }) {
  if (!question.image && !question.table) return null;
  return (
    <>
      {question.image && <QuestionFigure image={question.image} />}
      {question.table && <QuestionTableBlock table={question.table} />}
    </>
  );
}
