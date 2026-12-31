# MedBasic Hub

Hub de estudos para o **ciclo básico de medicina (BR)**. Reúne revisão espaçada com importação de flashcards do Anki, questões comentadas com métricas por tópico, revisão espaçada de erros e simulado cronometrado, anatomia 3D didática, radioanatomia, fórmulas, simulação PK/PD, notas Cornell com pastas e transcrição local, planner com Pomodoro, agenda acadêmica, casos clínicos e um slot reservado para futura integração de IA. Funciona **local-first** (tudo salvo neste navegador, com custo zero); com Supabase configurado, oferece conta e sincronização privada entre dispositivos. O primeiro uso abre **100% limpo** — sem flashcards, notas ou provas de exemplo — e você pode gerenciar suas próprias disciplinas.

> **Uso educacional.** Não substitui orientação profissional nem deve ser usado para diagnóstico ou conduta clínica. Imagens e fórmulas são didáticas; revise sempre fontes e diretrizes oficiais.

## Site publicado

- **Acesse:** https://nayr-rc.github.io/medbasic/
- O deploy é automático pelo GitHub Pages (`.github/workflows/deploy-pages.yml`) a cada push na branch `main`; também pode ser disparado manualmente em **Actions → Deploy to GitHub Pages → Run workflow**.
- O build de produção usa o subcaminho `/medbasic/` (definido em `vite.config.ts`). No `npm run dev` o site fica em `http://localhost:5173/` e no `npm run preview` em `http://localhost:4173/medbasic/`.

## Como rodar

```bash
npm install
npm run dev       # servidor de desenvolvimento (http://localhost:5173/)
npm run build     # checagem TypeScript + build de produção (base /medbasic/)
npm run preview   # prévia do build (http://localhost:4173/medbasic/)
npm run lint      # oxlint
npm test          # testes de mesclagem entre aparelhos, métricas e revisão de erros do QBank, simulados (inclusive retomada), atalhos de teclado, importação do Anki, edição de flashcards, questões do Enamed, recursos P1 (imagem/tabela/flashcards) e exportação/importação .ics/caderno de erros (node --test)
```

## Módulos

1. **Visão Geral** — painel com cards pendentes, aproveitamento, progresso por disciplina, próximas provas e onboarding.
2. **Flashcards (FSRS)** — revisão espaçada inspirada no FSRS4Anki, por disciplina; "Errei" recoloca o card no fim da fila, é possível reagendar o filtro ativo para praticar livremente e importar baralhos do Anki (`.apkg` ou `.txt`, processados no navegador). Também é possível criar cards com **imagem** na frente/verso e cards de **Image Occlusion** (regiões ocultas desenhadas sobre a imagem) e **editar** qualquer card na aba "Todos" — frente, verso, fonte, disciplina, imagem (manter, trocar ou remover) e regiões de oclusão — preservando ID, tags, selo de revisão e todo o progresso FSRS. As mídias ficam no IndexedDB do navegador (e, com conta, no bucket privado `flashcard-media` do Supabase Storage).
3. **Banco de Questões (QBank)** — modos **Responder** (tutor com trava contra duplo clique, gabarito comentado, tempo por questão e filtros por origem/disciplina), **Erros** (revisão espaçada D+1/D+7/D+30, com **Caderno de erros em PDF**), **Desempenho** (taxa de acerto, tempo por questão, desempenho por disciplina e por tópico) e **Simulado** (prova cronometrada com relatório e retomada após recarregar), além do formulário "Nova questão" (com tópico opcional). Questões podem exibir **imagem, tabela, referências bibliográficas e selo "Revisado por"**. No modo de prática, atalhos de teclado permitem responder e navegar sem mouse.
4. **Notas Cornell** — Cues + anotações em Markdown + resumo, modo active recall, pastas por disciplina e transcrição local de voz (processada no dispositivo, anexada à nota só após confirmação).
5. **Planner & Pomodoro** — provas e tópicos por confiança (com contagem regressiva validada) e timer de foco por disciplina baseado em horário-alvo (não perde precisão com a aba em segundo plano), com aviso/notificação ao concluir.
6. **Agenda Acadêmica** — compromissos com data/hora, categoria, detalhes, lembretes locais, **exportação `.ics`** (Google Agenda, Outlook, Apple Calendário) com os mesmos lembretes e **importação `.ics`** de calendários externos, processada no navegador.
7. **Anatomia 3D** — atlas corporal rotacionável com camadas por sistema, busca, fichas e quiz.
8. **Radioanatomia** — três modalidades, com estruturas identificadas e quiz. **Raio X:** mão, cotovelo, joelho e pé (radiografias reais) e tórax (simulado). **Tomografia:** crânio, pescoço, tórax e abdome. **Ressonância:** encéfalo em T1. Tomografia e ressonância têm cortes axial, coronal e sagital, janelas, zoom e busca. Cada exame só é baixado quando aberto (até 7,3 MB).
9. **Calculadoras** — IMC, superfície corporal, Cockcroft-Gault, osmolaridade, ânion gap, cálcio corrigido e PAM, com validação de campos vazios/inválidos.
10. **Simulador PK/PD** — curva concentração plasmática × tempo (Cmax, Ctrough pré-dose, steady state, Ke).
11. **Casos Clínicos** — raciocínio fisiopatológico em etapas com pistas e feedback.
12. **Estudo com IA (Em breve)** — slot reservado para futura integração; o contrato tipado está em `src/lib/ai.ts` (`AiDraft`, `AiGenerateRequest`, `AiGenerateResult`, `StudyAiProvider`, `NOT_CONFIGURED`). Nenhuma chamada de LLM, geração local ou chave de API está ativa.
13. **Painel Administrativo (somente admins)** — aba visível apenas para contas em `public.app_admins`, com visão geral somente leitura (contas cadastradas, novos cadastros, logins recentes e questões respondidas), lista de usuários com busca por e-mail e paginação e espaço reservado para receita. A promoção é feita exclusivamente por SQL no banco; veja [Painel administrativo](#painel-administrativo-somente-leitura).

Em Flashcards, QBank, Notas e Planner, o botão de disciplinas permite **criar, renomear e excluir matérias** (as embutidas podem ser renomeadas; ao excluir, você escolhe manter os conteúdos, movê-los para outra matéria ou removê-los junto).

### Importação de flashcards do Anki

Em **Flashcards → Importar do Anki**, você importa baralhos exportados do Anki sem instalar nada e sem enviar o arquivo para servidores — todo o processamento acontece no seu navegador.

- **Formatos aceitos:** `.apkg` (pacotes legados com `collection.anki2`/`collection.anki21` e modernos com `meta` v3, `collection.anki21b` comprimido em zstd e schema 18) e `.txt`/`.tsv` (Notas em texto simples, com suporte a `#separator`, `#notetype`, `#deck`, `#tags`, `tags:` na primeira linha e colunas de notetype/baralho/tags/GUID). Arquivos `.colpkg` (coleção completa) não são aceitos: no Anki, exporte o baralho como `.apkg` ou `.txt`.
- **Prévia antes de importar:** mostra cards encontrados, baralhos, itens ignorados e avisos; você escolhe quais baralhos importar e a disciplina de destino de cada um. O app sugere a disciplina pelo nome do baralho (português/inglês, inclusive disciplinas personalizadas) e usa uma disciplina padrão editável para baralhos sem correspondência.
- **Conversão:** o HTML do Anki vira texto limpo; templates de cartão são resolvidos para frente/verso; cards *cloze* viram um card de frente/verso por lacuna (a dica fica entre colchetes e as demais lacunas são reveladas). Cards novos entram com FSRS zerado e revisão para hoje, com `source` “Anki · nome do baralho” e tags preservadas.
- **O que não é importado:** imagens e áudios (o texto mantém os marcadores `[imagem]`/`[som]` e a prévia avisa), cards **Image Occlusion** (ignorados e contabilizados no relatório) e notas sem cards no Anki.
- **Reimportação sem duplicar:** cada card do Anki recebe um ID determinístico. Reimportar o mesmo arquivo ignora os cards iguais; a opção **Atualizar cards já existentes (mesmo ID)** (ligada por padrão) atualiza frente, verso, fonte, tags e disciplina mantendo o progresso de revisão (FSRS). Desligada, os cards existentes ficam como estão.
- **Limites e segurança:** `.apkg` até 100 MB, `.txt`/`.tsv` até 25 MB, até 20.000 cards e 50.000 notas/registros por importação, coleção descompactada limitada a 256 MB. O `sql.js` (SQLite em WebAssembly) só é carregado ao importar um `.apkg`. Antes de aplicar, o app testa o espaço disponível no `localStorage` (normalmente cerca de 5 MB); se não couber, nada é alterado.

Implementação em `src/lib/ankiCore.ts` (helpers puros), `src/lib/ankiApkg.ts` (leitura do pacote), `src/lib/ankiRuntime.ts` (carregamento sob demanda) e `src/components/AnkiImportDialog.tsx`; testes com arquivos sintéticos legados, modernos e de texto em `tests/anki.test.ts`. A importação usa `fflate` (ZIP), `fzstd` (zstd) e `sql.js` (SQLite em WebAssembly), todos sob licença MIT, com avisos em [`public/licenses/THIRD-PARTY-NOTICES.txt`](./public/licenses/THIRD-PARTY-NOTICES.txt).

### Edição de flashcards

Na aba **Todos** de Flashcards, cada card tem o botão **Editar** (ícone de lápis). O formulário de edição carrega o card atual e permite alterar disciplina, frente, verso, fonte e tipo:

- **Texto ↔ imagem ↔ Image Occlusion:** ao trocar de tipo, o campo do tipo anterior é removido; a imagem atual é mantida se você não escolher outro arquivo, e pode ser trocada (novo upload) ou removida voltando para Texto. As regiões de oclusão existentes são carregadas no editor para ajuste.
- **Progresso preservado:** a edição mantém ID, tags, selo "Revisado por", datas, `dueDate` e todo o estado FSRS (`stability`, `difficulty`, `reps`, `lapses`, `lastReviewed`). A lógica pura fica em `src/lib/flashcardEdit.ts`, com testes em `tests/flashcardEdit.test.ts`.
- **Mídia órfã:** se a imagem antiga deixou de ser usada pelo card editado e por nenhum outro, o arquivo é removido do IndexedDB e do Storage (mesma regra da exclusão de cards). Cancelar a edição não altera o card.

### Atalhos de teclado do QBank

Nos modos **Responder**, **Erros** e **Histórico** (somente leitura) do QBank, com a tela visível e sem simulado em andamento:

- `A`–`E` ou `1`–`5` marcam a alternativa correspondente enquanto a questão ainda não foi respondida (apenas até a quantidade de alternativas existente).
- `Enter` ou `→` avançam para a próxima questão quando há uma disponível (após responder, em Responder/Erros; no histórico, sempre que houver próxima).
- `←` volta uma questão no **Histórico**.

Os atalhos são ignorados quando o foco está em campos de texto, selects, diálogos modais ou outra aba do app; `Enter` em botões/links focados continua pertencendo ao próprio controle (sem duplo disparo). O mapeamento puro fica em `src/lib/qbankKeyboard.ts` (`answerIndexFromShortcut`, `resolveQBankShortcut`), com testes em `tests/qbankKeyboard.test.ts`; o card da questão mostra uma dica dos atalhos disponíveis e os controles têm `aria-keyshortcuts`.

### Modelo anatômico e atribuições

O visualizador usa `public/models/anatomy-male.glb`, do projeto gratuito [Open Anatomy 3D](https://github.com/MervinR07/open-anatomy-3d), distribuído sob **CC BY 4.0**. O modelo tem mais de 120 estruturas nomeadas em camadas de pele, músculos, esqueleto, articulações, órgãos, vasos e nervos; a interface permite selecionar e isolar estruturas, ver seus nomes e focar cabeça, tórax, abdome ou pelve. O arquivo 3D é distribuído sem alterações. A renderização segue os materiais, shader da pele, câmera, iluminação e camadas padrão do viewer original; a adaptação Three.js está identificada em [`public/licenses/THIRD-PARTY-NOTICES.txt`](./public/licenses/THIRD-PARTY-NOTICES.txt). Os créditos do modelo e os termos estão em [`public/models/LICENSE-MODEL.txt`](./public/models/LICENSE-MODEL.txt). É um recurso educacional, não uma referência para diagnóstico ou conduta clínica.

O modelo usa compressão Meshopt decodificada pelo Three.js no navegador. Three.js está sob MIT, com aviso em [`public/licenses/THIRD-PARTY-NOTICES.txt`](./public/licenses/THIRD-PARTY-NOTICES.txt). As descrições anatômicas são síntese própria consultando [OpenStax: anatomia do coração](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) e [sistema respiratório](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-1-organs-and-structures-of-the-respiratory-system). A radioanatomia usa tomografias públicas e anônimas do conjunto [TotalSegmentator](https://doi.org/10.5281/zenodo.6802613) (CC BY 4.0), preparadas pelo [CT Anatomy Atlas](https://github.com/aminefourari/radiology). As radiografias dos membros são de Mikael Häggström, M.D. (CC0); a ressonância usa o modelo ICBM 152 com o Allen Human Reference Atlas (CC BY 4.0). Créditos e alterações em [`public/radiology/LICENSE.txt`](./public/radiology/LICENSE.txt).

## Banco de questões

O QBank já abre com **577 questões** embutidas, com 4 ou 5 alternativas, gabarito comentado e fonte:

| Origem (filtro no QBank) | Qtd. | Onde fica |
|---|---:|---|
| Banco geral do ciclo básico (11 disciplinas) | 270 | `src/data/seedQuestions.ts` + `src/data/questions/*.ts` (exceto `aulas*`, `enamed.ts` e `enamedProvas.ts`) |
| **Enamed · oficiais (INEP)** (2025 Caderno 2 e 2026 Caderno 1, 4 alternativas) | 26 | `src/data/questions/enamedProvas.ts` |
| **Enamed · inéditas** (casos clínicos, 4 alternativas; 4 com imagem e 5 com tabela) | 56 | `src/data/questions/enamed.ts` |
| **Minhas aulas · UFRB** (1º e 2º semestres) | 225 | `src/data/questions/aulas*.ts` |

No QBank, o filtro **Enamed** reúne as 26 oficiais e as 56 inéditas.

As questões com **imagem e tabela** ficam em `src/data/questions/enamed.ts` (`q-enamed-imagem-*` e `q-enamed-tabela-*`): usam as radiografias de `public/radiology/` (com créditos CC0/CC BY visíveis na legenda) ou tabelas estruturadas, sempre com `alt`, legenda, fonte e referências. O QBank e o Simulado renderizam esses blocos com `src/components/QuestionMedia.tsx`; o cadastro pelo formulário "Nova questão" continua aceitando apenas texto.

As **questões oficiais do Enamed** são itens das provas de 2025 (Caderno 2) e 2026 (Caderno 1) publicadas pelo INEP, selecionados porque a resolução depende de mecanismos do ciclo básico (fisiopatologia, farmacologia, microbiologia, embriologia, entre outros). Enunciados e gabaritos são os oficiais — com a fonte visível em cada questão (`ENAMED 2025 · Caderno 2 · Questão N (INEP)` ou `ENAMED 2026 · Caderno 1 · Questão N (INEP)`) —, e os comentários são autorais do MedBasic. Itens que dependem de imagem, de conduta de diretriz ou de saúde coletiva ficaram de fora, e as inéditas que repetiam o cenário de uma oficial foram aposentadas.

As questões **Enamed · inéditas** são escritas para o MedBasic e cobram o mecanismo do ciclo básico por trás de temas que caíram em 2025 e 2026 (indicados em cada fonte). Não reproduzem itens do Inep nem preveem a próxima prova. Todo o conteúdo deve ser revisado por alguém da área.

As questões de **Minhas aulas** foram montadas a partir dos seus próprios arquivos:
- **Farmacologia — Biointeração I (UFRB):** 30 questões de Farmacocinética, Farmacodinâmica e Introdução à Farmacologia.
- **Embriologia — Morfofuncionais II (UFRB):** 70 questões das semanas 1–9, placenta/membranas, anomalias congênitas, sistema reprodutor e 20 convertidas do *Estudo Dirigido UFRB* (gabarito conferido a partir dos slides e da literatura).
- **1º semestre — Biociências, Genética/Bioquímica e Propedêutica:** 35 questões (inclui as 10 do resumo de mitose/meiose/apoptose com gabarito convertidas; termodinâmica, MASLD, adiponectina e anamnese).
- **Bioquímica — Carboidratos:** 35 questões (21 originais dos Super Materiais de Carboidratos + 14 convertidas de provas antigas UFRB: 8 da 2ª Avaliação de Bioquímica Básica 2026.1 e 6 da 2ª Prova de Ciências Morfofuncionais I 2024.1; questões com figura foram puladas). As fontes citam apenas a prova/disciplina/edição, **sem nomes próprios de professores**; as questões continuam públicas no app.
- **Bioquímica — Lipídios e Proteínas:** 35 questões originais dos Super Materiais de Lipídios/Proteínas (Introdução e Metabolismo/Catabolismo) e de `Lipídios.pdf` (classificação, ácidos graxos, lipoproteínas, beta-oxidação, aminoácidos, estrutura de proteínas, hemoglobina, colágeno).
- **Sistema Tampão e Transporte pela Membrana:** 20 questões originais (12 de Sistema Tampão + 8 de Transporte através da membrana celular).

Distribuição atual por disciplina: Bioquímica 126 · Embriologia 101 · Farmacologia 70 · Fisiologia 53 · Histologia 42 · Anatomia 38 · Microbiologia 36 · Patologia 31 · Imunologia 30 · Genética 25 · Parasitologia 25.

**Para ampliar no futuro:** cada questão é um objeto `Question` (`id`, `subject`, `topic` opcional, `difficulty`, `stem`, `options[5]`, `correctIndex`, `explanation`, `source`; opcionais `image`, `table`, `references`, `reviewedBy`, `reviewedAt`). Basta adicionar um arquivo em `src/data/questions/` e importá-lo em `src/data/questions/index.ts` — o app mescla automaticamente apenas os IDs novos no `localStorage` de quem já usa, sem sobrescrever questões próprias (inclusive mudanças de `topic`, `image`, `table`, `references` e selo de revisão em questões embutidas). Para o filtro “Minhas aulas”, use IDs com prefixo `q-aufrb-`; para o filtro “Enamed”, `q-enamed-` (as oficiais usam `q-enamed-oficial-AAAA-NNN`). IDs embutidos retirados do banco entram em `RETIRED_BUILT_IN_IDS` e são removidos das cópias salvas no carregamento/sincronização; as tentativas órfãs já são ignoradas nas métricas. Quebras de linha no `stem` (tabelas de exames, por exemplo) são exibidas no QBank e na página inicial.

### Métricas, tempo por questão e revisão espaçada de erros

- A aba **Desempenho** resume todas as tentativas válidas do banco: taxa de acerto (com acertos e erros), total de respostas, questões respondidas, erros pendentes, **tempo médio por questão** e **tempo total em questões** (só tentativas com tempo registrado), barra acertos × erros, desempenho por disciplina (com tempo médio) e **desempenho por tópico** — do mais fraco para o mais forte, mostrando os 10 primeiros e um botão para expandir todos. Sem tentativas, as taxas e tempos aparecem como “—”.
- **Tempo por questão:** no modo Responder e no modo Erros, o tempo de leitura é medido do momento em que a questão aparece (ou da última resposta) até a alternativa ser marcada; o relógio pausa com a aba em segundo plano e cada tentativa é limitada a 30 minutos (`MAX_QUESTION_TIME_MS` em `src/lib/qbankStats.ts`). O tempo fica salvo em `QuestionAttempt.timeSpentMs` e é sincronizado junto com as tentativas.
- **Tópicos:** as 577 questões embutidas têm `topic` (campo opcional no tipo `Question`); questões criadas pelo aluno podem receber um tópico no formulário "Nova questão". Questões sem tópico entram como “Sem tópico” nas métricas.
- **Revisão espaçada de erros (D+1, D+7, D+30):** derivada do histórico de tentativas, sem guardar estado extra. Errar uma questão a coloca para revisão em **D+1**; acertar a partir do vencimento avança D+1 → D+7 → D+30; acertar em D+30 **gradua** a questão (sai da fila de revisão). Acertar **antes** do vencimento não antecipa a revisão (mantém a data agendada) e errar de novo reinicia em D+1.
- O modo **Erros** mostra primeiro as revisões vencidas e depois os erros ainda no prazo, cada questão com um selo `D+n · para revisar hoje` ou `volta em N dias`. O contador da aba e os botões consideram as revisões vencidas + questões com última tentativa incorreta. A Visão Geral prioriza, no cartão "Próximo passo": flashcards vencidos → **erros vencidos para revisar hoje** → continuar a matéria da última resposta → responder questões.
- A seção **Revisão espaçada de erros** no painel de Desempenho mostra quantas revisões estão para hoje, quantas estão agendadas e a data da próxima. O botão **Navegar questões erradas** continua abrindo o histórico somente leitura.
- O botão **Caderno de erros (PDF)** gera, no próprio navegador, um caderno A4 com as questões erradas pendentes (enunciado, imagem/tabela, alternativas, sua resposta, gabarito, comentário, fonte, referências, prazo da revisão e espaço para anotações) e abre a janela de impressão; escolha **Salvar como PDF** para guardar o arquivo. Lógica em `src/lib/errorNotebook.ts`, com teste em `tests/errorNotebook.test.ts`.
- Tentativas de questões que não existem mais no banco são ignoradas nos cálculos. A lógica fica em `src/lib/qbankStats.ts` e `src/lib/nextStep.ts`, com testes em `tests/qbankStats.test.ts` e `tests/nextStep.test.ts`.

### Simulado cronometrado

- Na aba **Simulado** do QBank você escolhe disciplina, origem das questões (todas, Enamed, aulas da UFRB, banco geral ou adicionadas por você), quantidade (10, 20, 30 ou 50 — limitada ao pool disponível) e tempo de prova (15, 30, 45, 60, 90 minutos ou sem cronômetro). As questões são sorteadas sem repetição.
- Durante a prova não há gabarito: você marca a alternativa, pode limpar a seleção, navegar entre questões pela folha de respostas e finalizar quando quiser. Com cronômetro, o tempo restante fica fixo em um painel no topo (sem deriva); ao zerar, o simulado é **entregue automaticamente** com o que estiver marcado.
- **Retomada após recarregar:** a prova em andamento é salva automaticamente neste navegador (a cada navegação, resposta, troca de visibilidade da aba, fechamento e a cada 5 s), com as questões sorteadas, alternativas marcadas e tempos por questão. Ao abrir o QBank, o simulado em andamento é restaurado direto na aba Simulado, na questão em que você parou, com o mesmo prazo — o tempo em que a aba ficou fechada conta se houver cronômetro, e um simulado cujo prazo expirou é entregue automaticamente ao retomar. O tempo parcial da questão atual é somado uma única vez ao total dela. Enquanto a prova está em andamento, fechar ou recarregar a página ainda pede confirmação; ao finalizar a prova (ou limpar os dados da conta neste navegador), a sessão local é apagada. Ela fica **somente neste navegador**, separada por usuário, **não entra no backup nem na sincronização** (`mock_exam_running` em `LOCAL_ONLY_KEYS`).
- O **relatório** mostra nota (acertos ÷ total de questões; questões sem resposta contam como erro), tempo total, respondidas/sem resposta, tempo médio por questão, comparação com o simulado anterior e tabelas por disciplina, tópico, dificuldade e origem, além da revisão comentada de todas as questões (ou só dos erros). É possível **refazer os erros** em um novo simulado e excluir simulados do histórico.
- As questões respondidas do simulado viram tentativas no histórico do QBank (com `timeSpentMs`) na finalização, alimentando as métricas e a revisão de erros. O simulado finalizado fica salvo em `mock_exams` (snapshot das questões, respostas, tempos e nota), entra no backup e sincroniza entre aparelhos. Lógica em `src/lib/mockExam.ts`, `src/lib/mockExamSession.ts` e `src/components/MockExam.tsx`, com testes em `tests/mockExam.test.ts`, `tests/mockExamSession.test.ts` e validação de importação em `tests/storageValidation.test.ts`.

### Importação de `.ics` na Agenda

Em **Agenda → Importar .ics**, você escolhe um arquivo `.ics` exportado do Google Agenda, Outlook, Apple Calendário ou do próprio MedBasic Hub. Nada é enviado a servidores: o arquivo é lido e interpretado no navegador.

- **O que é importado:** eventos `VEVENT` com data/hora (UTC com `Z`, hora local, `TZID` IANA — inclusive fusos com prefixo `/` — ou dia inteiro, agendado às 09:00 com a observação "Evento de dia inteiro"). Linhas dobradas são desdobradas, textos escapados são restaurados e a categoria é inferida de `CATEGORIES` ou do título/descrição (prova, trabalho, atividade ou outro). Local e descrição vão para os detalhes do compromisso.
- **O que é ignorado:** eventos com `RRULE` (recorrentes não são expandidos e são contados como "recorrentes (não expandidos)"), eventos `STATUS:CANCELLED` e `VALARM` (lembretes internos do arquivo não viram eventos nem detalhes). Eventos sem data válida, sem `DTSTART` ou truncados são contados como inválidos. O limite de tamanho é 2 MB (`MAX_AGENDA_ICS_BYTES`).
- **Resultado da importação:** após importar, a Agenda informa quantos eventos entraram e quantos itens foram ignorados (duplicados, inválidos, recorrentes, cancelados). A importação **não sobrescreve** compromissos existentes: cada evento recebe um ID determinístico `agenda-ics-*` derivado do `UID` (ou do conteúdo, quando não há `UID`), então reimportar o mesmo arquivo não duplica nada. Os lembretes locais do MedBasic seguem o padrão dos compromissos criados no app.

Lógica em `src/lib/agendaIcs.ts` (`parseAgendaIcs`, `mergeImportedAgendaItems`, `agendaItemIdFromIcsUid`) e `src/pages/Agenda.tsx`, com testes em `tests/agendaIcs.test.ts`.

## Como conseguir / adicionar questões

- Use o filtro **Origem** no topo do QBank (`Todas`, `Enamed`, `Minhas aulas · UFRB`, `Banco geral`, `Adicionadas por mim`) e o filtro por disciplina.
- Para o dia a dia, adicione questões das suas listas, professor e grupos de estudo pelo botão **Nova questão** (disciplina, tópico opcional, dificuldade, enunciado, 4–5 alternativas, gabarito, comentário e fonte). Questões adicionadas por você podem ser excluídas no próprio card.
- Você também pode restaurar seu JSON via **Backup / Restaurar** no menu lateral (somente chaves conhecidas e formatos válidos são aceitos; backup inválido é recusado sem apagar seus dados).
- Este projeto **não distribui nem incentiva copiar bancos comerciais protegidos** (UWorld/AMBOSS/etc.). Use fontes que você tem direito de estudar e sempre confira o gabarito com o material oficial.
- Questões montadas a partir de material de aula são **didáticas e devem ser conferidas** com os slides/livros oficiais antes de usar como gabarito de prova.

## Primeiro uso

- O app abre **limpo**: `flashcards`, `notes`, `exams`, `pomodoro_logs`, `attempts`, `note_folders`, `agenda_items` e `mock_exams` começam vazios. O QBank já vem com as 577 questões embutidas.
- Os dados ficam no `localStorage` com o prefixo `medbasic_hub_v1_` (separados por usuário quando há conta). O tema claro/escuro é persistido e aplicado antes da primeira pintura, sem "flash" de tema.
- A IA continua apenas como placeholder "Em breve" em `src/lib/ai.ts`, sem chamadas externas nem chaves.

## Conta, dados e backup

O app pode funcionar sem conta, guardando dados neste navegador. Para ativar cadastro, login e sincronização entre dispositivos, configure o Supabase seguindo o procedimento abaixo. Os dados pessoais de cada conta ficam na tabela `public.user_data`, com políticas de Row Level Security (RLS) que permitem acesso somente ao usuário autenticado correspondente. O banco nunca recebe as questões embutidas no site; somente questões criadas pelo aluno são sincronizadas.

Ao entrar pela primeira vez, os dados anônimos existentes neste navegador são migrados para a conta e removidos do espaço local não associado. Depois disso, o cache local é separado por ID de usuário. A sincronização mescla as listas item a item entre aparelhos (criações, edições e exclusões não ressuscitam itens; edições concorrentes da mesma nota preservam as duas versões), com testes em `tests/syncMerge.test.ts` (`npm test`).

**Mídia de flashcards:** as imagens de flashcards e de Image Occlusion ficam no IndexedDB do navegador e, com conta e a migração P1 aplicada, são enviadas ao bucket privado `flashcard-media` em `<user_id>/<media_id>`; ao excluir o último card que usa uma imagem, o arquivo local e o remoto são removidos.

O **Backup** exporta os dados da conta atual (ou locais) em JSON, exceto chaves apenas locais do navegador (como a sessão do simulado em andamento, `mock_exam_running`). **Restaurar** valida o arquivo inteiro antes de tocar no armazenamento, faz um snapshot das chaves atuais, grava as novas, remove chaves obsoletas e desfaz tudo em caso de falha (transacional); um backup sem `theme` mantém o tema atual. Com conta, a restauração também atualiza o backend de forma transacional, com rollback local se a sincronização falhar. A interface distingue JSON inválido, backup fora do formato esperado, erro de leitura e falha de gravação no navegador (armazenamento cheio/bloqueado) sem apagar seus dados.

### Painel administrativo (somente leitura)

O acesso ao painel é definido **apenas no banco**, pela tabela `public.app_admins` (uma linha por conta administradora). Não existe botão, rota ou RPC no aplicativo para promover ninguém: a chave publicável usada no frontend não altera schema nem grava nessa tabela. A tabela tem RLS ligada e nenhum privilégio direto para `anon`/`authenticated`; toda leitura passa por funções `security definer` que verificam `public.is_admin()` e revogam execução de `public`/`anon`.

1. Execute [supabase/migrations/20261229000000_create_admin_panel.sql](./supabase/migrations/20261229000000_create_admin_panel.sql) no **SQL Editor** (depois da migração de `user_data`). Ela cria `app_admins`, `is_admin()`, `admin_overview()`, `admin_list_users(p_search, p_limit, p_offset)` e recarrega o cache do PostgREST.
2. Para promover uma conta **já existente** (não é preciso criar outra conta), rode no SQL Editor trocando o e-mail:
   ```sql
   insert into public.app_admins (user_id)
   select id
   from auth.users
   where lower(email) = lower('email@exemplo.com')
   on conflict (user_id) do nothing;

   select u.email, a.created_at as admin_desde
   from public.app_admins as a
   join auth.users as u on u.id = a.user_id
   order by a.created_at;
   ```
   O `insert` deve afetar **1 linha** e a consulta abaixo mostra a conta promovida. Se afetar 0 linhas, confira se o e-mail está grafado corretamente e se a conta já foi criada pelo cadastro normal do app (ou se já era admin).
3. A conta promovida passa a ver o grupo **Administração → Painel Administrativo** no menu após entrar novamente ou recarregar a página (o status é consultado ao abrir a sessão). Para remover o acesso:
   ```sql
   delete from public.app_admins
   where user_id = (
     select id from auth.users where lower(email) = lower('email@exemplo.com')
   );
   ```

O painel é somente leitura e mostra:

- **Usuários ativos** = total de contas cadastradas na plataforma; **Novos (30 dias)** e **Logins (30 dias)** com os recortes de 7 dias. “Logins” conta contas cujo `last_sign_in_at` (Supabase Auth) está no período — não há heartbeat nem rastreamento contínuo de uso.
- **Questões respondidas** = soma das tentativas salvas no QBank em `user_data` (`key = 'attempts'`); inclui repetições da mesma questão.
- **Usuários** = e-mail, data de cadastro, último login, questões respondidas e plano (`Gratuito` por enquanto), com busca por trecho do e-mail (sem diferenciar maiúsculas/minúsculas), paginação de 25 em 25 e atualização manual.
- **Receita** = espaço reservado “Em breve”, sem números fictícios. Quando houver assinatura, a seção passa a exibir métricas financeiras vindas de uma tabela própria e de webhooks validados no servidor (a decisão de provedor e planos fica para depois).

As funções administrativas retornam apenas os campos necessários acima. O painel não permite excluir usuários, alterar dados de estudo, mudar planos nem gerenciar administradores.

### Configurar o Supabase

1. Crie um projeto Supabase e execute, nesta ordem, no SQL Editor: [supabase/migrations/20261227000000_create_user_data.sql](./supabase/migrations/20261227000000_create_user_data.sql) (tabela `user_data`, políticas RLS e função transacional usada para restaurar backups), [supabase/migrations/20261229000000_create_admin_panel.sql](./supabase/migrations/20261229000000_create_admin_panel.sql) (painel administrativo), [supabase/migrations/20261230000000_add_mock_exams_user_data.sql](./supabase/migrations/20261230000000_add_mock_exams_user_data.sql) (inclui a chave `mock_exams` dos simulados no check de `user_data` e em `replace_my_user_data`) e [supabase/migrations/20261231000000_p1_reports_and_media.sql](./supabase/migrations/20261231000000_p1_reports_and_media.sql) (cria o bucket privado `flashcard-media` no Storage, com limite de 5 MB por imagem e políticas que restringem cada usuário à própria pasta `<user_id>/`; a chave `reports` incluída nessa migração permanece no banco, sem uso no app). Quem já aplicou a migração de `user_data` antes só precisa rodar as que ainda faltarem, na ordem. **Sem a migração P1**, o upload de imagens de flashcards não funciona (os flashcards com imagem continuam salvos apenas neste navegador, via IndexedDB).
2. Em **Authentication → URL Configuration**, adicione `https://nayr-rc.github.io/medbasic/` como URL permitida para confirmação e recuperação de senha. Configure essa URL como Site URL.
3. Em **Project Settings → API**, copie a URL do projeto e a chave publicável/anon. A chave publicável é usada no navegador e não concede acesso aos dados sem autenticação e RLS. **Nunca** coloque a `service_role` no frontend.
4. Para desenvolvimento, copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. `.env.local` é ignorado pelo Git.
5. Para GitHub Pages, crie as variáveis de repositório `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Settings → Secrets and variables → Actions → Variables** e rode o workflow **Deploy to GitHub Pages**. O workflow incorpora esses valores ao build público; por isso somente use a chave publicável.
6. Habilite confirmação de e-mail e configure o provedor de e-mail nas configurações de Auth do projeto antes de abrir o cadastro a alunos. As senhas são gerenciadas pelo Supabase Auth; o MedBasic não as armazena.

O login por e-mail/senha, confirmação do cadastro, recuperação e atualização de senha estão incluídos. Login Google/OAuth exige configuração adicional no Google Cloud e no Supabase e não está ativado nesta primeira etapa.

## Equipe de subagentes (OpenCode)

As definições ficam versionadas em `.opencode/agents/` (e disponíveis em escopo global em `~/.config/opencode/agents/` nesta máquina). Para acionar, peça ao agente principal pelo nome — por exemplo: *"use o `revisor-codigo` para revisar o projeto"* — ou mencione `@revisor-codigo`.

| Subagente | Papel | Permissões |
|---|---|---|
| `revisor-codigo` | Revisão independente **desde o zero**: correção, dados/localStorage, segurança, acessibilidade, performance, coerência README × código. Entrega achados por severidade com `arquivo:linha`. | Somente leitura; nega edição/subagentes; shell restrito a `git status/diff/log` e `npm.cmd run lint/build`. |
| `corretor` | Engenheiro de correção: aplica a menor mudança segura para cada achado, preserva schema/backup local e valida com lint/build/verificações direcionadas. | Pode ler, editar e rodar shell; não faz commit nem push. |
| `tech-lead` | Tech lead de produto e engenharia: diagnostica o produto, propõe melhorias priorizadas por impacto × esforço, roadmap e o que **não** fazer agora. | Somente leitura; nega edição/subagentes; shell restrito a `git status/log` e `npm.cmd run lint/build`. |
| `tech-lead-frontend` | Tech lead de frontend e design: audita UI/UX, design system, acessibilidade, responsividade e performance; pode implementar melhorias visuais coesas quando solicitado. | Pode ler, editar e rodar shell; não faz commit nem push. |

Fluxo sugerido: rodar `revisor-codigo`, `tech-lead` e `tech-lead-frontend` (auditoria) → priorizar → `corretor` aplica correções de lógica/segurança/dados e `tech-lead-frontend` aplica o polimento visual → validar `npm.cmd run lint` + `npm.cmd run build` + `npm.cmd test` + preview → o agente principal revisa o diff, commita e faz push (o que dispara o deploy no GitHub Pages).

## Aviso

Fins exclusivamente educacionais para estudo do ciclo básico. **Não substitui orientação profissional e não deve ser usado para diagnóstico ou decisão clínica.** Imagens, casos e fórmulas são simplificados/didáticos; revise sempre fontes, literatura e diretrizes atualizadas antes de qualquer aplicação real.
