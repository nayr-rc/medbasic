export interface RadiologyExam {
  id: string;
  name: string;
  detail: string;
  teachingPoint: string;
}

/** Exame em cortes (tomografia ou ressonância), lido de `public/radiology/<id>`. */
export interface VolumeExam extends RadiologyExam {
  /** Tamanho aproximado do download, em MB. */
  megabytes: number;
}

export interface XrayPoint {
  id: string;
  name: string;
  /** Posição em % da imagem. */
  x: number;
  y: number;
  hint: string;
}

/** Radiografia única: `public/radiology/<id>.webp`. */
export interface XrayExam extends RadiologyExam {
  alt: string;
  width: number;
  height: number;
  /** Mostra D e E nas laterais (somente imagens do tronco). */
  sides?: boolean;
  points: XrayPoint[];
}

export const XRAY_EXAMS: XrayExam[] = [
  {
    id: 'rx-torax',
    name: 'Tórax',
    detail: 'Projeção frontal simulada',
    alt: 'Radiografia frontal de tórax, simulada a partir de uma tomografia',
    width: 1052,
    height: 920,
    sides: true,
    teachingPoint:
      'Leia sempre na mesma ordem: vias aéreas, ossos, coração e mediastino, diafragma e pleura, depois os pulmões. O lado direito do paciente fica à esquerda da imagem.',
    points: [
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
    ],
  },
  {
    id: 'rx-mao',
    name: 'Mão e punho',
    detail: 'Mão esquerda, frente',
    alt: 'Radiografia normal da mão esquerda, vista de frente',
    width: 1056,
    height: 1500,
    teachingPoint:
      'Conte os ossos do carpo em duas fileiras. A proximal, do polegar para o 5º dedo: escafoide, semilunar, piramidal e pisiforme. A distal: trapézio, trapezoide, capitato e hamato.',
    points: [
      { id: 'falange-distal', name: 'Falange distal do 3º dedo', x: 45.6, y: 6.8, hint: 'A ponta alargada é a tuberosidade da falange distal.' },
      { id: 'falange-media', name: 'Falange média do 3º dedo', x: 44.9, y: 18.2, hint: 'O polegar não tem falange média.' },
      { id: 'falange-proximal', name: 'Falange proximal do 3º dedo', x: 43.1, y: 34.7, hint: 'Articula-se com a cabeça do metacarpo.' },
      { id: 'cabeca-mc3', name: 'Cabeça do 3º metacarpo', x: 42.6, y: 47.0, hint: 'Forma o nó do dedo quando a mão está fechada.' },
      { id: 'mc5', name: '5º metacarpo', x: 21.5, y: 61.0, hint: 'O colo é local comum de fratura por soco.' },
      { id: 'mc1', name: '1º metacarpo', x: 64.1, y: 71.8, hint: 'Mais curto e mais móvel que os outros; articula-se com o trapézio.' },
      { id: 'sesamoide', name: 'Osso sesamoide do polegar', x: 68.9, y: 61.9, hint: 'Pequeno osso dentro de tendão. É normal, não é fragmento de fratura.' },
      { id: 'hamato', name: 'Hamato', x: 30.1, y: 77.3, hint: 'O anel claro sobre ele é o hâmulo (gancho), visto de frente.' },
      { id: 'capitato', name: 'Capitato', x: 36.4, y: 78.6, hint: 'O maior osso do carpo, no centro, alinhado ao 3º metacarpo.' },
      { id: 'trapezoide', name: 'Trapezoide', x: 44.3, y: 76.7, hint: 'Fica na base do 2º metacarpo e aparece parcialmente sobreposto ao trapézio.' },
      { id: 'trapezio', name: 'Trapézio', x: 50.8, y: 78.6, hint: 'Fica na base do polegar.' },
      { id: 'escafoide', name: 'Escafoide', x: 42.0, y: 83.3, hint: 'O osso do carpo que mais fratura. Dor na tabaqueira anatômica pede atenção.' },
      { id: 'semilunar', name: 'Semilunar', x: 32.2, y: 85.7, hint: 'Articula-se com o rádio; é o osso do carpo que mais luxa.' },
      { id: 'piramidal', name: 'Piramidal', x: 27.7, y: 83.3, hint: 'Fica atrás do pisiforme nesta incidência.' },
      { id: 'pisiforme', name: 'Pisiforme', x: 24.3, y: 79.4, hint: 'Sobreposto ao piramidal; é um sesamoide no tendão do flexor ulnar do carpo.' },
      { id: 'estiloide-radio', name: 'Processo estiloide do rádio', x: 48.2, y: 86.4, hint: 'Vai mais distal que o da ulna.' },
      { id: 'estiloide-ulna', name: 'Processo estiloide da ulna', x: 21.6, y: 87.6, hint: 'Ponta óssea no lado do 5º dedo.' },
    ],
  },
  {
    id: 'rx-cotovelo-ap',
    name: 'Cotovelo, frente',
    detail: 'Cotovelo esquerdo, anteroposterior',
    alt: 'Radiografia normal do cotovelo esquerdo em anteroposterior',
    width: 1009,
    height: 1500,
    teachingPoint:
      'O capítulo articula-se com o rádio, e a tróclea, com a ulna. O epicôndilo medial é o mais saliente.',
    points: [
      { id: 'umero', name: 'Diáfise do úmero', x: 61.5, y: 8.4, hint: 'Note a cortical branca e o canal medular mais escuro.' },
      { id: 'epicondilo-m', name: 'Epicôndilo medial', x: 15.8, y: 28.3, hint: 'Mais saliente que o lateral. O nervo ulnar passa por trás dele.' },
      { id: 'epicondilo-l', name: 'Epicôndilo lateral', x: 69.6, y: 39.7, hint: 'Origem comum dos extensores do antebraço.' },
      { id: 'fossa-olecrano', name: 'Fossa do olécrano', x: 44.5, y: 29.6, hint: 'Área mais escura, porque o osso é fino; recebe o olécrano na extensão.' },
      { id: 'olecrano', name: 'Olécrano', x: 32.8, y: 34.5, hint: 'Aparece sobreposto à tróclea nesta incidência.' },
      { id: 'capitulo', name: 'Capítulo do úmero', x: 60.7, y: 45.2, hint: 'Superfície arredondada que se articula com o rádio.' },
      { id: 'coronoide', name: 'Processo coronoide da ulna', x: 36.0, y: 48.1, hint: 'Fica logo abaixo da tróclea.' },
      { id: 'cabeca-radio', name: 'Cabeça do rádio', x: 56.3, y: 52.9, hint: 'Deve apontar para o capítulo em qualquer incidência.' },
      { id: 'colo-radio', name: 'Colo do rádio', x: 53.8, y: 58.9, hint: 'Estreitamento abaixo da cabeça.' },
      { id: 'tuberosidade-radio', name: 'Tuberosidade do rádio', x: 44.5, y: 67.9, hint: 'Inserção do bíceps braquial.' },
      { id: 'ulna', name: 'Diáfise da ulna', x: 35.6, y: 83.7, hint: 'Osso medial do antebraço.' },
    ],
  },
  {
    id: 'rx-cotovelo-perfil',
    name: 'Cotovelo, perfil',
    detail: 'Cotovelo esquerdo, perfil',
    alt: 'Radiografia normal do cotovelo esquerdo em perfil',
    width: 1479,
    height: 1500,
    teachingPoint:
      'Trace duas linhas: a do eixo do rádio e a da cortical anterior do úmero. As duas devem passar pelo capítulo. Se não passam, suspeite de luxação ou fratura.',
    points: [
      { id: 'umero', name: 'Diáfise do úmero', x: 75.6, y: 18.9, hint: 'A linha da cortical anterior deve cruzar o terço médio do capítulo.' },
      { id: 'condilos', name: 'Capítulo e tróclea sobrepostos', x: 69.4, y: 74.1, hint: 'No perfil verdadeiro, formam círculos quase concêntricos.' },
      { id: 'cabeca-radio', name: 'Cabeça do rádio', x: 56.5, y: 68.4, hint: 'Uma linha pelo eixo do rádio deve passar pelo capítulo.' },
      { id: 'coronoide', name: 'Processo coronoide da ulna', x: 57.8, y: 75.7, hint: 'Aparece como um triângulo, sobreposto à cabeça do rádio.' },
      { id: 'tuberosidade-radio', name: 'Tuberosidade do rádio', x: 32.8, y: 69.2, hint: 'Elevação onde se insere o bíceps braquial.' },
      { id: 'olecrano', name: 'Olécrano', x: 73.3, y: 87.6, hint: 'Forma a ponta do cotovelo; inserção do tríceps.' },
      { id: 'ulna', name: 'Diáfise da ulna', x: 21.4, y: 86.3, hint: 'Osso posterior nesta posição.' },
    ],
  },
  {
    id: 'rx-joelho-ap',
    name: 'Joelho, frente',
    detail: 'Joelho direito, anteroposterior',
    alt: 'Radiografia normal do joelho direito em anteroposterior',
    width: 813,
    height: 1500,
    teachingPoint:
      'A fíbula indica o lado lateral. Compare os dois espaços articulares: devem ter altura parecida.',
    points: [
      { id: 'femur', name: 'Diáfise distal do fêmur', x: 47.7, y: 12.2, hint: 'Alarga-se para formar os côndilos.' },
      { id: 'patela', name: 'Patela', x: 51.8, y: 31.8, hint: 'Sobreposta ao fêmur; aparece como uma área mais clara.' },
      { id: 'epicondilo-l', name: 'Epicôndilo lateral do fêmur', x: 17.1, y: 37.3, hint: 'Neste joelho direito, o lado lateral está à esquerda da imagem, junto da fíbula.' },
      { id: 'epicondilo-m', name: 'Epicôndilo medial do fêmur', x: 82.4, y: 35.6, hint: 'Origem do ligamento colateral tibial.' },
      { id: 'condilo-l', name: 'Côndilo lateral do fêmur', x: 26.6, y: 44.3, hint: 'Apoia-se no planalto tibial lateral.' },
      { id: 'condilo-m', name: 'Côndilo medial do fêmur', x: 70.9, y: 44.9, hint: 'Apoia-se no planalto tibial medial.' },
      { id: 'eminencia', name: 'Eminência intercondilar', x: 46.2, y: 49.1, hint: 'Tem dois tubérculos. Os ligamentos cruzados se inserem perto dela.' },
      { id: 'espaco-m', name: 'Espaço articular medial', x: 68.8, y: 50.8, hint: 'Parece vazio porque cartilagem e menisco não aparecem no raio X. Estreita na artrose.' },
      { id: 'planalto-l', name: 'Planalto tibial lateral', x: 24.6, y: 54.0, hint: 'Local comum de fratura por impacto.' },
      { id: 'cabeca-fibula', name: 'Cabeça da fíbula', x: 12.6, y: 67.4, hint: 'O nervo fibular comum contorna o colo, logo abaixo.' },
      { id: 'tibia', name: 'Diáfise da tíbia', x: 48.7, y: 82.6, hint: 'Suporta quase toda a carga da perna.' },
    ],
  },
  {
    id: 'rx-joelho-perfil',
    name: 'Joelho, perfil',
    detail: 'Joelho direito, perfil',
    alt: 'Radiografia do joelho direito em perfil, com mínimo osteófito na patela',
    width: 856,
    height: 1500,
    teachingPoint:
      'Procure a patela na frente e a fíbula atrás. Derrame articular aparece acima da patela, entre ela e o fêmur.',
    points: [
      { id: 'femur', name: 'Diáfise distal do fêmur', x: 59.3, y: 13.2, hint: 'A face anterior está à esquerda da imagem.' },
      { id: 'patela', name: 'Patela', x: 15.3, y: 37.2, hint: 'Maior sesamoide do corpo, dentro do tendão do quadríceps.' },
      { id: 'condilos', name: 'Côndilos do fêmur sobrepostos', x: 57.4, y: 39.9, hint: 'Quase coincidem quando o perfil está bem posicionado.' },
      { id: 'hoffa', name: 'Coxim gorduroso infrapatelar (Hoffa)', x: 32.5, y: 48.6, hint: 'Gordura é mais escura que músculo e líquido.' },
      { id: 'planalto', name: 'Planalto tibial', x: 60.2, y: 51.0, hint: 'Superfície articular superior da tíbia.' },
      { id: 'tuberosidade', name: 'Tuberosidade da tíbia', x: 39.0, y: 65.7, hint: 'Inserção do ligamento da patela.' },
      { id: 'cabeca-fibula', name: 'Cabeça da fíbula', x: 78.6, y: 56.7, hint: 'Fica posterior e lateral à tíbia.' },
      { id: 'tibia', name: 'Diáfise da tíbia', x: 63.1, y: 78.2, hint: 'A margem anterior forma a canela.' },
    ],
  },
  {
    id: 'rx-pe-ap',
    name: 'Pé, frente',
    detail: 'Pé direito, dorsoplantar',
    alt: 'Radiografia normal do pé direito em incidência dorsoplantar',
    width: 648,
    height: 1500,
    teachingPoint:
      'O 1º e o 2º metatarsos devem se alinhar com os cuneiformes medial e intermédio. Desvio nessa linha sugere lesão de Lisfranc.',
    points: [
      { id: 'hallux-distal', name: 'Falange distal do hálux', x: 22.6, y: 8.3, hint: 'O hálux tem só duas falanges.' },
      { id: 'hallux-proximal', name: 'Falange proximal do hálux', x: 19.8, y: 19.0, hint: 'Articula-se com a cabeça do 1º metatarso.' },
      { id: 'sesamoide-m', name: 'Sesamoide medial do hálux', x: 17.5, y: 29.4, hint: 'Dentro do tendão do flexor curto do hálux.' },
      { id: 'sesamoide-l', name: 'Sesamoide lateral do hálux', x: 29.8, y: 30.1, hint: 'Não confunda com fratura.' },
      { id: 'mt1', name: '1º metatarso', x: 27.0, y: 41.5, hint: 'O mais curto e o mais espesso.' },
      { id: 'mt5', name: '5º metatarso', x: 79.1, y: 46.4, hint: 'Fica na borda lateral do pé.' },
      { id: 'base-mt5', name: 'Tuberosidade da base do 5º metatarso', x: 74.6, y: 61.6, hint: 'Inserção do fibular curto; pode fraturar na entorse em inversão.' },
      { id: 'cuneiforme-m', name: 'Cuneiforme medial', x: 28.9, y: 59.5, hint: 'Articula-se com o 1º metatarso.' },
      { id: 'cuneiforme-i', name: 'Cuneiforme intermédio', x: 44.2, y: 61.6, hint: 'Articula-se com o 2º metatarso.' },
      { id: 'cuneiforme-l', name: 'Cuneiforme lateral', x: 57.5, y: 63.8, hint: 'Sobrepõe-se em parte ao cuboide nesta incidência.' },
      { id: 'cuboide', name: 'Cuboide', x: 60.0, y: 71.5, hint: 'Fica entre o calcâneo e os dois metatarsos laterais.' },
      { id: 'navicular', name: 'Navicular', x: 30.2, y: 68.8, hint: 'Fica entre a cabeça do tálus e os cuneiformes.' },
      { id: 'talus', name: 'Cabeça do tálus', x: 32.7, y: 76.4, hint: 'Superfície arredondada que encaixa no navicular.' },
      { id: 'calcaneo', name: 'Calcâneo, parte anterior', x: 55.6, y: 79.7, hint: 'Articula-se com o cuboide.' },
      { id: 'maleolo-m', name: 'Maléolo medial', x: 12.7, y: 96.4, hint: 'Extremidade distal da tíbia.' },
      { id: 'maleolo-l', name: 'Maléolo lateral', x: 63.5, y: 96.7, hint: 'Extremidade distal da fíbula.' },
    ],
  },
  {
    id: 'rx-pe-perfil',
    name: 'Pé, perfil',
    detail: 'Pé direito com carga, perfil',
    alt: 'Radiografia normal do pé direito em perfil, com carga',
    width: 1600,
    height: 800,
    teachingPoint:
      'Siga o arco: calcâneo, tálus, navicular, cuneiforme medial e 1º metatarso. A imagem foi feita com o paciente em pé.',
    points: [
      { id: 'tibia', name: 'Tíbia', x: 73.4, y: 16.9, hint: 'A fíbula está sobreposta, na parte posterior.' },
      { id: 'tibiotalar', name: 'Articulação talocrural', x: 76.7, y: 34.9, hint: 'Entre a tíbia e a tróclea do tálus; faz flexão dorsal e plantar.' },
      { id: 'talus', name: 'Tróclea do tálus', x: 76.2, y: 42.1, hint: 'O tálus não recebe inserção de músculo.' },
      { id: 'subtalar', name: 'Articulação subtalar posterior', x: 78.6, y: 55.3, hint: 'Faz inversão e eversão.' },
      { id: 'seio-tarso', name: 'Seio do tarso', x: 73.4, y: 56.2, hint: 'Espaço entre o tálus e o calcâneo.' },
      { id: 'calcaneo', name: 'Calcâneo', x: 81.7, y: 70.9, hint: 'O maior osso do tarso.' },
      { id: 'tuber-calcaneo', name: 'Tuberosidade do calcâneo', x: 92.2, y: 70.0, hint: 'Inserção do tendão do calcâneo (de Aquiles).' },
      { id: 'navicular', name: 'Navicular', x: 60.1, y: 55.1, hint: 'Fica logo à frente da cabeça do tálus.' },
      { id: 'cuboide', name: 'Cuboide', x: 64.0, y: 74.2, hint: 'Fica à frente do calcâneo.' },
      { id: 'cuneiforme-m', name: 'Cuneiforme medial', x: 52.6, y: 61.6, hint: 'Os três cuneiformes se sobrepõem no perfil.' },
      { id: 'mt1', name: '1º metatarso', x: 37.1, y: 62.6, hint: 'Forma a parte anterior do arco medial.' },
      { id: 'base-mt5', name: 'Tuberosidade da base do 5º metatarso', x: 60.1, y: 80.7, hint: 'Saliência na borda lateral do pé.' },
      { id: 'sesamoides', name: 'Sesamoides do hálux', x: 29.0, y: 83.5, hint: 'Ficam sob a cabeça do 1º metatarso.' },
    ],
  },
];

export const CT_EXAMS: VolumeExam[] = [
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

export const MRI_EXAMS: VolumeExam[] = [
  {
    id: 'rm-encefalo',
    name: 'Encéfalo',
    detail: 'RM ponderada em T1, média de 152 adultos',
    megabytes: 3.2,
    teachingPoint:
      'Em T1, a substância branca é clara, a cinzenta é intermediária e o liquor é escuro. Comece pelo plano sagital para achar o corpo caloso, o tálamo, a ponte e o cerebelo. Use a janela "Cinzenta e branca" para separar os núcleos da base.',
  },
];
