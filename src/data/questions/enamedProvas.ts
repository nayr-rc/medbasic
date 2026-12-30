import type { Question } from "../../types";

/**
 * Questões oficiais do Enamed (INEP) de 2025 (Caderno 2) e 2026 (Caderno 1) cuja
 * resolução depende de mecanismos do ciclo básico. Enunciados e gabaritos são os
 * oficiais; os comentários são autorais do MedBasic.
 */
export const QUESTIONS_ENAMED_PROVAS: Question[] = [
  // ===================== ENAMED 2026 · Caderno 1 =====================
  {
    id: "q-enamed-oficial-2026-005",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Arboviroses',
    stem: "Homem de 27 anos procura Unidade Básica de Saúde referindo febre, mialgia, artralgia, cefaleia e dor retro-orbitária, iniciadas há 7 dias. Relatou vômitos frequentes há 2 dias. Nega ter viajado nas últimas 2 semanas. O exame físico mostra: temperatura axilar 39 °C; desidratado (2+/4+); PA 80 x 50 mmHg; FC 120 bpm; FR 22 irpm; abdome com dor difusa à palpação profunda; exantema maculopapular em tronco e membros superiores.\n\nA confirmação do diagnóstico provável nesse caso será determinada por",
    options: [
      "pesquisa de proteína NS1.",
      "avaliação da contagem de plaquetas.",
      "realização de isolamento viral.",
      "detecção de Anticorpos IgM por ELISA.",
    ],
    correctIndex: 3,
    explanation:
      "O quadro é compatível com dengue: febre, mialgia, artralgia, cefaleia, dor retro-orbitária, exantema e sinais de alarme e de gravidade, como vômitos frequentes, dor abdominal, hipotensão e desidratação. O método de confirmação depende do dia da doença: até o 5º dia, quando a viremia é alta, usam-se NS1, RT-PCR ou isolamento viral; a partir do 6º dia, na primo-infecção, a IgM passa a ser detectável e o ELISA é o teste indicado. Com 7 dias de sintomas, NS1 e isolamento viral já perderam sensibilidade, e a contagem de plaquetas ajuda no manejo, mas não confirma a infecção. O caso exige hidratação e monitorização imediatas, independentemente do resultado.",
    source: "ENAMED 2026 · Caderno 1 · Questão 5 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-016",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Herpesvírus e exantemas',
    stem: "Criança de 1 ano e 9 meses, previamente hígida, é levada a uma Unidade Básica de Saúde devido a quadro de rash cutâneo iniciado há 12 horas. Nos últimos três dias, vinha apresentando febre, irritabilidade e inapetência, sem outras manifestações. A febre cessou quando o rash cutâneo surgiu, de maneira repentina, inicialmente no tórax, seguido pelos braços. O exame físico revela paciente em estado geral preservado, ativo, brincando durante avaliação e afebril. Constata-se presença de exantema maculopapular de coloração rosada em face, tronco e extremidades. Palpado linfonodo em região cervical anterior direita, indolor, móvel, fibroelástico, de aproximadamente 0,5 cm. Não há outros achados.\n\nQual é o agente etiológico do caso relatado?",
    options: [
      "Vírus Epstein-Barr.",
      "Parvovírus humano B19.",
      "Vírus Coxsackie A1.",
      "Herpes-vírus humano 6.",
    ],
    correctIndex: 3,
    explanation:
      "O exantema súbito (roséola infantil) é causado pelo herpes-vírus humano 6 (HHV-6) — menos frequentemente pelo HHV-7 — e acomete crianças entre 6 meses e 2 anos. O padrão clássico é febre alta por 2 a 3 dias, em geral com bom estado geral, seguida de defervescência abrupta e aparecimento do exantema maculopapular rosado, que começa no tronco e se espalha para o pescoço e as extremidades, como no caso. Linfonodomegalia cervical ou occipital pode acompanhar o quadro. O parvovírus B19 causa o eritema infeccioso (face esbofeteada e exantema em rendilhado); o vírus Epstein-Barr, mononucleose com faringite exsudativa e linfonodomegalia posterior; o Coxsackie A, a doença mão-pé-boca, com vesículas orais e nas extremidades. O quadro é autolimitado e o diagnóstico é clínico.",
    source: "ENAMED 2026 · Caderno 1 · Questão 16 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-031",
    subject: "farmacologia",
    difficulty: "Média",
    topic: 'Toxicologia e antídotos',
    stem: "Menino de 12 anos é levado por seus pais a um pronto-socorro porque se machucou, há 5 dias, com galho de árvore. Os pais relatam que demoraram a buscar atendimento para o filho por morarem em região de difícil acesso. Exame físico: ferimento corto-contuso na face lateral da perna direita, com aproximadamente 12 cm, irregular, com presença de contaminação grosseira da ferida. Os pais afirmam que o paciente tem histórico de atopias e que tomou as vacinas da infância até os 5 anos. O médico indica desbridamento cirúrgico, sob anestesia local infiltrativa, com 20 mL de lidocaína a 2% sem vasoconstritor. Durante o procedimento, o paciente começa a relatar formigamento nos lábios, gosto metálico na boca e zumbido. Em seguida, apresenta crise convulsiva tônico-clônica generalizada.\n\nQual é o diagnóstico provável do quadro apresentado no momento da cirurgia?",
    options: [
      "Reação anafilática grave.",
      "Toxicidade pelo anestésico.",
      "Paroxismo tetânico.",
      "Sepse por infecção da ferida.",
    ],
    correctIndex: 1,
    explanation:
      "A lidocaína a 2% contém 20 mg/mL; 20 mL equivalem a 400 mg, acima da dose máxima de infiltração sem vasoconstritor (cerca de 4,5 mg/kg). Para uma criança de 12 anos, com cerca de 40 a 50 kg, o limite ficaria entre 180 e 225 mg. A sequência de sintomas é a da toxicidade sistêmica por anestésico local: primeiro os efeitos neurológicos excitatórios — parestesia perioral, gosto metálico, zumbido, agitação e crise convulsiva —, depois depressão do sistema nervoso central e colapso cardiovascular. A anafilaxia não começa com gosto metálico e zumbido; o paroxismo tetânico (hipocalcemia) cursa com espasmo carpopedal e parestesias, sem convulsão tônico-clônica generalizada; a sepse da ferida não se manifesta durante o procedimento. O manejo inclui interromper a injeção, garantir via aérea e circulação, usar benzodiazepínicos para a convulsão e emulsão lipídica a 20% nos casos graves. O vasoconstritor aumenta a dose máxima permitida (cerca de 7 mg/kg) por retardar a absorção.",
    source: "ENAMED 2026 · Caderno 1 · Questão 31 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-041",
    subject: "farmacologia",
    difficulty: "Difícil",
    topic: 'Anafilaxia e emergências',
    stem: "Homem de 68 anos, com quadro de perda de consciência após picada de abelha, é levado a uma Unidade de Pronto Atendimento ainda confuso e com falta de ar. Vem realizando acompanhamento por hipertensão arterial, insuficiência cardíaca de fração de ejeção reduzida e glaucoma. Faz uso de propranolol, enalapril e espironolactona. O exame físico revela: paciente sonolento e confuso (escala de coma de Glasgow 13); presença de estridor inspiratório; PA 76 x 42 mmHg; FC 54 bpm; FR 28 irpm; temperatura axilar 35,9 °C e glicemia capilar 102 mg/dL. Após administração de 0,5 mg de adrenalina intramuscular, o paciente mantém o quadro descrito.\n\nQual é a próxima conduta medicamentosa para o caso?",
    options: ["Glucagon.", "Atropina.", "Adrenalina.", "Dopamina."],
    correctIndex: 0,
    explanation:
      "O paciente usa propranolol, betabloqueador não seletivo, e mantém hipotensão e bradicardia após a adrenalina intramuscular na anafilaxia. O glucagon é o recurso indicado nesse contexto: ativa receptores próprios acoplados à proteína Gs, estimula a adenilil ciclase e eleva o AMPc cardíaco por uma via independente dos receptores beta, que estão bloqueados. A adrenalina continua sendo a primeira linha e deve ser repetida conforme o protocolo; porém, diante de hipotensão refratária em uso de betabloqueador, o glucagon (1 a 5 mg IV, podendo seguir com infusão) está indicado. A atropina corrige apenas a bradicardia mediada pelo vago, não reverte a disfunção miocárdica e deve ser evitada no glaucoma; a dopamina tem efeito inotrópico dependente de receptores beta-1, prejudicado pelo bloqueio, e eficácia hemodinâmica imprevisível nesse cenário.",
    source: "ENAMED 2026 · Caderno 1 · Questão 41 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-044",
    subject: "imunologia",
    difficulty: "Fácil",
    topic: 'Infecções congênitas (TORCH)',
    stem: "Gestante de 24 anos, com 11 semanas de gestação, comparece à Unidade Básica de Saúde para consulta de pré-natal, trazendo os resultados de exames solicitados em consulta anterior. Está sem queixas no momento. Entre os exames apresentados, observa-se sorologia para toxoplasmose com IgG reagente e IgM não reagente.\n\nO resultado desse exame sorológico de toxoplasmose indica",
    options: [
      "susceptibilidade.",
      "infecção aguda.",
      "imunidade.",
      "soroconversão recente.",
    ],
    correctIndex: 2,
    explanation:
      "IgG reagente com IgM não reagente é o padrão de infecção prévia pelo Toxoplasma gondii, com imunidade adquirida e ausência de risco relevante de transmissão fetal nesta gestação. Depois da infecção, a IgM aparece em 1 a 2 semanas e costuma declinar em meses, enquanto a IgG surge em 2 a 3 semanas e persiste por toda a vida. Susceptibilidade corresponde a IgG e IgM não reagentes; infecção aguda ou soroconversão recente cursa com IgM reagente, que pode persistir por meses e exige confirmação, sobretudo com teste de avidez de IgG. A IgG positiva indica imunidade adquirida; ainda assim, orientam-se medidas higienodietéticas para evitar novas exposições.",
    source: "ENAMED 2026 · Caderno 1 · Questão 44 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-051",
    subject: "farmacologia",
    difficulty: "Média",
    topic: 'Toxicologia e antídotos',
    stem: "Um homem de 42 anos foi admitido em uma Unidade de Terapia Intensiva (UTI) com história de provável intoxicação exógena. Ele havia sido encontrado desacordado em sua residência, com sialorreia intensa e broncoespasmo. Exame físico: FC 38 bpm; PA 116 x 64 mmHg; SatO2 83% em ar ambiente; escala de coma de Glasgow 3 e glicemia capilar 70 mg/dL. Optou-se por intubação orotraqueal e instalação de ventilação mecânica invasiva. Na UTI, o paciente apresentava: pupilas puntiformes; roncos e sibilos inspiratórios e expiratórios à ausculta pulmonar; secreção clara e abundante à aspiração de vias aéreas; grande quantidade de resíduo gástrico à sondagem gástrica; boa diurese por sonda vesical de demora e ausência de febre. Foi realizada lavagem gástrica, utilizando-se carvão ativado por 24 horas, e iniciou-se suporte com atropina intravenosa, em bomba de infusão contínua.\n\nQual foi o provável agente da intoxicação desse paciente?",
    options: [
      "Organofosforado.",
      "Benzodiazepínico.",
      "Sulfonilureia.",
      "Antidepressivo tricíclico.",
    ],
    correctIndex: 0,
    explanation:
      "A síndrome colinérgica é típica da intoxicação por organofosforado (ou carbamato), que inibe a acetilcolinesterase e acumula acetilcolina nas sinapses muscarínicas e nicotínicas. Predominam os efeitos muscarínicos — bradicardia, miose, sialorreia, broncorreia, broncoespasmo, vômitos e diarreia —, e a atropina em infusão contínua é titulada até secar as secreções e corrigir a bradicardia. Benzodiazepínico deprime o sensório sem hipersecreção; a sulfonilureia causa hipoglicemia, que não explica o quadro; o antidepressivo tricíclico é anticolinérgico (midríase, pele seca, taquicardia, retenção urinária). As manifestações nicotínicas — fasciculações, fraqueza e paralisia respiratória — não respondem à atropina e exigem suporte ventilatório; a pralidoxima pode ser indicada antes do envelhecimento da enzima.",
    source: "ENAMED 2026 · Caderno 1 · Questão 51 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-072",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Herpesvírus e exantemas',
    stem: "Adolescente de 15 anos comparece à Unidade de Pronto Atendimento com queixa de mialgia, mal-estar e cansaço, iniciados há 1 semana, quadro que evoluiu, há 3 dias, com febre, dor de garganta e odinofagia. Exame físico: amígdalas hiperemiadas, com exsudato bilateral e linfoadenomegalia dolorosa em região cervical posterior bilateral de até 2 cm de diâmetro. É indicado o uso de sintomáticos, além de repouso e observação. Após 24 horas, não tem mais febre, porém apresenta erupção exantemática macular na face, no abdome e na região torácica.\n\nQual é o diagnóstico provável para esse caso clínico?",
    options: [
      "Amigdalite bacteriana.",
      "Infecção pelo vírus Epstein-Barr.",
      "Reação alérgica ao antitérmico.",
      "Rinofaringite.",
    ],
    correctIndex: 1,
    explanation:
      "O adolescente apresenta mononucleose infecciosa: pródromo de mal-estar e mialgia, febre, faringite com exsudato bilateral, linfonodomegalia cervical posterior dolorosa e exantema macular. O agente é o vírus Epstein-Barr (HHV-4), transmitido pela saliva, que infecta linfócitos B pelo receptor CD21. O exantema pode ocorrer e se exacerba com aminopenicilinas (amoxicilina e ampicilina), que não devem ser usadas nessa suspeita; em geral não é alergia verdadeira. A amigdalite bacteriana por Streptococcus pyogenes costuma cursar com linfonodos anteriores e não tem esse pródromo nem linfadenopatia posterior; rinofaringite viral não causa exsudato amigdaliano e adenopatia posterior; a reação alérgica ao antitérmico não explica o conjunto. O diagnóstico pode ser confirmado por anticorpos heterófilos ou sorologia específica (VCA IgM, EBNA); o hemograma mostra linfocitose com linfócitos atípicos. Orientam-se repouso, hidratação e evitar esportes de contato por 4 a 6 semanas pelo risco de ruptura esplênica.",
    source: "ENAMED 2026 · Caderno 1 · Questão 72 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-073",
    subject: "imunologia",
    difficulty: "Média",
    topic: 'Imunização e vacinas',
    stem: "Lactente de 1 ano e 4 meses, com calendário vacinal atualizado até os 12 meses, é levada a uma Unidade Básica de Saúde para atualização vacinal. A mãe relata que a criança está em acompanhamento com a nefrologia pediátrica devido à síndrome nefrótica corticossensível. A paciente faz uso de prednisolona em dose imunossupressora há 5 semanas e, no momento, encontra-se assintomática.\n\nConsiderando-se o calendário vacinal recomendado pelo Ministério da Saúde e a condição clínica da criança, a orientação adequada a ser fornecida pelo médico é",
    options: [
      "adiar a vacinação até a suspensão do corticoide.",
      "adiar a aplicação da vacina tetraviral e aplicar as demais.",
      "aplicar a vacina contra hepatite A e adiar as demais.",
      "aplicar todas as vacinas indicadas para a faixa etária.",
    ],
    correctIndex: 1,
    explanation:
      "A prednisolona em dose imunossupressora há 5 semanas contraindica temporariamente as vacinas de vírus vivos atenuados, entre elas a tetraviral (sarampo, caxumba, rubéola e varicela), prevista aos 15 meses no calendário do Ministério da Saúde. As vacinas inativadas, de subunidades ou conjugadas — como hepatite A, DTP e pneumocócica — podem e devem ser aplicadas conforme a idade, pois não envolvem replicação viral; para a poliomielite, em imunossuprimidos dá-se preferência à vacina inativada (VIP), e não à oral (VOP), que é viva atenuada. Por isso, adiar toda a vacinação é excessivo, e aplicar apenas a hepatite A deixa de oferecer as demais vacinas seguras. A tetraviral pode ser aplicada quando a imunossupressão cessar, em geral após cerca de um mês da suspensão do corticoide em dose alta, conforme avaliação clínica.",
    source: "ENAMED 2026 · Caderno 1 · Questão 73 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-078",
    subject: "fisiologia",
    difficulty: "Média",
    topic: 'Equilíbrio hidroeletrolítico e sódio',
    stem: "Homem de 74 anos, com diagnóstico de transtorno depressivo maior e hipertensão arterial, comparece a uma consulta em Unidade Básica de Saúde referindo episódios de tontura ao se levantar, letargia e confusão mental leve, há 3 semanas. O paciente faz uso de enalapril 10 mg/dia, há 1 ano, e iniciou o uso de paroxetina 40 mg/dia, há 1 mês. O exame físico revela: paciente hidratado, eupneico e orientado; PA 130 x 80 mmHg (sentado) e 115 x 75 mmHg (em pé).\n\nConsiderando-se esse caso clínico, o exame laboratorial prioritário para a confirmação diagnóstica é a dosagem de",
    options: ["sódio.", "potássio.", "transaminases.", "creatinina."],
    correctIndex: 0,
    explanation:
      "O quadro sugere hiponatremia relacionada à paroxetina, um inibidor seletivo da recaptação de serotonina que pode causar SIADH — retenção de água livre com diluição do sódio. A idade avançada, o início recente do fármaco (há um mês) e os sintomas neurológicos (tontura, letargia e confusão) tornam a dosagem de sódio a prioridade. O SIADH cursa com hiponatremia hipo-osmolar, euvolemia, osmolalidade urinária inapropriadamente alta e natriurese preservada; aqui, a queda de apenas 15/5 mmHg ao levantar não caracteriza hipotensão ortostática, e o exame físico sem sinais de desidratação afasta a hipovolemia como explicação principal. As transaminases investigariam hepatotoxicidade e a creatinina, função renal, nenhuma delas explicando diretamente o quadro. A conduta inclui suspender ou trocar o antidepressivo e restringir líquidos, conforme a gravidade; a correção do sódio deve ser lenta (limite de 8 a 10 mEq/L em 24 horas) pelo risco de mielinólise pontina.",
    source: "ENAMED 2026 · Caderno 1 · Questão 78 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-092",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Bacilos Gram-negativos',
    stem: "Lactente de 3 meses é levado a uma Unidade Básica de Saúde por apresentar crises de tosse intensa há 15 dias, acentuando-se há 10 dias em crises sucessivas, com associação de vômitos. Durante as crises, apresenta cianose, hemorragia conjuntival, petéquias e rubor facial. Foi realizada imunização somente ao nascimento.\n\nQual exame deve ser realizado para confirmação da hipótese diagnóstica nesse caso?",
    options: [
      "Bacterioscopia pelo Gram em amostra de swab de nasofaringe.",
      "Hemograma com contagem de plaquetas.",
      "Reação em cadeia da polimerase em amostra de swab de nasofaringe.",
      "Sorologia para toxina em amostra de sangue.",
    ],
    correctIndex: 2,
    explanation:
      "O lactente com apenas a imunização do nascimento apresenta coqueluche: crises de tosse intensa em salvas, vômitos pós-tosse, cianose, petéquias e hemorragia conjuntival (aumento da pressão intratorácica). O agente é a Bordetella pertussis, e a confirmação de escolha é a PCR em amostra de nasofaringe, rápida e mais sensível que a cultura, sobretudo nas primeiras semanas de tosse e antes do antibiótico. A cultura exige meio especial (Bordet-Gengou ou Regan-Lowe) e demora dias; a bacterioscopia pelo Gram não tem valor; o hemograma mostra leucocitose com linfocitose, marcador de gravidade, mas não confirma; a sorologia não é útil em lactentes. O tratamento é com macrolídeo (azitromicina), com suporte e monitorização — lactentes jovens têm risco de apneia, cianose e encefalopatia —, e a doença é de notificação compulsória.",
    source: "ENAMED 2026 · Caderno 1 · Questão 92 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-094",
    subject: "embriologia",
    difficulty: "Difícil",
    topic: 'Diferenciação sexual',
    stem: "Adolescente de 16 anos comparece à consulta em ambulatório de ginecologia referindo ainda não ter menstruado, a despeito de ter apresentado telarca aos 10 anos e pubarca logo em seguida. Ela não tem outras queixas. Tem 1,68 m de estatura e pesa 65 kg. A paciente tem pilificação axilar habitual, acne grau II em face, tórax e região dorsal. O exame ginecológico mostra: mamas com configuração normal; distribuição de pelos pubianos adequada para o sexo feminino; órgãos genitais externos sem alterações evidentes; hímen íntegro, com orifício orbicular permeável. No exame, não se procedeu ao toque vaginal.\n\nConsiderando-se o caso descrito, qual é a hipótese diagnóstica a ser investigada?",
    options: [
      "Síndrome de Turner.",
      "Insensibilidade androgênica.",
      "Amenorreia hipotalâmica primária.",
      "Anomalia Mülleriana.",
    ],
    correctIndex: 3,
    explanation:
      "A adolescente tem amenorreia primária com caracteres sexuais secundários normais — telarca, pubarca, pilificação axilar, acne e mamas bem desenvolvidas —, hímen permeável e nenhum sinal de virilização. A hipótese é de anomalia Mülleriana (do ducto paramesonéfrico), como agenesia ou hipoplasia uterovaginal (síndrome de Mayer-Rokitansky-Küster-Hauser), septo vaginal transverso ou outra malformação do trato de saída. Nesses defeitos, os ovários são normais e produzem estrogênio, o que explica o fenótipo feminino; quando há útero funcionante com obstrução, podem surgir dor cíclica e hematometra. Na síndrome de Turner (45,X), há baixa estatura, gônadas em fita e ausência de caracteres sexuais secundários; na insensibilidade androgênica completa (46,XY), as mamas se desenvolvem, mas a pilificação é escassa ou ausente, o útero está ausente e a vagina é curta, sem saída; na amenorreia hipotalâmica primária, os caracteres sexuais estão pouco desenvolvidos e as gonadotrofinas são baixas. A investigação inclui ultrassonografia pélvica e/ou ressonância magnética, gonadotrofinas, estradiol, testosterona e cariótipo.",
    source: "ENAMED 2026 · Caderno 1 · Questão 94 (INEP)",
  },
  {
    id: "q-enamed-oficial-2026-096",
    subject: "farmacologia",
    difficulty: "Média",
    topic: 'Farmacologia endócrina',
    stem: "Mulher de 38 anos é atendida em Unidade Básica de Saúde para investigação de quadro de emagrecimento e palpitações. Relata que o emagrecimento não é intencional e que seu apetite está preservado. Além disso, refere incomodar-se muito com a sensação de palpitações esporádicas, sentidas geralmente durante o esforço, mas também, por vezes, mesmo em repouso. O exame físico revela: PA 160 x 80 mmHg; FC 132 bpm em repouso; exoftalmia; pele quente e úmida e alopecia generalizada. Exames laboratoriais mostram os seguintes resultados:\n\nTSH: 0,01 mUI/L (valor de referência: 0,60 a 4,48 mUI/L)\nT4 livre: 4,2 ng/dL (valor de referência: 0,92 a 1,68 ng/dL)\n\nQual esquema terapêutico deve ser instituído nesse caso?",
    options: [
      "Metimazol e propranolol.",
      "Propiltiouracil e amiodarona.",
      "Carbonato de lítio e propafenona.",
      "Iodo radioativo e procainamida.",
    ],
    correctIndex: 0,
    explanation:
      "A paciente tem doença de Graves: TSH suprimido, T4 livre elevado, exoftalmia, pele quente e úmida, perda de peso com apetite preservado e taquicardia. O tratamento inicial associa um antitireoidiano e um betabloqueador. O metimazol inibe a tireoperoxidase e bloqueia a organificação e o acoplamento do iodo, reduzindo a síntese hormonal; o propranolol controla taquicardia, tremor e sintomas adrenérgicos e, em doses altas, reduz discretamente a conversão de T4 em T3. O propiltiouracil é alternativa (preferido no primeiro trimestre da gestação e na crise tireotóxica), mas não se associa à amiodarona, rica em iodo e causadora de disfunção tireoidiana; o carbonato de lítio tem ação antitireoidiana fraca e tóxica, reservada a situações adjuvantes selecionadas, e a propafenona é antiarrítmico sem efeito sobre a tireoide; o iodo radioativo é tratamento definitivo, contraindicado na gestação e na oftalmopatia de Graves ativa e grave, e não se combina com procainamida. O metimazol exige vigilância de agranulocitose — febre ou odinofagia durante o tratamento pedem hemograma —, e o propiltiouracil, de hepatotoxicidade grave; o controle da tireotoxicose precede a terapia definitiva.",
    source: "ENAMED 2026 · Caderno 1 · Questão 96 (INEP)",
  },

  // ===================== ENAMED 2025 · Caderno 2 =====================
  {
    id: "q-enamed-oficial-2025-006",
    subject: "bioquimica",
    difficulty: "Média",
    topic: 'Metabolismo do ferro e porfirias',
    stem: `Menina de 11 anos é levada pela mãe à consulta médica em Unidade Básica de Saúde (UBS), com história de cansaço, palidez cutânea e baixo rendimento escolar nos últimos 3 meses. Ao exame físico, mucosas hipocrômicas (3+/4+); palidez cutânea. Pulso radial: 104 bpm, rítmico e cheio. Aparelho cardiovascular: sopro sistólico 2/6. Restante do exame físico sem alterações. Mãe apresenta hemograma da menina realizado há 2 semanas.

Hemograma — resultados (valores de referência):
Hemoglobina: 8,4 g/dL (11,5 a 15,5 g/dL)
Hematócrito: 25,3% (36 a 48%)
VCM: 62 fL (80 a 98 fL)
HCM: 24 pg (27 a 34 pg)
CHCM: 28 g/dL (31 a 36 g/dL)
RDW: 22% (11,5 a 14,5%)
Leucócitos totais: 8.430/mm³ (4.000 a 10.000/mm³)
Neutrófilos: 54% (40 a 80%)
Eosinófilos: 10% (0 a 5%)
Basófilos: 1% (0 a 2%)
Monócitos: 4% (2 a 10%)
Linfócitos: 31% (25 a 50%)
Plaquetas: 480.000/mm³ (140.000 a 450.000/mm³)

Diante do caso apresentado, assinale a alternativa mais adequada.`,
    options: [
      "Deve-se dosar o ferro sérico, por ser exame sensível e específico, atentando-se para o ritmo circadiano do ferro, cujos valores são mais elevados pela manhã.",
      "Considerando-se o resultado dos exames, pode-se iniciar tratamento com 4 mg/kg/dia de ferro elementar, e espera-se aumento de reticulócitos em 4 a 7 dias.",
      "Com base no HCM, a anemia pode ser classificada em normocítica, e o esfregaço de sangue periférico pode evidenciar anisocitose, eliptocitose e poiquilocitose.",
      "A eosinofilia e a trombocitose observadas justificam o encaminhamento para hematologista, a fim de investigar causas de anemia e comprometimento esplênico.",
    ],
    correctIndex: 1,
    explanation:
      "O hemograma mostra anemia microcítica e hipocrômica (Hb 8,4 g/dL, VCM 62 fL, HCM 24 pg) com RDW elevado, compatível com anemia ferropriva, a causa mais comum de anemia na infância. Trombocitose e eosinofilia são achados reacionais frequentes — a eosinofilia sugere parasitose associada — e não justificam encaminhamento de rotina. O tratamento pode ser iniciado com ferro elementar 4 mg/kg/dia (a faixa usual é 3 a 6 mg/kg/dia, em 1 a 3 tomadas), mantido por cerca de 3 meses após a normalização da hemoglobina para repor os estoques; a resposta medular aparece com aumento de reticulócitos em 4 a 7 dias, seguido da elevação da Hb. O ferro sérico isolado não é sensível nem específico — a ferritina é o melhor exame para confirmar a depleção de estoques e deve ser dosada quando possível. A anemia é microcítica, não normocítica; o esfregaço mostra anisocitose e poiquilocitose, sem eliptocitose como padrão. Também é preciso investigar a causa da perda de ferro.",
    source: "ENAMED 2025 · Caderno 2 · Questão 6 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-016",
    subject: "farmacologia",
    difficulty: "Fácil",
    topic: 'Toxicologia e antídotos',
    stem: "Mulher de 42 anos é levada pelo irmão à Unidade de Pronto Atendimento (UPA) com fala alterada, lentificação, tontura e sonolência. Ela admite ter ingerido 30 comprimidos de clonazepam 2 mg há 20 minutos. Paciente evolui com hipotensão, rebaixamento do nível de consciência, sendo caracterizado coma e indicada a ventilação mecânica.\n\nQual medicação é indicada nessa situação?",
    options: ["N-acetilcisteína.", "Flumazenil.", "Naloxona.", "Atropina."],
    correctIndex: 1,
    explanation:
      "O clonazepam é um benzodiazepínico que potencializa a inibição mediada pelo GABA-A; em dose alta (60 mg), causa depressão do sensório e do centro respiratório, e o suporte com via aérea e ventilação é a base do tratamento. O antídoto específico é o flumazenil, antagonista competitivo do sítio dos benzodiazepínicos no receptor GABA-A, que reverte a sedação e a depressão respiratória. Seu uso é reservado a casos selecionados — intoxicação isolada por benzodiazepínico, sem uso crônico ou coingestão de tricíclicos — pelo risco de convulsões na retirada do efeito e em dependentes; não se administra de rotina em todo episódio. A N-acetilcisteína é antídoto do paracetamol, a naloxona dos opioides e a atropina dos efeitos muscarínicos (por exemplo, organofosforados).",
    source: "ENAMED 2025 · Caderno 2 · Questão 16 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-027",
    subject: "anatomia",
    difficulty: "Fácil",
    topic: 'Cabeça e pescoço',
    stem: "Paciente de 47 anos, sexo feminino, atendida no ambulatório de cirurgia geral. A paciente havia sido submetida à cirurgia de tireoidectomia total há 60 dias, devido à um carcinoma folicular de tireoide, o qual estava restrito à glândula. No pós-operatório imediato, a paciente apresentou rouquidão, que não melhorou durante o acompanhamento ambulatorial nesses 60 dias.\n\nCom base no quadro clínico apresentado, qual foi o nervo lesionado durante a cirurgia?",
    options: ["Laríngeo recorrente.", "Glossofaríngeo.", "Hipoglosso.", "Vago."],
    correctIndex: 0,
    explanation:
      "A rouquidão persistente após tireoidectomia total decorre da lesão do nervo laríngeo recorrente, ramo do vago (NC X). Ele mantém relação íntima com a artéria tireóidea inferior e passa pela região traqueoesofágica, o que o torna vulnerável durante a ligadura dos vasos e a dissecção da tireoide. A lesão unilateral causa paralisia da prega vocal ipsilateral, com rouquidão e voz soprosa; se bilateral, pode haver estridor e obstrução da via aérea. O ramo externo do nervo laríngeo superior inerva o cricotireóideo e causa perda de agudos e cansaço vocal quando lesado; o glossofaríngeo (IX) e o hipoglosso (XII) não inervam a laringe. O vago é o tronco de origem do recorrente, mas uma lesão do tronco causaria déficits mais amplos, incluindo palato e faringe; o quadro isolado aponta para o recorrente. A rouquidão que persiste por meses merece avaliação otorrinolaringológica e fonoaudiológica.",
    source: "ENAMED 2025 · Caderno 2 · Questão 27 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-035",
    subject: "fisiologia",
    difficulty: "Média",
    topic: 'Distúrbios glicêmicos e cetoacidose',
    stem: "Menina de 11 anos foi trazida à Unidade de Pronto Atendimento (UPA) com quadro de queda do estado geral, náuseas e dor abdominal, desidratação e hálito cetônico. Exames realizados: glicemia de 410 mg/dL; gasometria venosa de pH 7,15 e bicarbonato de 13 mEq/L; exame de urina indica cetonúria.\n\nAlém da fluidoterapia, o próximo passo é",
    options: [
      "reposição de potássio.",
      "correção imediata da glicemia.",
      "reposição de bicarbonato de sódio.",
      "administração imediata de manitol.",
    ],
    correctIndex: 0,
    explanation:
      "O quadro é de cetoacidose diabética: hiperglicemia, acidose metabólica com ânion gap elevado (pH 7,15, HCO3 13 mEq/L) e cetonúria. O potássio corporal total está depletado, embora o potássio sérico possa estar normal ou alto na admissão, porque a deficiência de insulina, a hiperosmolaridade e a acidose deslocam o K para fora das células e a diurese osmótica o perde na urina. Após a expansão volêmica inicial, a insulina promove a entrada de K nas células e revela o déficit; por isso, repõe-se potássio (em geral 20 a 40 mEq/L de fluido) assim que há diurese e o K sérico está abaixo de 5,5 mEq/L, antes ou junto do início da insulina — se o K estiver abaixo de 3,5 mEq/L, a reposição precede a insulina. A insulina, que de fato reduz a glicemia, não deve ser iniciada antes de garantir a reposição de potássio, pelo risco de hipocalemia grave e arritmia; a glicose só é associada quando a glicemia cai para cerca de 250 mg/dL ou diante de hipoglicemia. O bicarbonato não é rotineiro (reservado a situações selecionadas, como pH < 6,9) pelo risco de hipocalemia, edema cerebral e acidose paradoxal no sistema nervoso central; o manitol fica reservado para edema cerebral sintomático.",
    source: "ENAMED 2025 · Caderno 2 · Questão 35 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-036",
    subject: "patologia",
    difficulty: "Média",
    topic: 'Hemostasia e trombose',
    stem: "Mulher de 35 anos procura Unidade Básica de Saúde (UBS) informando ter tido diagnóstico de trombose venosa profunda há cerca de 2 anos. Fez tratamento adequado com anticoagulante oral por tempo limitado, tendo recebido alta com cura do quadro há cerca de 1 ano. Na ocasião, ela não havia realizado qualquer exame específico adicional. Entretanto, nos últimos 6 meses, seu pai e sua irmã também tiveram o diagnóstico de trombose. O médico assistente solicita exames complementares para rastreio de hipercoagulabilidade primária.\n\nConsiderando a história apresentada, qual alteração laboratorial é compatível com a suspeita de doença hereditária?",
    options: [
      "Presença de Fator V de Leiden.",
      "Níveis aumentados de proteína S.",
      "Níveis aumentados de antitrombina III.",
      "Níveis reduzidos de Fator de Von Willebrand.",
    ],
    correctIndex: 0,
    explanation:
      "A trombose venosa em mulher jovem com casos entre parentes de primeiro grau levanta a suspeita de trombofilia hereditária, e a alteração mais frequente é o fator V de Leiden. Trata-se de uma mutação pontual (Arg506Gln) no gene do fator V que o torna resistente à clivagem pela proteína C ativada; o fator V continua exercendo seu papel pró-coagulante por mais tempo, aumentando o risco de trombose — mais ainda em homozigotos e na presença de tabagismo, estrogênios e gravidez. As deficiências de proteína S, de proteína C e de antitrombina III também são trombofilias hereditárias, mas se caracterizam por níveis reduzidos — não aumentados — das proteínas anticoagulantes. A redução do fator de von Willebrand, ou doença de von Willebrand, predispõe a sangramento, não a trombose. Sempre que possível, a dosagem deve ser interpretada fora da anticoagulação; para o fator V de Leiden, fazem-se PCR ou teste de resistência à proteína C ativada.",
    source: "ENAMED 2025 · Caderno 2 · Questão 36 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-043",
    subject: "fisiologia",
    difficulty: "Média",
    topic: 'Fisiologia tireoidiana',
    stem: "Mulher de 45 anos é internada em hospital de média complexidade com queixas de febre (em torno de 38 ºC), mialgia, mal-estar e dor na região cervical anterior, irradiada para a mandíbula e orelhas. Há 2 semanas, iniciou quadro sugestivo de infecção viral respiratória alta, com evolução clínica lenta desde então, passando a sentir palpitações e tremores nos últimos 3 dias. Procurou atendimento na unidade de saúde. Ao exame físico, a paciente se encontra febril, com taquicardia desproporcional à temperatura corporal e tremores finos nas extremidades. À palpação da tireoide: glândula dolorosa, firme e levemente aumentada de tamanho, assimétrica, não nodular. As dosagens da velocidade de hemossedimentação e proteína C reativa se mostraram elevadas.\n\nConsiderando a principal hipótese diagnóstica para o caso, quais exames complementares a sustentariam e qual o tratamento indicado, respectivamente?",
    options: [
      "Redução da captação tireoidiana de iodo radioativo; betabloqueador e anti-inflamatório.",
      "Detecção de presença de nódulo quente à cintilografia de tireoide; tireoidectomia subtotal.",
      "Verificação de aumento nas dosagens séricas de TSH, T4 livre e TRAb; ablação com iodo radioativo.",
      "Verificação de aumento das concentrações sanguíneas de TSH, T3 e T4 livre; oseltamivir + metimazol + atenolol.",
    ],
    correctIndex: 0,
    explanation:
      "O quadro é de tireoidite subaguda granulomatosa (de Quervain): dor tireoidiana com irradiação para mandíbula e ouvido, febre, sintomas após infecção de vias aéreas superiores, tireoide firme, dolorosa e assimétrica, com VHS e PCR elevados. A destruição folicular libera hormônios pré-formados e causa tireotoxicose com TSH suprimido e T4/T3 livre elevados, mas a captação de iodo radioativo está baixa — ao contrário da doença de Graves e do nódulo tóxico, em que a captação é alta. O tratamento é sintomático: anti-inflamatórios não esteroidais (ou corticoides nos casos refratários) para dor e inflamação, e betabloqueador para palpitações e tremores. Antitireoidianos não atuam, pois a produção hormonal não está aumentada, e ablação ou cirurgia não são indicadas. A doença costuma ser autolimitada, com fase eutireóidea e, em alguns casos, hipotireoidismo transitório ou permanente.",
    source: "ENAMED 2025 · Caderno 2 · Questão 43 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-047",
    subject: "farmacologia",
    difficulty: "Média",
    topic: 'Farmacologia endócrina',
    stem: "Uma adolescente de 15 anos comparece em consulta ginecológica com a finalidade de iniciar contracepção. Na história patológica pregressa, refere episódios de enxaqueca com aura. Nos antecedentes familiares, relata que a avó materna teve diagnóstico de câncer de mama, sua mãe é hipertensa e sua irmã tem diabetes.\n\nO uso do contraceptivo combinado está contraindicado para essa paciente devido ao risco de",
    options: [
      "câncer de mama.",
      "diabetes mellitus.",
      "acidente vascular cerebral.",
      "hipertensão arterial sistêmica.",
    ],
    correctIndex: 2,
    explanation:
      "A enxaqueca com aura é uma contraindicação absoluta (categoria 4 da OMS) ao contraceptivo hormonal combinado, pois o estrogênio aumenta o risco de eventos tromboembólicos arteriais e a própria enxaqueca com aura já é fator de risco para acidente vascular cerebral isquêmico, sobretudo em mulheres jovens. Métodos só com progestagênio (pílula de progestagênio, implante, DIU de levonorgestrel) ou não hormonais são alternativas mais seguras. Os antecedentes familiares de câncer de mama, hipertensão e diabetes não contraindiquam o método na adolescente: câncer de mama é contraindicado em caso de tumor pessoal, atual ou passado; diabetes, quando há doença vascular ou complicações; hipertensão, quando não controlada ou com níveis mais altos. O estrogênio eleva fatores de coagulação (fibrinogênio, VII, X, protrombina) e reduz anticoagulantes naturais, o que reforça o risco trombótico.",
    source: "ENAMED 2025 · Caderno 2 · Questão 47 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-049",
    subject: "fisiologia",
    difficulty: "Média",
    topic: 'Desenvolvimento motor e reflexos',
    stem: "Mãe de menina de 11 meses em consulta de puericultura, relata que não há queixas específicas no momento e refere que a criança está começando a trocar passos de maneira independente. Apresenta marcos do desenvolvimento anteriores a 11 meses dentro da normalidade e bom ganho pondero-estatural. Gestação e parto sem intercorrências.\n\nO reflexo primitivo usualmente presente nessa faixa etária é o",
    options: [
      "reflexo plantar.",
      "reflexo de Moro.",
      "reflexo de procura.",
      "reflexo tônico cervical.",
    ],
    correctIndex: 0,
    explanation:
      "A resposta cutâneo-plantar em extensão (sinal de Babinski) é esperada até cerca de 1 a 2 anos de idade, enquanto a mielinização do trato corticoespinal se completa; por isso, aos 11 meses a resposta plantar ainda pode ser em extensão, o que é normal nessa faixa etária. Já os reflexos primitivos de Moro (integra-se por volta de 3 a 4 meses), de procura (cerca de 4 meses) e tônico cervical assimétrico (cerca de 4 a 6 meses) devem ter desaparecido. A persistência desses reflexos aos 11 meses é sinal de alerta e indica investigação do desenvolvimento neuropsicomotor.",
    source: "ENAMED 2025 · Caderno 2 · Questão 49 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-051",
    subject: "farmacologia",
    difficulty: "Média",
    topic: 'Farmacologia cardiovascular',
    stem: "Mulher de 58 anos, com diagnóstico de hipertensão arterial sistêmica (HAS) e em tratamento irregular, é encaminhada ao ambulatório de clínica médica de atenção secundária. Queixa-se de fadiga e dispneia aos esforços, com piora progressiva. Ao exame físico, é observado ritmo cardíaco regular em 4 tempos (B3 + B4), sem sopros no precórdio, mas com crépitos em bases pulmonares; pressão arterial: 148 x 90 mmHg. Ecocardiograma transtorácico evidencia hipertrofia ventricular esquerda concêntrica, associada com fração de ejeção de 38% (por Simpson). Exames laboratoriais normais, salvo pela elevação sérica de peptídeo natriurético tipo B (BNP). Para melhorar o controle da HAS e o prognóstico da paciente, o tratamento com inibidor da enzima conversora de angiotensina foi mantido, e o especialista optou por associar determinado fármaco, devido ao impacto positivo no prognóstico de sobrevida dessa paciente.\n\nO fármaco introduzido no tratamento da paciente foi",
    options: ["espironolactona.", "clortalidona.", "hidralazina.", "clonidina."],
    correctIndex: 0,
    explanation:
      "A paciente tem insuficiência cardíaca com fração de ejeção reduzida (FE 38%) sintomática, com B3, crepitações pulmonares e BNP elevado, já em uso de IECA. Nesse cenário, o antagonista do receptor mineralocorticoide espironolactona reduz mortalidade e internações (estudo RALES): bloqueia os efeitos da aldosterona — retenção de sódio, fibrose e remodelamento cardíaco — e poupa potássio. É indicada em pacientes com FE reduzida (≤ 35–40%) e sintomas apesar do tratamento otimizado, com monitorização de potássio e creatinina pelo risco de hipercalemia. A clortalidona é diurético do tipo tiazídico, útil para congestão, mas sem benefício comprovado de mortalidade; a hidralazina é vasodilatador arterial, associado a nitrato em casos selecionados de intolerância ao IECA/BRA, e não reduz mortalidade isoladamente; a clonidina é agonista alfa-2 central, sem papel no tratamento da insuficiência cardíaca.",
    source: "ENAMED 2025 · Caderno 2 · Questão 51 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-065",
    subject: "fisiologia",
    difficulty: "Média",
    topic: 'Glomerulopatias e síndrome nefrótica',
    stem: `Homem de 50 anos, queixando-se de astenia e constipação com fezes em fita. Há 15 dias apresenta edema de membros inferiores até a raiz da região crural, bilateralmente, com pouca melhora à elevação dos membros. Ele perdeu 10 kg em 6 meses. Nega hipertensão arterial e diabetes mellitus e não faz uso de medicamento. Os exames do paciente apresentaram os seguintes resultados:

Pressão arterial: 130 x 80 mmHg; peso: 70 kg
Hematócrito: 35% (48 a 69%)
Glicemia: 88 mg/dL (60 a 100 mg/dL)
Albumina sérica: 1,8 g/dL (3,8 a 4,8 g/dL)
Creatinina: 1,2 mg/dL (0,7 a 1,3 mg/dL)
Triglicerídeos: 200 mg/dL (< 150 mg/dL)
Proteína urinária de 24 horas: 3,6 g/24 horas (< 100 mg/24 horas)
Sedimentos: proteínas +++; hemácias + (5 por campo)

Dentre esses achados laboratoriais, quais são necessários para a definição da síndrome renal do paciente?`,
    options: [
      "Proteína urinária de 24 horas = 3,6 g e albumina sérica = 1,8 g/dL.",
      "Proteína urinária de 24 horas = 3,6 g e triglicerídeos = 200 mg/dL.",
      "Hematúria e triglicerídeos = 200 mg/dL.",
      "Hematúria e albumina sérica = 1,8 g/dL.",
    ],
    correctIndex: 0,
    explanation:
      "A síndrome nefrótica é definida por proteinúria maciça — em adultos, > 3,5 g/24 h, aqui 3,6 g/24 h — e hipoalbuminemia (< 3,0 g/dL, aqui 1,8 g/dL), acompanhadas de edema. Hiperlipidemia (triglicerídeos 200 mg/dL) e lipidúria são consequências da síntese hepática compensatória e da perda urinária de proteínas reguladoras, mas não entram no critério diagnóstico; hematúria discreta (5 hemácias por campo) pode ocorrer e não define o quadro. A proteinúria de 24 horas e a albumina sérica são, portanto, os achados necessários entre os listados. O paciente tem ainda perda ponderal e alteração do hábito intestinal (fezes em fita), que exigem investigação de neoplasia oculta; em adultos, a biópsia renal costuma ser indicada para definir a causa.",
    source: "ENAMED 2025 · Caderno 2 · Questão 65 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-068",
    subject: "embriologia",
    difficulty: "Média",
    topic: 'Diferenciação sexual',
    stem: "Paciente de 16 anos comparece ao ambulatório para mostrar os resultados dos exames complementares solicitados na consulta anterior. Está preocupada porque todas as colegas da mesma idade já menstruaram e ela não. O fenótipo é feminino, com pelos pubianos e axilares esparsos. Os exames complementares evidenciam ausência do útero à ultrassonografia pélvica, dosagem sérica do hormônio folículo estimulante (FSH) normal, dosagem de testosterona sérica compatível com níveis do sexo masculino e cariótipo 46 XY.\n\nCom base no quadro clínico e nos dados apresentados, a principal hipótese diagnóstica dessa paciente é",
    options: [
      "disgenesia gonadal.",
      "malformação Mulleriana.",
      "obstrução do trato genital.",
      "insensibilidade androgênica.",
    ],
    correctIndex: 3,
    explanation:
      "O quadro é de insensibilidade androgênica completa: fenótipo feminino, cariótipo 46,XY, testosterona em níveis masculinos, FSH normal, ausência de útero e pelos pubianos e axilares esparsos. A mutação inativa o receptor de androgênios; os testículos produzem testosterona e substância antimülleriana, que leva à regressão dos ductos de Müller (sem útero, tubas ou terço superior da vagina), enquanto a testosterona não age nos tecidos-alvo. Na puberdade, a aromatização periférica da testosterona em estradiol promove o desenvolvimento mamário e o fenótipo feminino, mas a pilificação é escassa. Na disgenesia gonadal 46,XY (síndrome de Swyer), não há desenvolvimento mamário, o útero está presente e as gonadotrofinas são elevadas; nas malformações müllerianas (46,XX), os ovários funcionam e a pilificação é normal; a obstrução do trato genital cursa com útero presente e dor cíclica por hematocolpos. A conduta inclui apoio psicológico, dilatação vaginal ou vagina artificial e gonadectomia após a puberdade pelo risco de neoplasia gonadal.",
    source: "ENAMED 2025 · Caderno 2 · Questão 68 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-072",
    subject: "farmacologia",
    difficulty: "Fácil",
    topic: 'Farmacologia do SNC',
    stem: "Mulher de 65 anos iniciou quadro de lentidão dos movimentos há 6 meses, com dificuldade para amarrar sapatos, abotoar roupas e digitar. Ao caminhar, apresentava passos mais curtos e sensação de instabilidade, com 1 episódio de queda. Concomitantemente apresentou tremores nas mãos, de repouso, associados à rigidez e alteração do padrão do sono. Nega alterações de memória e cognição. Ao exame físico apresentava fácies em máscara, marcha em pequenos passos, frequência cardíaca de 88 bpm com ausculta sem alterações, pressão arterial de 130 x 80 mmHg, tremores assimétricos na manobra dos braços estendidos, hipertonia em roda dentada. A ressonância nuclear magnética realizada há 2 semanas constatou atrofia cerebral compatível com a idade.\n\nO tratamento medicamentoso inicial recomendado para o caso clínico será",
    options: [
      "levodopa e carbidopa.",
      "donepezila e memantina.",
      "propranolol e amantadina.",
      "atorvastatina e baclofeno.",
    ],
    correctIndex: 0,
    explanation:
      "O quadro é de doença de Parkinson: bradicinesia, tremor de repouso assimétrico, rigidez em roda dentada, fácies em máscara e marcha em pequenos passos em paciente de 65 anos sem demência. A levodopa é o fármaco mais eficaz para os sintomas motores; associa-se à carbidopa, inibidor da dopa descarboxilase periférica que não atravessa a barreira hematoencefálica, reduzindo a conversão periférica da levodopa em dopamina — e, com isso, a náusea e a hipotensão — e aumentando a oferta cerebral. Donepezila e memantina são usados em demência de Alzheimer; propranolol é indicado em tremor essencial, e a amantadina pode ser coadjuvante na doença de Parkinson, mas não nesse esquema inicial; atorvastatina e baclofeno não têm papel no tratamento. Em pacientes mais jovens ou com sintomas leves, podem-se considerar agonistas dopaminérgicos ou inibidores da MAO-B para poupar levodopa; o tratamento é iniciado quando os sintomas interferem nas atividades habituais.",
    source: "ENAMED 2025 · Caderno 2 · Questão 72 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-087",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Estreptococos e febre reumática',
    stem: "Menino, 10 anos, morador de área urbana, está em avaliação no pronto-atendimento por apresentar dor em cotovelo direito há 1 dia. Há 1 semana, iniciou quadro de febre de 38,5 °C, 1 a 2 picos ao dia, associada à dificuldade de deambular devido ao joelho direito apresentar-se “doloroso e inchado”. Após 4 dias, percebeu melhora da dor no joelho, porém o tornozelo direito começou a ficar “inchado e um pouco avermelhado”, doloroso, com melhora em 2 dias. Há 3 semanas, havia se queixado de dor de garganta. Sem outras queixas. Nega contato com animais domésticos. No momento do atendimento, está com dificuldade para movimentar o cotovelo direito por causa da dor e do edema, frequência cardíaca de 110 bpm e 2 bulhas rítmicas normofonéticas, com sopro sistólico de 3+/6+. Restante do exame físico sem anormalidades.\n\nConsiderando o quadro clínico apresentado, o agente etiológico e o tratamento de escolha são, respectivamente,",
    options: [
      "Borrelia burgdorferi; doxiciclina.",
      "Staphylococcus aureus; oxacilina.",
      "Treponema pallidum; penicilina G benzatina.",
      "Streptococcus pyogenes; penicilina G benzatina.",
    ],
    correctIndex: 3,
    explanation:
      "O menino preenche critérios de Jones para febre reumática: artrite migratória de grandes articulações (joelho, tornozelo e cotovelo) e cardite (sopro sistólico novo com taquicardia), após faringite ocorrida 3 semanas antes. O agente é o Streptococcus pyogenes (estreptococo beta-hemolítico do grupo A), e a resposta imune contra a proteína M e outros antígenos do estreptococo reage de forma cruzada com a miosina cardíaca, o tecido valvar e as articulações (mimetismo molecular). O tratamento de escolha para erradicar o estreptococo é a penicilina G benzatina em dose única intramuscular (alternativas: penicilina V oral, amoxicilina ou macrolídeo). Depois, faz-se profilaxia secundária com penicilina G benzatina a cada 3 a 4 semanas por anos, conforme a presença de cardite; salicilatos ou anti-inflamatórios ajudam na artrite, e o manejo da cardite depende da gravidade. A doença de Lyme (Borrelia burgdorferi) cursa com eritema migrans e artrite oligoarticular em área endêmica; Staphylococcus aureus causa artrite séptica monoarticular e endocardite; o Treponema pallidum não causa esse quadro.",
    source: "ENAMED 2025 · Caderno 2 · Questão 87 (INEP)",
  },
  {
    id: "q-enamed-oficial-2025-100",
    subject: "microbiologia",
    difficulty: "Média",
    topic: 'Micologia',
    stem: "Homem de 28 anos, estudante universitário, residente em zona urbana, comparece à Unidade Básica de Saúde (UBS) referindo aparecimento de lesão cutânea em região dorsal da mão, cerca de 1 mês após ter sofrido arranhadura de gato de rua. A lesão apresenta úlceras com presença de crostas além de nodulações próximas. Foi submetido à biópsia da lesão cutânea e cultura de material. Observou-se dermatite granulomatosa difusa, presença de corpos asteroides e material eosinofílico ao redor de células características.\n\nQual é a principal hipótese diagnóstica e o respectivo tratamento para esse caso?",
    options: [
      "Furunculose; cefalexina por 7 dias.",
      "Herpes-zoster; aciclovir por 10 dias.",
      "Esporotricose; itraconazol por 120 dias.",
      "Paracoccidioidomicose; anfotericina B por 30 dias.",
    ],
    correctIndex: 2,
    explanation:
      "A esporotricose é uma micose subcutânea causada pelo complexo Sporothrix schenckii, fungo dimórfico do solo e de vegetais, inoculado por trauma (espinhos, arranhaduras de gato). A forma linfocutânea é a mais comum: pápula ou nódulo no local da inoculação que ulcera e evolui com nódulos ao longo dos vasos linfáticos, como descrito. A histopatologia mostra dermatite granulomatosa com corpos asteroides (fenômeno de Splendore-Hoeppli) ao redor de leveduras, e a cultura confirma o diagnóstico pelo dimorfismo térmico. O tratamento de escolha para a forma linfocutânea é o itraconazol por 3 a 6 meses (aqui, 120 dias); terbinafina e iodeto de potássio são alternativas, e a anfotericina B fica reservada para formas disseminadas ou graves. Furunculose bacteriana não tem evolução linfocutânea nem granuloma com corpos asteroides; herpes-zoster segue dermátomo com vesículas e dor; paracoccidioidomicose costuma ter acometimento pulmonar e mucocutâneo em pacientes de área rural, com leveduras em “roda de leme”.",
    source: "ENAMED 2025 · Caderno 2 · Questão 100 (INEP)",
  },
];
