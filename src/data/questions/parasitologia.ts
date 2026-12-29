import type { Question } from '../../types';

/**
 * Parasitologia: protozoários e helmintos de importância médica no Brasil.
 * Questões inéditas do MedBasic, com caso clínico e 4 alternativas. O tema aparece no campo `source`.
 */
export const QUESTIONS_PARASITOLOGIA: Question[] = [
  {
    id: 'q-parasitologia-01',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Homem volta do Amazonas e trata malária por Plasmodium vivax apenas com cloroquina. Três meses depois, sem nova viagem, tem febre e parasitemia pela mesma espécie. O que explica o novo episódio?",
    options: [
      "Permanência de gametócitos no sangue",
      "Reativação de hipnozoítos no fígado",
      "Encistamento de esporozoítos no baço",
      "Multiplicação de oocistos no intestino",
    ],
    correctIndex: 1,
    explanation:
      "P. vivax e P. ovale formam hipnozoítos, estágios latentes no hepatócito que causam recaídas. A cloroquina age nas formas sanguíneas. A cura radical exige um fármaco ativo no fígado, como primaquina ou tafenoquina, com atenção à deficiência de G6PD.",
    source: "Questão inédita · Tema: Malária · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-02',
    subject: 'parasitologia',
    difficulty: 'Difícil',
    stem: "Paciente com malária por Plasmodium falciparum evolui com rebaixamento da consciência e acidose lática. Qual propriedade do parasito explica a obstrução da microcirculação?",
    options: [
      "Invasão exclusiva de hemácias velhas, que são menos flexíveis",
      "Formação de hipnozoítos no interior dos capilares cerebrais",
      "Multiplicação de esporozoítos dentro das células endoteliais",
      "Adesão das hemácias infectadas ao endotélio dos capilares",
    ],
    correctIndex: 3,
    explanation:
      "As hemácias infectadas por P. falciparum expõem a proteína PfEMP1, que se liga ao endotélio. O sequestro das hemácias causa hipóxia, acidose e disfunção de órgãos, como cérebro e rim. Além disso, essa espécie invade hemácias de todas as idades e atinge parasitemias altas.",
    source: "Questão inédita · Tema: Malária · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-03',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Em partes da África Ocidental, a malária por Plasmodium vivax é rara, embora a de P. falciparum seja comum. Qual característica da população explica a diferença?",
    options: [
      "Presença de hemoglobina S em homozigose",
      "Produção de anticorpos contra hipnozoítos",
      "Ausência do antígeno Duffy nas hemácias",
      "Deficiência de receptores para PfEMP1",
    ],
    correctIndex: 2,
    explanation:
      "O P. vivax usa principalmente o antígeno Duffy (DARC) para invadir reticulócitos. Pessoas Duffy-negativas têm grande resistência a essa espécie, embora não absoluta. O traço falciforme (heterozigose) protege contra formas graves de P. falciparum, por outro mecanismo.",
    source: "Questão inédita · Tema: Malária · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-04',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Várias pessoas de uma família do Pará têm febre prolongada, edema de face e miocardite semanas após tomar açaí artesanal. Qual exame é o mais adequado para confirmar a fase aguda da doença suspeita?",
    options: [
      "Pesquisa direta de tripomastigotas no sangue",
      "Sorologia para IgG específica em dose única",
      "Biópsia do esôfago em busca de amastigotas",
      "Pesquisa de cistos nas fezes de três amostras",
    ],
    correctIndex: 0,
    explanation:
      "O surto sugere doença de Chagas aguda por transmissão oral, com alimento contaminado por triatomíneos ou suas fezes. Na fase aguda, a parasitemia é alta, e o diagnóstico é parasitológico direto. Na fase crônica, com poucos parasitos no sangue, a base é a sorologia por dois métodos.",
    source: "Questão inédita · Tema: Doença de Chagas · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-05',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Homem de 58 anos, criado em casa de pau a pique, tem disfagia progressiva e esôfago dilatado na radiografia. A sorologia para Trypanosoma cruzi é positiva. Qual lesão explica o megaesôfago?",
    options: [
      "Fibrose da mucosa por refluxo ácido crônico",
      "Obstrução da luz por vermes adultos enovelados",
      "Hipertrofia da musculatura por excesso de óxido nítrico",
      "Destruição dos neurônios do plexo mioentérico",
    ],
    correctIndex: 3,
    explanation:
      "Na doença de Chagas, a inflamação destrói neurônios do sistema nervoso entérico. Sem inervação inibitória, o esfíncter esofágico inferior não relaxa, e o peristaltismo se perde, com dilatação progressiva. O mesmo mecanismo causa o megacólon.",
    source: "Questão inédita · Tema: Doença de Chagas · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-06',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "A biópsia do coração de um paciente com miocardite chagásica aguda mostra ninhos de parasitos dentro das fibras musculares. Qual forma do Trypanosoma cruzi está nesses ninhos?",
    options: [
      "Epimastigota",
      "Amastigota",
      "Tripomastigota metacíclica",
      "Promastigota",
    ],
    correctIndex: 1,
    explanation:
      "A amastigota é a forma intracelular que se multiplica nos tecidos do hospedeiro vertebrado. A tripomastigota circula no sangue e infecta células; a epimastigota se multiplica no intestino do triatomíneo. Promastigota é a forma da Leishmania no vetor.",
    source: "Questão inédita · Tema: Doença de Chagas · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-07',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Criança do Maranhão tem febre há dois meses, palidez, emagrecimento e grande hepatoesplenomegalia, com pancitopenia. O aspirado de medula óssea confirma leishmaniose visceral ao mostrar:",
    options: [
      "amastigotas dentro de macrófagos",
      "promastigotas livres no plasma",
      "esquizontes dentro de hemácias",
      "tripomastigotas entre as células",
    ],
    correctIndex: 0,
    explanation:
      "A Leishmania infantum se multiplica como amastigota dentro de macrófagos do baço, do fígado e da medula óssea, o que explica a visceromegalia e a pancitopenia. A promastigota, flagelada, é a forma encontrada no flebotomíneo e em cultura.",
    source: "Questão inédita · Tema: Leishmanioses · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-08',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Um município urbano registra casos novos de leishmaniose visceral. A equipe quer agir sobre o vetor e o principal reservatório doméstico. Quais são eles?",
    options: [
      "Aedes aegypti e o macaco",
      "Triatoma infestans e o gambá",
      "Lutzomyia longipalpis e o cão",
      "Anopheles darlingi e o ser humano",
    ],
    correctIndex: 2,
    explanation:
      "No Brasil, a leishmaniose visceral é transmitida principalmente pelo flebotomíneo Lutzomyia longipalpis, o mosquito-palha, que se cria em matéria orgânica úmida. O cão é o principal reservatório urbano e pode estar infectado sem sinais.",
    source: "Questão inédita · Tema: Leishmanioses · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-09',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Gestante com sorologia negativa para toxoplasmose no primeiro trimestre apresenta soroconversão na 24ª semana. Por que essa situação preocupa mais do que uma infecção antiga?",
    options: [
      "Na infecção primária, taquizoítos circulam e podem cruzar a placenta",
      "Na infecção primária, os oocistos se formam no sangue da gestante",
      "Na infecção antiga, os bradizoítos já foram eliminados do organismo",
      "Na infecção antiga, a IgM materna protege o feto ao cruzar a placenta",
    ],
    correctIndex: 0,
    explanation:
      "Na primoinfecção, os taquizoítos se disseminam antes da resposta imune completa e podem infectar o feto. Na infecção antiga, restam cistos com bradizoítos contidos pela imunidade, e o risco fetal é muito baixo em imunocompetentes. A transmissão fica mais provável com o avanço da gestação, mas tende a ser mais grave no início. A IgM não cruza a placenta.",
    source: "Questão inédita · Tema: Toxoplasmose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-10',
    subject: 'parasitologia',
    difficulty: 'Difícil',
    stem: "Gestante com 10 semanas tem IgM e IgG positivas para Toxoplasma gondii. O teste mostra alta avidez da IgG. Qual é a interpretação mais adequada?",
    options: [
      "Infecção adquirida nas últimas duas semanas",
      "Reação cruzada, sem infecção pelo parasito",
      "Infecção provavelmente anterior à gestação",
      "Infecção fetal já confirmada pelo exame",
    ],
    correctIndex: 2,
    explanation:
      "A avidez, que é a força de ligação da IgG ao antígeno, aumenta com o tempo. Alta avidez até cerca de 16 semanas indica infecção ocorrida há mais de 3 a 4 meses, portanto antes da gestação. A IgM pode ficar positiva por muitos meses. Baixa avidez não prova infecção recente.",
    source: "Questão inédita · Tema: Toxoplasmose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-11',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Homem com HIV sem tratamento e CD4 de 45 células/mm³ tem convulsão e hemiparesia. A ressonância mostra várias lesões cerebrais com realce em anel. Na hipótese mais provável, como a doença surgiu?",
    options: [
      "Ingestão recente de cisticercos em carne suína",
      "Reativação de cistos teciduais com bradizoítos",
      "Migração de larvas do pulmão para o cérebro",
      "Reativação de hipnozoítos alojados no fígado",
    ],
    correctIndex: 1,
    explanation:
      "A neurotoxoplasmose geralmente resulta da reativação de infecção latente. Sem linfócitos T CD4 e interferon-gama suficientes, os bradizoítos se convertem em taquizoítos e causam lesões necrosantes. O risco é maior com CD4 abaixo de 100. O linfoma cerebral primário é o principal diagnóstico diferencial.",
    source: "Questão inédita · Tema: Toxoplasmose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-12',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Criança que frequenta creche tem diarreia há semanas, com fezes volumosas, gordurosas e sem sangue, e perda de peso. O exame mostra cistos de Giardia. Por que não há sangue nas fezes?",
    options: [
      "O trofozoíto invade a mucosa do cólon e coagula os vasos",
      "O cisto se rompe no estômago e não chega ao intestino",
      "O parasito se multiplica no interior das vilosidades do íleo",
      "O trofozoíto adere à mucosa do duodeno sem invadi-la",
    ],
    correctIndex: 3,
    explanation:
      "A Giardia se prende à superfície do intestino delgado pelo disco ventral. Ela altera a barreira e as microvilosidades e reduz a absorção de gordura e lactose, mas não invade o tecido. Diarreia com sangue sugere agentes invasivos, como a Entamoeba histolytica.",
    source: "Questão inédita · Tema: Protozoários intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-13',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Homem com história de disenteria tem febre e dor no hipocôndrio direito. O ultrassom mostra lesão única no lobo direito do fígado, e a sorologia para Entamoeba histolytica é positiva. Qual via levou o parasito ao fígado?",
    options: [
      "Ducto colédoco, após subida pelo duodeno",
      "Artéria hepática, após passagem pelo pulmão",
      "Veia porta, após invasão da mucosa do cólon",
      "Vasos linfáticos, após invasão do estômago",
    ],
    correctIndex: 2,
    explanation:
      "O trofozoíto invade o cólon, forma úlceras em botão de camisa e pode alcançar o fígado pela circulação portal. O lobo direito é o mais atingido, por receber mais sangue do cólon direito. Muitos pacientes já não têm diarreia quando o abscesso aparece.",
    source: "Questão inédita · Tema: Protozoários intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-14',
    subject: 'parasitologia',
    difficulty: 'Difícil',
    stem: "Exame de fezes de um homem sem sintomas mostra cistos com até quatro núcleos, relatados como Entamoeba histolytica/dispar. O que é necessário para definir a espécie?",
    options: [
      "Pesquisa de antígeno específico ou PCR nas fezes",
      "Nova microscopia com contagem dos núcleos do cisto",
      "Cultura de fezes em meio para enterobactérias",
      "Dosagem de eosinófilos no sangue periférico",
    ],
    correctIndex: 0,
    explanation:
      "Os cistos de E. histolytica, patogênica, e de E. dispar, não patogênica, são iguais ao microscópio. A diferenciação exige teste de antígeno específico ou biologia molecular. Um achado que sugere E. histolytica é o trofozoíto com hemácias no interior. Amebíase não costuma causar eosinofilia.",
    source: "Questão inédita · Tema: Protozoários intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-15',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Criança de 5 anos tem tosse seca, sibilos, eosinofilia e infiltrados pulmonares que mudam de lugar em poucos dias. Semanas depois, elimina um verme cilíndrico de 20 cm. O que causou o quadro respiratório?",
    options: [
      "Aspiração de ovos presentes na poeira da casa",
      "Fixação dos vermes adultos na mucosa brônquica",
      "Embolia de ovos nos capilares da artéria pulmonar",
      "Passagem das larvas pelos alvéolos durante o ciclo",
    ],
    correctIndex: 3,
    explanation:
      "É a síndrome de Löffler. As larvas de Ascaris lumbricoides atravessam a parede intestinal, chegam ao pulmão pelo sangue, rompem os alvéolos, sobem pela árvore brônquica e são deglutidas. Ancilostomídeos e Strongyloides também fazem ciclo pulmonar. Nessa fase, o exame de fezes pode ser negativo.",
    source: "Questão inédita · Tema: Helmintos intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-16',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Trabalhador rural que anda descalço tem cansaço, palidez e anemia microcítica e hipocrômica. As fezes têm ovos de ancilostomídeos. Qual é o mecanismo da anemia?",
    options: [
      "Consumo da vitamina B12 da dieta pelos vermes adultos",
      "Perda crônica de sangue pela mucosa do intestino delgado",
      "Hemólise causada por toxinas liberadas pelas larvas",
      "Bloqueio da eritropoese pela invasão da medula óssea",
    ],
    correctIndex: 1,
    explanation:
      "Necator americanus e Ancylostoma duodenale se fixam à mucosa do intestino delgado, rompem capilares e se alimentam de sangue. A perda contínua esgota o ferro. O consumo de vitamina B12, com anemia macrocítica, é próprio do Diphyllobothrium.",
    source: "Questão inédita · Tema: Helmintos intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-17',
    subject: 'parasitologia',
    difficulty: 'Difícil',
    stem: "Homem com asma recebe corticoide em dose alta e, dias depois, tem dor abdominal, infiltrado pulmonar e sepse por bactéria entérica. O escarro mostra larvas. Qual característica do parasito permitiu esse quadro?",
    options: [
      "Eliminação de ovos resistentes no escarro do paciente",
      "Formação de cistos latentes que se rompem no fígado",
      "Transmissão por picada de mosquito durante a internação",
      "Capacidade de completar o ciclo dentro do hospedeiro",
    ],
    correctIndex: 3,
    explanation:
      "O Strongyloides stercoralis faz autoinfecção: larvas se tornam infectantes ainda no intestino e reinvadem a mucosa. Com a imunidade reduzida, sobretudo por corticoide, a carga cresce muito e as larvas se disseminam, levando bactérias intestinais ao sangue. Por isso, convém tratar ou investigar antes de imunossuprimir quem vem de área endêmica.",
    source: "Questão inédita · Tema: Helmintos intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-18',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Criança tem coceira anal intensa à noite e dorme mal. Os exames de fezes são negativos. Qual exame tem maior chance de confirmar a principal hipótese?",
    options: [
      "Fita adesiva na região perianal, pela manhã",
      "Hemocultura colhida no pico da coceira",
      "Gota espessa colhida durante a madrugada",
      "Pesquisa de larvas nas fezes pelo método de Baermann",
    ],
    correctIndex: 0,
    explanation:
      "A fêmea do Enterobius vermicularis migra à noite para a região perianal e deposita ali os ovos, que raramente aparecem nas fezes. O método da fita adesiva (Graham) deve ser feito ao acordar, antes do banho. A transmissão entre moradores da casa é comum.",
    source: "Questão inédita · Tema: Helmintos intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-19',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Criança desnutrida com diarreia crônica e sangue nas fezes apresenta prolapso retal. Na mucosa exposta, há vermes finos presos pela extremidade anterior. Qual é o parasito?",
    options: [
      "Enterobius vermicularis",
      "Ascaris lumbricoides",
      "Trichuris trichiura",
      "Ancylostoma duodenale",
    ],
    correctIndex: 2,
    explanation:
      "O Trichuris trichiura tem forma de chicote e introduz a parte anterior, fina, na mucosa do cólon e do reto. Em cargas altas, causa colite, anemia e tenesmo, que favorecem o prolapso retal. Os ovos têm formato de barril, com dois tampões polares.",
    source: "Questão inédita · Tema: Helmintos intestinais · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-20',
    subject: 'parasitologia',
    difficulty: 'Difícil',
    stem: "Homem de área endêmica de Minas Gerais tem esplenomegalia e hemorragia por varizes de esôfago, com função hepática preservada. As fezes têm ovos de Schistosoma mansoni. O que causa a hipertensão portal?",
    options: [
      "Necrose dos hepatócitos pela invasão de cercárias",
      "Fibrose ao redor de ovos retidos nos ramos portais",
      "Trombose das veias hepáticas pelos vermes adultos",
      "Compressão da veia cava por granulomas do baço",
    ],
    correctIndex: 1,
    explanation:
      "Parte dos ovos é levada ao fígado e fica presa nos ramos da veia porta. A resposta granulomatosa leva à fibrose periportal (de Symmers), com hipertensão portal pré-sinusoidal. Como os hepatócitos são poupados, a função hepática fica preservada por muito tempo.",
    source: "Questão inédita · Tema: Esquistossomose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-21',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Turistas nadam em uma lagoa com caramujos do gênero Biomphalaria e, horas depois, têm coceira na pele. Semanas depois, têm febre e eosinofilia. Como ocorreu a infecção?",
    options: [
      "Penetração ativa de cercárias pela pele",
      "Ingestão de ovos presentes na água da lagoa",
      "Picada de mosquitos que se criam na margem",
      "Penetração de miracídios pela mucosa da boca",
    ],
    correctIndex: 0,
    explanation:
      "As cercárias do Schistosoma mansoni saem do caramujo e penetram na pele, causando a dermatite cercariana. A fase aguda, semanas depois, é a febre de Katayama. O miracídio, que sai do ovo eliminado nas fezes, infecta o caramujo, e não o ser humano.",
    source: "Questão inédita · Tema: Esquistossomose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-22',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Mulher vegetariana estrita tem convulsões, e a tomografia mostra cistos cerebrais, um deles com escólex visível. Como ela pode ter adquirido neurocisticercose?",
    options: [
      "Ingestão de cisticercos em verduras mal lavadas",
      "Ingestão de ovos de Taenia solium em água ou alimentos",
      "Penetração de larvas de Taenia pela pele dos pés",
      "Picada de inseto infectado por Taenia saginata",
    ],
    correctIndex: 1,
    explanation:
      "A cisticercose vem da ingestão de ovos eliminados nas fezes de uma pessoa com teníase. A carne suína malpassada, com cisticercos, causa teníase, que é o verme adulto no intestino. Por isso, quem não come carne também pode ter neurocisticercose. A Taenia saginata não causa cisticercose humana.",
    source: "Questão inédita · Tema: Teníase e cisticercose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-23',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Criador de ovelhas do Rio Grande do Sul tem cisto hepático com membranas internas e vesículas-filhas. Por que a ruptura do cisto durante um procedimento é perigosa?",
    options: [
      "Pode liberar ovos que infectam a equipe cirúrgica",
      "Pode liberar hipnozoítos e causar recaída tardia",
      "Pode causar anafilaxia e espalhar a infecção",
      "Pode ativar trofozoítos e causar colite invasiva",
    ],
    correctIndex: 2,
    explanation:
      "Na hidatidose, por Echinococcus granulosus, o líquido do cisto é muito antigênico, e seu extravasamento pode causar anafilaxia. Também contém protoescóleces, capazes de formar novos cistos. O ser humano se infecta ao ingerir ovos eliminados nas fezes do cão, e o cisto humano não contém ovos.",
    source: "Questão inédita · Tema: Hidatidose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-24',
    subject: 'parasitologia',
    difficulty: 'Média',
    stem: "Homem que morou em área endêmica do Recife tem linfedema crônico em uma perna. Para pesquisar microfilárias de Wuchereria bancrofti, em que momento a coleta de sangue é mais sensível?",
    options: [
      "Entre 6 horas e 10 horas",
      "Logo após uma refeição",
      "Durante o pico da febre",
      "Entre 22 horas e 2 horas",
    ],
    correctIndex: 3,
    explanation:
      "As microfilárias de W. bancrofti têm periodicidade noturna no sangue periférico, o que coincide com o horário em que o vetor, Culex quinquefasciatus, se alimenta. O linfedema vem da lesão dos vasos linfáticos pelos vermes adultos. Na fase crônica, a microfilaremia pode ser negativa, e a pesquisa de antígeno ajuda.",
    source: "Questão inédita · Tema: Filariose · Base: Neves — Parasitologia Humana",
  },
  {
    id: 'q-parasitologia-25',
    subject: 'parasitologia',
    difficulty: 'Fácil',
    stem: "Mulher tem corrimento amarelo-esverdeado e bolhoso, com odor forte e colo com pontos hemorrágicos. O exame a fresco mostra protozoários móveis e flagelados. Qual orientação decorre do ciclo do parasito?",
    options: [
      "Ferver a água da casa, para eliminar os cistos do parasito",
      "Tratar os animais domésticos, que são os reservatórios",
      "Usar repelente, para evitar nova picada pelo vetor",
      "Tratar também as parcerias sexuais, mesmo sem sintomas",
    ],
    correctIndex: 3,
    explanation:
      "O Trichomonas vaginalis só existe como trofozoíto, sem forma cística, e passa diretamente de pessoa a pessoa pelo contato sexual. Homens costumam não ter sintomas e reinfectam a parceira. O ser humano é o único hospedeiro.",
    source: "Questão inédita · Tema: Tricomoníase · Base: Neves — Parasitologia Humana",
  },
];
