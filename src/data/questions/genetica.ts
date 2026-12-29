import type { Question } from '../../types';

/**
 * Genética médica: herança, citogenética, imprinting, mitocôndria, câncer e populações.
 * Questões inéditas do MedBasic, com caso clínico e 4 alternativas. O tema aparece no campo `source`.
 */
export const QUESTIONS_GENETICA: Question[] = [
  {
    id: 'q-genetica-01',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Um casal saudável descobre, no teste do pezinho do primeiro filho, que o bebê tem anemia falciforme (HbSS). Ambos os pais têm traço falciforme. Qual é o risco de o próximo filho ter a doença?",
    options: [
      "25%, pois cada genitor transmite o alelo S em metade dos gametas",
      "50%, pois os dois genitores são portadores do alelo S",
      "Praticamente zero, pois o casal já teve um filho afetado",
      "75%, pois basta receber um alelo S para adoecer",
    ],
    correctIndex: 0,
    explanation:
      "A anemia falciforme é autossômica recessiva. No cruzamento AS × AS, a chance é de 1/4 para SS, 1/2 para AS e 1/4 para AA. Cada gestação é um evento independente, então ter um filho afetado não muda o risco do próximo.",
    source: "Questão inédita · Tema: Herança autossômica recessiva · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-02',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Uma mulher é portadora comprovada de variante patogênica no gene da distrofina e tem um parceiro saudável. Ela pergunta sobre o risco de distrofia muscular de Duchenne nos filhos homens. A resposta correta é:",
    options: [
      "Todos os filhos homens devem herdar a variante",
      "Um quarto dos filhos homens deve herdar a variante",
      "Metade dos filhos homens deve herdar a variante",
      "Nenhum, pois o pai saudável transmite um X normal",
    ],
    correctIndex: 2,
    explanation:
      "O gene da distrofina fica no cromossomo X. O filho homem recebe o Y do pai e um dos dois X da mãe, com 50% de chance de receber o alterado. As filhas têm 50% de chance de ser portadoras. Considerando todos os filhos, sem saber o sexo, o risco de um menino afetado é de 25%.",
    source: "Questão inédita · Tema: Herança recessiva ligada ao X · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-03',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Um homem saudável tem um irmão com fibrose cística. Os pais dos dois não têm a doença. Antes de qualquer teste, qual é a probabilidade de esse homem ser portador de uma variante patogênica?",
    options: [
      "1/2",
      "2/3",
      "1/4",
      "3/4",
    ],
    correctIndex: 1,
    explanation:
      "Os pais são portadores obrigatórios. As combinações possíveis são 1 AA, 2 Aa e 1 aa. Como o homem é saudável, a combinação aa está excluída, e restam três possibilidades, das quais duas são portadoras: 2/3. A resposta 1/2 ignora a informação de que ele não tem a doença.",
    source: "Questão inédita · Tema: Probabilidade condicional · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-04',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Recém-nascido com fenótipo de síndrome de Down é filho de mãe de 23 anos. O cariótipo mostra 46 cromossomos, com translocação robertsoniana entre os cromossomos 14 e 21. Qual é a conduta genética mais importante para a família?",
    options: [
      "Informar que o risco de recorrência depende só da idade materna",
      "Repetir o cariótipo do bebê, pois 46 cromossomos exclui a síndrome",
      "Pesquisar a deleção 22q11.2 nos pais por hibridização in situ",
      "Fazer o cariótipo dos pais para buscar translocação equilibrada",
    ],
    correctIndex: 3,
    explanation:
      "Na translocação robertsoniana, o braço longo extra do 21 está unido a outro cromossomo, por isso a contagem é 46, mas há três cópias do material crítico. A alteração pode ser nova ou herdada de um genitor com translocação equilibrada, saudável, o que aumenta o risco de recorrência. A maioria dos casos de Down, porém, é trissomia livre.",
    source: "Questão inédita · Tema: Citogenética · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-05',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "Gestante de 42 anos tem feto com trissomia livre do 21. Qual evento explica a maior parte desses casos?",
    options: [
      "Não disjunção na meiose paterna, mais frequente na meiose II",
      "Translocação robertsoniana herdada do pai saudável",
      "Não disjunção na meiose materna, mais frequente na meiose I",
      "Erro mitótico após a fecundação, com mosaicismo no feto",
    ],
    correctIndex: 2,
    explanation:
      "Cerca de 95% dos casos de síndrome de Down são trissomia livre, e a maior parte vem de erro na meiose materna, principalmente na meiose I. O risco aumenta com a idade materna. Translocações e mosaicismo respondem por uma parcela pequena.",
    source: "Questão inédita · Tema: Citogenética · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-06',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "Menina de 14 anos tem baixa estatura, pescoço alado, ausência de desenvolvimento mamário e história de linfedema nas mãos e nos pés ao nascer. Qual cariótipo é o mais provável?",
    options: [
      "45,X",
      "47,XXY",
      "47,XXX",
      "46,XX,del(22)(q11.2)",
    ],
    correctIndex: 0,
    explanation:
      "O quadro é típico da síndrome de Turner: baixa estatura, disgenesia gonadal e linfedema congênito. Também é preciso investigar coarctação de aorta, valva aórtica bicúspide e malformações renais. Parte das pacientes tem mosaicismo ou alteração estrutural do X.",
    source: "Questão inédita · Tema: Aneuploidias sexuais · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-07',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Homem de 31 anos investiga infertilidade. É alto, tem testículos pequenos e firmes, ginecomastia e azoospermia. Qual perfil hormonal acompanha o cariótipo esperado nesse caso?",
    options: [
      "Testosterona baixa, com FSH e LH também reduzidos",
      "Testosterona elevada, com FSH e LH reduzidos",
      "Testosterona e FSH normais, com prolactina elevada",
      "Testosterona baixa ou no limite inferior, com FSH e LH elevados",
    ],
    correctIndex: 3,
    explanation:
      "A síndrome de Klinefelter (47,XXY) causa hialinização dos túbulos seminíferos e falência testicular. É um hipogonadismo hipergonadotrófico: sem inibina e com pouca testosterona, a hipófise aumenta FSH e LH. FSH e LH baixos indicariam causa central.",
    source: "Questão inédita · Tema: Aneuploidias sexuais · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-08',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Lactente com hipotonia grave e dificuldade para mamar evolui, na infância, com fome insaciável, obesidade e hipogonadismo. O teste mostra deleção em 15q11-q13. Em qual cromossomo está a deleção?",
    options: [
      "No 15 de origem materna, pois os genes paternos da região estão silenciados",
      "No 15 de origem paterna, pois os genes maternos da região estão silenciados",
      "No 15 de qualquer origem, pois os dois alelos da região são expressos",
      "Nos dois cromossomos 15, pois a síndrome é autossômica recessiva",
    ],
    correctIndex: 1,
    explanation:
      "Trata-se da síndrome de Prader-Willi, exemplo de imprinting genômico. Os genes críticos são expressos só no alelo paterno; sem ele, a cópia materna silenciada não compensa. A perda da contribuição materna na mesma região (gene UBE3A) causa a síndrome de Angelman.",
    source: "Questão inédita · Tema: Imprinting genômico · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-09',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Homem de 28 anos tem doença de Huntington com início mais precoce que o do pai, que adoeceu aos 45. O fenômeno que explica essa diferença é:",
    options: [
      "penetrância incompleta, por ação de genes modificadores maternos",
      "heterogeneidade de locus, por mutação em um gene diferente",
      "mosaicismo somático, por mutação nova após a fecundação",
      "antecipação, por expansão da repetição CAG na gametogênese paterna",
    ],
    correctIndex: 3,
    explanation:
      "A doença de Huntington é autossômica dominante e resulta da expansão CAG no gene HTT. A repetição é instável e tende a crescer mais na espermatogênese. Quanto maior a expansão, mais cedo tende a ser o início, o que caracteriza a antecipação.",
    source: "Questão inédita · Tema: Expansão de trinucleotídeos · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-10',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Menino com deficiência intelectual, face alongada, orelhas grandes e macro-orquidia após a puberdade tem mais de 200 repetições CGG no gene FMR1. Como essa expansão causa a doença?",
    options: [
      "Cria uma proteína alongada que é tóxica para o neurônio",
      "Leva à metilação do gene, que deixa de ser transcrito",
      "Desloca a matriz de leitura e gera um códon de parada precoce",
      "Duplica o gene inteiro e aumenta a quantidade de proteína",
    ],
    correctIndex: 1,
    explanation:
      "Na síndrome do X frágil, a mutação completa (mais de 200 repetições CGG) está na região não traduzida e provoca hipermetilação, com silenciamento do FMR1 e perda da proteína FMRP. Proteína alongada tóxica é o mecanismo das expansões CAG, como na doença de Huntington.",
    source: "Questão inédita · Tema: Expansão de trinucleotídeos · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-11',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "Um homem tem neuropatia óptica hereditária de Leber, causada por variante no DNA mitocondrial. A parceira é saudável e não tem a variante. Qual é o risco de ele transmitir a doença aos filhos?",
    options: [
      "Praticamente nulo para filhos de ambos os sexos",
      "De 50% para filhos de ambos os sexos",
      "De 100% para as filhas e nulo para os filhos",
      "De 25% para filhos de ambos os sexos",
    ],
    correctIndex: 0,
    explanation:
      "As mitocôndrias do embrião vêm praticamente todas do ovócito. Por isso, homens afetados não transmitem doenças do DNA mitocondrial, enquanto mulheres com a variante podem passá-la a todos os filhos, com expressão variável.",
    source: "Questão inédita · Tema: Herança mitocondrial · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-12',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Três irmãos herdaram da mãe a mesma variante do DNA mitocondrial. Um tem epilepsia e miopatia graves, outro tem só surdez, e o terceiro não tem sintomas. O que melhor explica a diferença?",
    options: [
      "Inativação aleatória do cromossomo X nos tecidos afetados",
      "Herança de variantes nucleares diferentes do pai de cada um",
      "Proporções distintas de DNA mitocondrial mutado nos tecidos",
      "Recombinação entre o DNA mitocondrial materno e o paterno",
    ],
    correctIndex: 2,
    explanation:
      "É a heteroplasmia: na mesma célula coexistem mitocôndrias normais e mutadas, distribuídas ao acaso nas divisões. A doença aparece quando a carga mutada passa de um limiar, que é mais baixo em tecidos de alta demanda energética, como cérebro e músculo.",
    source: "Questão inédita · Tema: Herança mitocondrial · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-13',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "Jovem alto, com aracnodactilia, luxação do cristalino e dilatação da raiz da aorta tem uma única variante no gene FBN1. Uma mutação que afeta vários sistemas é exemplo de:",
    options: [
      "heterogeneidade alélica",
      "pleiotropia",
      "codominância",
      "epistasia",
    ],
    correctIndex: 1,
    explanation:
      "Pleiotropia é quando um só gene alterado produz efeitos em vários órgãos. Na síndrome de Marfan, a fibrilina-1 defeituosa compromete o tecido conjuntivo de olhos, esqueleto e aorta. Heterogeneidade alélica é o oposto: várias mutações do mesmo gene causando a doença.",
    source: "Questão inédita · Tema: Conceitos de herança · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-14',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Em uma família com neurofibromatose tipo 1, a avó tem apenas manchas café com leite, a mãe tem dezenas de neurofibromas, e o filho tem glioma de via óptica. Todos têm a mesma variante no NF1. O conceito ilustrado é:",
    options: [
      "penetrância incompleta",
      "herança poligênica",
      "dominância incompleta",
      "expressividade variável",
    ],
    correctIndex: 3,
    explanation:
      "Todos os portadores manifestam a doença, mas com gravidade e sinais diferentes: é a expressividade variável. Na penetrância incompleta, alguns portadores da variante não teriam nenhuma manifestação.",
    source: "Questão inédita · Tema: Conceitos de herança · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-15',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Criança de 1 ano tem retinoblastoma nos dois olhos, e o avô materno teve o mesmo tumor. Segundo a hipótese de Knudson, por que os tumores são precoces e bilaterais?",
    options: [
      "A mutação ativa um oncogene, e um único alelo alterado basta para o tumor",
      "As duas mutações no RB1 são herdadas, uma de cada genitor saudável",
      "A primeira mutação no RB1 já está em todas as células, e falta só a segunda",
      "A radiação solar causa duas mutações no RB1 ao mesmo tempo em cada olho",
    ],
    correctIndex: 2,
    explanation:
      "O RB1 é um supressor de tumor. Na forma hereditária, um alelo já vem inativado da linhagem germinativa, e basta perder o outro em alguma célula da retina. Na forma esporádica, são necessários dois eventos somáticos na mesma célula, o que torna o tumor mais tardio e unilateral.",
    source: "Questão inédita · Tema: Genética do câncer · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-16',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Mulher de 36 anos com câncer de mama tem variante patogênica germinativa no BRCA1. O tumor responde a um inibidor de PARP. Qual processo já estava comprometido nas células tumorais?",
    options: [
      "Reparo de quebras de fita dupla por recombinação homóloga",
      "Reparo de dímeros de timina por excisão de nucleotídeos",
      "Reparo de pareamento errado após a replicação do DNA",
      "Alongamento das extremidades cromossômicas pela telomerase",
    ],
    correctIndex: 0,
    explanation:
      "BRCA1 e BRCA2 participam da recombinação homóloga. Sem ela, a célula depende mais de outras vias. Quando a PARP é inibida, as quebras se acumulam e a célula tumoral morre, enquanto a célula normal, que ainda tem um alelo funcional, resiste. É a chamada letalidade sintética.",
    source: "Questão inédita · Tema: Genética do câncer · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-17',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Homem de 41 anos tem câncer de cólon direito com instabilidade de microssatélites. O pai e uma tia tiveram câncer colorretal antes dos 50, e outra tia teve câncer de endométrio. Qual grupo de genes deve estar alterado?",
    options: [
      "Supressor da via Wnt, como o gene APC",
      "Recombinação homóloga, como BRCA1 e BRCA2",
      "Reparo de pareamento incorreto, como MLH1 e MSH2",
      "Excisão de nucleotídeos, como XPA e XPC",
    ],
    correctIndex: 2,
    explanation:
      "A síndrome de Lynch é autossômica dominante e afeta os genes de reparo de pareamento incorreto (MLH1, MSH2, MSH6 e PMS2). Erros nas sequências repetitivas deixam de ser corrigidos, o que gera instabilidade de microssatélites. A mutação no APC causa a polipose adenomatosa familiar, com centenas de pólipos.",
    source: "Questão inédita · Tema: Genética do câncer · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-18',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "O teste do pezinho detecta fenilcetonúria clássica em um recém-nascido sem sintomas. Por que iniciar logo a dieta restrita em fenilalanina?",
    options: [
      "A fenilalanina se deposita no fígado e causa cirrose neonatal",
      "A falta de fenilalanina impede a formação da melanina da pele",
      "A dieta corrige a mutação no gene da fenilalanina hidroxilase",
      "O excesso de fenilalanina lesa o cérebro em desenvolvimento",
    ],
    correctIndex: 3,
    explanation:
      "A deficiência da fenilalanina hidroxilase acumula fenilalanina, que é neurotóxica, e reduz a produção de tirosina. O bebê nasce bem porque a placenta depurava o excesso. A dieta precoce previne a deficiência intelectual, mas não corrige o gene, e por isso precisa ser mantida.",
    source: "Questão inédita · Tema: Erros inatos do metabolismo · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-19',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Uma doença autossômica recessiva atinge 1 em cada 10.000 pessoas em uma população em equilíbrio de Hardy-Weinberg. Qual é a frequência aproximada de portadores?",
    options: [
      "1 em 100",
      "1 em 50",
      "1 em 200",
      "1 em 5.000",
    ],
    correctIndex: 1,
    explanation:
      "Se q² = 1/10.000, então q = 1/100. Como p é quase 1, a frequência de heterozigotos é 2pq ≈ 2 × 1/100 = 1/50. A alternativa 1/100 é a frequência do alelo, não a dos portadores. Em doenças raras, há muito mais portadores do que doentes.",
    source: "Questão inédita · Tema: Genética de populações · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-20',
    subject: 'genetica',
    difficulty: 'Fácil',
    stem: "Mãe com sangue tipo A e pai com sangue tipo B têm um filho tipo O. Qual conclusão é correta?",
    options: [
      "Os dois são heterozigotos e transmitiram o alelo i",
      "O filho não pode ser desse casal, pois faltam os antígenos A e B",
      "A mãe é homozigota, e o pai transmitiu o alelo i",
      "O filho tem os alelos A e B, que se anulam no fenótipo",
    ],
    correctIndex: 0,
    explanation:
      "Pessoas do tipo A podem ser AA ou Ai, e as do tipo B, BB ou Bi. Um casal Ai × Bi pode ter filhos A, B, AB ou O, com 25% de chance para cada um. Os alelos A e B são codominantes, então quem recebe os dois é AB.",
    source: "Questão inédita · Tema: Alelos múltiplos e codominância · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-21',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Casal saudável, sem parentesco, teve dois filhos com osteogênese imperfeita letal, doença autossômica dominante. O exame de sangue dos pais não encontra a variante presente nas crianças. Qual é a melhor explicação?",
    options: [
      "Penetrância incompleta nos dois genitores",
      "Duas mutações novas independentes nos filhos",
      "Dissomia uniparental materna nas duas crianças",
      "Mosaicismo germinativo em um dos genitores",
    ],
    correctIndex: 3,
    explanation:
      "No mosaicismo germinativo, parte dos gametas de um genitor tem a mutação, embora ela não apareça no sangue. Isso explica a recorrência de uma doença dominante com pais saudáveis e teste negativo. Duas mutações novas idênticas seriam muito improváveis. Por isso, mesmo após um caso aparentemente novo, o risco de recorrência não é zero.",
    source: "Questão inédita · Tema: Mosaicismo · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-22',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Lactente com cardiopatia conotruncal, hipocalcemia e infecções por ausência de timo tem cariótipo convencional normal. Qual exame é o mais indicado para confirmar a suspeita?",
    options: [
      "Pesquisa de microdeleção por microarray ou FISH",
      "Repetição do cariótipo com maior número de células",
      "Dosagem de aminoácidos no sangue e na urina",
      "Sequenciamento do DNA mitocondrial em sangue",
    ],
    correctIndex: 0,
    explanation:
      "O quadro sugere deleção 22q11.2 (síndrome de DiGeorge). O cariótipo convencional só enxerga alterações de cerca de 5 a 10 milhões de pares de bases, e a deleção típica tem cerca de 3 milhões. O FISH com sonda específica ou o microarray cromossômico a detectam.",
    source: "Questão inédita · Tema: Citogenética molecular · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-23',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Mulher heterozigota para a deficiência de G6PD tem hemólise importante após usar um fármaco oxidante. Os pais são saudáveis. O que explica a manifestação em uma heterozigota?",
    options: [
      "Perda do cromossomo X normal na meiose da mãe",
      "Inativação do X desviada para o alelo normal",
      "Ativação dos dois cromossomos X nas hemácias",
      "Herança de um segundo alelo mutado pelo cromossomo Y",
    ],
    correctIndex: 1,
    explanation:
      "Cada célula feminina inativa ao acaso um dos X. Se a maioria dos precursores eritroides inativar o X com o alelo normal, predominam hemácias deficientes, e a mulher pode ter sintomas. É o desvio da lionização. O cromossomo Y não tem o gene G6PD.",
    source: "Questão inédita · Tema: Inativação do X · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-24',
    subject: 'genetica',
    difficulty: 'Difícil',
    stem: "Dois meninos têm deleções no gene da distrofina. A deleção maior causa Becker, mais leve, e a menor causa Duchenne. Qual é a explicação mais provável?",
    options: [
      "A deleção maior atinge só íntrons, e a menor atinge o promotor",
      "A deleção menor remove mais aminoácidos da proteína madura",
      "A deleção maior preserva a matriz de leitura, e a menor a desloca",
      "A deleção maior é compensada pela cópia do gene no cromossomo Y",
    ],
    correctIndex: 2,
    explanation:
      "Se o número de nucleotídeos perdidos no RNA mensageiro é múltiplo de três, a leitura continua e sai uma distrofina menor, mas parcialmente funcional (Becker). Se não é, há deslocamento da matriz, códon de parada precoce e quase nenhuma proteína (Duchenne). O efeito na leitura pesa mais que o tamanho.",
    source: "Questão inédita · Tema: Tipos de mutação · Base: Thompson & Thompson — Genética Médica",
  },
  {
    id: 'q-genetica-25',
    subject: 'genetica',
    difficulty: 'Média',
    stem: "Homem de 52 anos com leucocitose e esplenomegalia tem o cromossomo Filadélfia na medula óssea. Qual é a consequência molecular dessa translocação t(9;22)?",
    options: [
      "Perda dos dois alelos de um gene supressor de tumor",
      "Aumento da expressão de BCL-2, que bloqueia a apoptose",
      "Formação de uma tirosina-quinase constantemente ativa",
      "Deslocamento do MYC para perto do gene de imunoglobulina",
    ],
    correctIndex: 2,
    explanation:
      "A translocação une os genes BCR e ABL1, e a proteína resultante sinaliza proliferação sem controle, o que causa a leucemia mieloide crônica. Ela é o alvo do imatinibe. O BCL-2 aumentado é típico da t(14;18), do linfoma folicular, e o MYC deslocado, da t(8;14), do linfoma de Burkitt.",
    source: "Questão inédita · Tema: Genética do câncer · Base: Thompson & Thompson — Genética Médica",
  },
];
