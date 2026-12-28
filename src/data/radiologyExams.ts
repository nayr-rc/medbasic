export interface RadiologyExam {
  id: string;
  name: string;
  detail: string;
  /** Tamanho aproximado do download, em MB (somente tomografias). */
  megabytes?: number;
  teachingPoint: string;
}

export const XRAY_EXAM: RadiologyExam = {
  id: 'rx-torax',
  name: 'Raio X de tórax',
  detail: 'Projeção frontal simulada',
  teachingPoint:
    'Leia sempre na mesma ordem: vias aéreas, ossos, coração e mediastino, diafragma e pleura, depois os pulmões. O lado direito do paciente fica à esquerda da imagem.',
};

export const CT_EXAMS: RadiologyExam[] = [
  {
    id: 'cranio',
    name: 'Crânio',
    detail: 'TC sem contraste',
    megabytes: 0.9,
    teachingPoint:
      'Sem contraste, osso e sangue agudo aparecem claros, e o liquor, escuro. A substância cinzenta é um pouco mais clara que a branca. Troque para a janela de osso para ver a base do crânio.',
  },
  {
    id: 'pescoco',
    name: 'Pescoço',
    detail: 'Angiotomografia',
    megabytes: 1.5,
    teachingPoint:
      'Com contraste arterial, as carótidas brilham. A veia jugular interna costuma ficar lateral à carótida. Suba do arco aórtico até a orofaringe para acompanhar cada vaso.',
  },
  {
    id: 'torax',
    name: 'Tórax',
    detail: 'TC com contraste, fase venosa',
    megabytes: 6.7,
    teachingPoint:
      'Use a janela de pulmão para lobos e brônquios e a de mediastino para vasos e coração. O átrio esquerdo é a câmara mais posterior; o ventrículo direito, a mais anterior.',
  },
  {
    id: 'abdome',
    name: 'Abdome e pelve',
    detail: 'TC com contraste, fase portal',
    megabytes: 7.3,
    teachingPoint:
      'Na fase portal, fígado e veia porta ficam bem realçados. Desça pela aorta para encontrar, em ordem, o tronco celíaco, a artéria mesentérica superior e a bifurcação.',
  },
];

export interface XrayPoint {
  id: string;
  name: string;
  /** Posição em % da imagem. */
  x: number;
  y: number;
  hint: string;
}

export const XRAY_POINTS: XrayPoint[] = [
  { id: 'traqueia', name: 'Traqueia', x: 47.8, y: 10.5, hint: 'Coluna de ar na linha média, sobreposta à coluna vertebral.' },
  { id: 'clavicula-d', name: 'Clavícula direita', x: 23, y: 5, hint: 'Compare a distância das clavículas à linha média para avaliar a rotação.' },
  { id: 'arco-aortico', name: 'Arco aórtico (botão aórtico)', x: 55.2, y: 32, hint: 'Primeira saliência do contorno esquerdo do mediastino.' },
  { id: 'hilo-d', name: 'Hilo pulmonar direito', x: 35.8, y: 42.5, hint: 'Formado sobretudo pelas artérias pulmonares e veias superiores.' },
  { id: 'hilo-e', name: 'Hilo pulmonar esquerdo', x: 60.8, y: 40, hint: 'Costuma ficar um pouco mais alto que o direito.' },
  { id: 'atrio-d', name: 'Borda cardíaca direita (átrio direito)', x: 37.6, y: 55, hint: 'Aparece à esquerda de quem olha a imagem.' },
  { id: 'ventriculo-e', name: 'Borda cardíaca esquerda (ventrículo esquerdo)', x: 70.5, y: 62, hint: 'Forma a parte inferior do contorno e o ápice do coração.' },
  { id: 'cupula-d', name: 'Cúpula diafragmática direita', x: 27, y: 72, hint: 'Fica sobre o fígado.' },
  { id: 'cupula-e', name: 'Cúpula diafragmática esquerda', x: 74, y: 70, hint: 'Em geral, fica um pouco mais baixa que a direita; a altura varia.' },
  { id: 'costofrenico-d', name: 'Seio costofrênico direito', x: 12.4, y: 85, hint: 'Ângulo agudo entre o diafragma e a parede; perde a ponta quando há derrame pleural.' },
  { id: 'costofrenico-e', name: 'Seio costofrênico esquerdo', x: 87.5, y: 78.5, hint: 'Procure o mesmo ângulo livre do outro lado.' },
];
