import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildErrorNotebookHtml,
  escapeHtml,
  type ErrorNotebookEntry,
} from '../src/lib/errorNotebook.ts';
import type { Question } from '../src/types/index.ts';

const question: Question = {
  id: 'q-teste-caderno',
  subject: 'anatomia',
  difficulty: 'Média',
  topic: 'Trauma do membro superior',
  stem: 'Qual osso <fratura> com mais frequência?\nMarque a alternativa correta.',
  options: ['Escafoide', 'Semilunar', 'Piramidal', 'Pisiforme'],
  correctIndex: 0,
  explanation: 'O escafoide fratura após queda com a mão espalmada.',
  source: 'Questão inédita · Teste',
  image: {
    src: 'radiology/rx-mao.webp',
    alt: 'Radiografia de mão',
    caption: 'Mão esquerda',
    credit: 'CC0',
  },
  table: {
    caption: 'Resumo',
    headers: ['Osso', 'Nota'],
    rows: [['Escafoide', 'Mais fraturado']],
  },
  references: ['Moore, Anatomia Orientada para a Clínica', 'Rockwood & Green'],
  reviewedBy: 'Revisão editorial',
  reviewedAt: '2026-12-30',
};

const entry: ErrorNotebookEntry = {
  question,
  lastAttempt: {
    questionId: question.id,
    selectedIndex: 1,
    isCorrect: false,
    timestamp: '2026-12-29T18:00:00.000Z',
  },
  review: {
    dueAt: Date.parse('2026-12-30T18:00:00.000Z'),
    intervalDays: 1,
    isDue: true,
  },
};

const subjects = [{ id: 'anatomia', name: 'Anatomia' }];

test('escapeHtml neutraliza os caracteres especiais', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('buildErrorNotebookHtml gera documento A4 completo com questão, gabarito e comentário', () => {
  const html = buildErrorNotebookHtml([entry], {
    subjects,
    generatedAt: new Date('2026-12-30T12:00:00.000Z'),
    baseUrl: 'https://example.com/medbasic/',
  });

  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<html lang="pt-BR">'));
  assert.ok(html.includes('@page { size: A4;'));
  assert.ok(html.includes('<title>Caderno de erros — MedBasic Hub</title>'));
  assert.ok(html.includes('Caderno de erros</h1>'));
  assert.ok(html.includes('1 questão para revisar'));

  // Enunciado escapado e com quebras preservadas por CSS.
  assert.ok(html.includes('Qual osso &lt;fratura&gt; com mais frequência?\nMarque a alternativa correta.'));
  // Metadados e disciplina.
  assert.ok(html.includes('Anatomia'));
  assert.ok(html.includes('Trauma do membro superior'));
  assert.ok(html.includes('Revisão D+1 vencida'));
  // Imagem resolvida para URL absoluta e com legenda/crédito.
  assert.ok(html.includes('src="https://example.com/medbasic/radiology/rx-mao.webp"'));
  assert.ok(html.includes('alt="Radiografia de mão"'));
  assert.ok(html.includes('Mão esquerda · CC0'));
  // Tabela com cabeçalho e células.
  assert.ok(html.includes('<caption>Resumo</caption>'));
  assert.ok(html.includes('<th scope="col">Osso</th>'));
  assert.ok(html.includes('<td>Mais fraturado</td>'));
  // Alternativas: correta e escolhida errada destacadas.
  assert.match(html, /class="option option-correct"[^>]*>.*?Escafoide.*?gabarito/s);
  assert.match(html, /class="option option-wrong"[^>]*>.*?Semilunar.*?sua resposta/s);
  assert.ok(html.includes('Sua resposta: <strong class="wrong-text">B</strong>'));
  assert.ok(html.includes('Gabarito: <strong class="correct-text">A</strong>'));
  // Comentário, fonte, referências e selo de revisão.
  assert.ok(html.includes('O escafoide fratura após queda com a mão espalmada.'));
  assert.ok(html.includes('Questão inédita · Teste'));
  assert.ok(html.includes('Moore, Anatomia Orientada para a Clínica · Rockwood &amp; Green'));
  assert.ok(html.includes('Revisado por Revisão editorial em 2026-12-30'));
  // Espaço para anotações.
  assert.ok(html.includes('Anotações'));
});

test('buildErrorNotebookHtml mostra revisão futura, escapa entradas e aceita lista vazia', () => {
  const scheduled = buildErrorNotebookHtml(
    [
      {
        ...entry,
        question: {
          ...question,
          stem: '<script>alert(1)</script>',
          image: undefined,
          table: undefined,
          source: undefined,
          references: undefined,
          reviewedBy: undefined,
          reviewedAt: undefined,
        },
        review: {
          dueAt: Date.parse('2027-01-02T12:00:00.000Z'),
          intervalDays: 7,
          isDue: false,
        },
      },
    ],
    {
      subjects: [{ id: 'anatomia', name: 'Anatomia <Geral>' }],
      generatedAt: new Date('2026-12-31T12:00:00.000Z'),
    }
  );
  assert.ok(!scheduled.includes('<script>alert(1)</script>'));
  assert.ok(scheduled.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(scheduled.includes('Anatomia &lt;Geral&gt;'));
  assert.ok(scheduled.includes('Revisão D+7 em 2 dias'));
  assert.ok(!scheduled.includes('<figure'));

  const empty = buildErrorNotebookHtml([], { subjects });
  assert.ok(empty.includes('Nenhuma questão errada pendente.'));
  assert.ok(empty.includes('0 questões para revisar'));
});
