/**
 * Cortes axiais da TC de tórax usados na página inicial (public/landing/torax-cortes.webp).
 * Gerados a partir do exame `torax` da Radioanatomia, um a cada 9 mm, de baixo para cima.
 */
export const CT_SHEET = { columns: 5, rows: 5, width: 526, height: 400 };

export type CtTone = 'arteria' | 'veia' | 'via-aerea' | 'esofago' | 'veia-pulmonar';

export interface CtFrame {
  level: string;
  structures: [string, CtTone][];
}

const AORTA: [string, CtTone] = ['Aorta', 'arteria'];
const VCI: [string, CtTone] = ['Veia cava inferior', 'veia'];
const VCS: [string, CtTone] = ['Veia cava superior', 'veia'];
const ESOFAGO: [string, CtTone] = ['Esôfago', 'esofago'];
const PULMONARES: [string, CtTone] = ['Veias pulmonares', 'veia-pulmonar'];
const BRONQUIOS: [string, CtTone] = ['Brônquios', 'via-aerea'];
const TRAQUEIA: [string, CtTone] = ['Traqueia', 'via-aerea'];
const BRAQUIOCEFALICO: [string, CtTone] = ['Tronco braquiocefálico', 'arteria'];
const CAROTIDAS: [string, CtTone] = ['Carótidas comuns', 'arteria'];
const SUBCLAVIAS: [string, CtTone] = ['Subclávias', 'arteria'];
const CAROTIDA_E: [string, CtTone] = ['Carótida comum esquerda', 'arteria'];
const VV_BRAQUIOCEFALICAS: [string, CtTone] = ['Veias braquiocefálicas', 'veia'];

const repeat = (count: number, level: string, structures: CtFrame['structures']): CtFrame[] =>
  Array.from({ length: count }, () => ({ level, structures }));

export const CT_FRAMES: CtFrame[] = [
  ...repeat(3, 'Cúpula do diafragma', [AORTA, VCI, ESOFAGO]),
  ...repeat(2, 'Quatro câmaras', [AORTA, VCI, ESOFAGO]),
  ...repeat(2, 'Quatro câmaras', [AORTA, ESOFAGO]),
  ...repeat(2, 'Átrio esquerdo', [AORTA, PULMONARES, ESOFAGO]),
  ...repeat(1, 'Átrio esquerdo', [AORTA, VCS, PULMONARES, ESOFAGO]),
  ...repeat(3, 'Tronco pulmonar', [AORTA, VCS, BRONQUIOS, PULMONARES, ESOFAGO]),
  ...repeat(1, 'Tronco pulmonar', [AORTA, VCS, BRONQUIOS, ESOFAGO]),
  ...repeat(1, 'Carina', [AORTA, VCS, TRAQUEIA, ESOFAGO]),
  ...repeat(3, 'Arco aórtico', [AORTA, VCS, TRAQUEIA, ESOFAGO]),
  ...repeat(1, 'Ramos do arco aórtico', [BRAQUIOCEFALICO, CAROTIDA_E, VCS, TRAQUEIA, ESOFAGO]),
  ...repeat(3, 'Ramos do arco aórtico', [BRAQUIOCEFALICO, CAROTIDA_E, VV_BRAQUIOCEFALICAS, TRAQUEIA, ESOFAGO]),
  ...repeat(2, 'Abertura superior do tórax', [CAROTIDAS, SUBCLAVIAS, VV_BRAQUIOCEFALICAS, TRAQUEIA, ESOFAGO]),
  ...repeat(1, 'Abertura superior do tórax', [CAROTIDAS, SUBCLAVIAS, TRAQUEIA, ESOFAGO]),
];
