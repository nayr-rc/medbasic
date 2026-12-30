/**
 * Changelog editorial do banco de questões e dos flashcards.
 * Cada entrada é exibida na errata ("Errata e correções") dentro do app.
 */
export interface ChangelogEntry {
  id: string;
  /** Data ISO (YYYY-MM-DD). */
  date: string;
  kind: 'correcao' | 'conteudo' | 'recurso';
  title: string;
  description: string;
}

export const CHANGELOG_KIND_LABELS: Record<ChangelogEntry['kind'], string> = {
  correcao: 'Correção',
  conteudo: 'Conteúdo novo',
  recurso: 'Novo recurso',
};

export const CONTENT_CHANGELOG: ChangelogEntry[] = [
  {
    id: '2026-12-30-questoes-imagem-tabela',
    date: '2026-12-30',
    kind: 'conteudo',
    title: 'Suporte a questões com imagem e tabela',
    description:
      'O QBank pode exibir imagens, tabelas estruturadas, referências bibliográficas e selo de revisão nos itens que incluem esses dados.',
  },
  {
    id: '2026-12-30-relatos-errata',
    date: '2026-12-30',
    kind: 'recurso',
    title: 'Reportar erro, selo de revisão e errata',
    description:
      'Questões e flashcards ganharam o botão "Reportar erro" (motivo, descrição e sugestão). Os relatos ficam salvos na sua conta, podem ser consultados na errata junto com o changelog de correções, e cada item pode exibir fonte, referências bibliográficas e o selo "Revisado por".',
  },
  {
    id: '2026-12-30-flashcards-imagem',
    date: '2026-12-30',
    kind: 'recurso',
    title: 'Flashcards com imagem e Image Occlusion',
    description:
      'Agora dá para criar cards com imagem na frente ou no verso e cards de Image Occlusion (regiões ocultas desenhadas sobre a imagem). As imagens ficam no IndexedDB do navegador e, com conta, são sincronizadas pelo Supabase Storage.',
  },
  {
    id: '2026-12-29-gabaritos-comentados',
    date: '2026-12-29',
    kind: 'correcao',
    title: 'Gabaritos comentados corrigidos',
    description:
      'Revisão de 27 trechos de gabarito e comentário em 10 arquivos do banco (anatomia, bioquímica, embriologia, farmacologia, patologia e banco geral). Questões já salvas no navegador recebem automaticamente a versão corrigida ao abrir o app.',
  },
];
