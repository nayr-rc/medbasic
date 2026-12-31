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
    id: '2026-12-30-agenda-ics-caderno-erros',
    date: '2026-12-30',
    kind: 'recurso',
    title: 'Agenda em .ics, caderno de erros em PDF e questão oficial na página inicial',
    description:
      'A Agenda acadêmica exporta um arquivo .ics compatível com Google Agenda, Outlook e Apple Calendário, com os lembretes de 3, 2 e 1 dia e de 1 hora antes. No QBank, o botão "Caderno de erros (PDF)" gera uma versão A4 para imprimir ou salvar em PDF com as questões erradas, gabarito, comentário e espaço para anotações. Na página inicial, a questão oficial do Enamed pode ser respondida sem login e agora é possível avançar para outras questões oficiais.',
  },
  {
    id: '2026-12-30-lote-imagem-tabela',
    date: '2026-12-30',
    kind: 'conteudo',
    title: 'Novas questões do Enamed com imagem e tabela',
    description:
      'Quatro questões de anatomia com radiografias (mão, tórax, joelho e cotovelo) e cinco com tabelas (gasometria, meia-vida, antimicrobianos, arcos faríngeos e receptores) foram adicionadas ao banco, com gabarito comentado, referências e créditos das imagens.',
  },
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
