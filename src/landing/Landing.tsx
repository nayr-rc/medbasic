import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Calculator,
  CalendarDays,
  Check,
  Activity,
  BookOpen,
  Plus,
  Stethoscope,
  Timer,
  Upload,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { CT_FRAMES, CT_SHEET, type CtTone } from './ctFrames';
import { BUILT_IN_QUESTIONS } from '../data/questions';
import { CT_EXAMS, MRI_EXAMS, XRAY_EXAMS } from '../data/radiologyExams';
import { DEFAULT_SUBJECTS } from '../data/subjects';
import { LOGIN_HASH, SIGNUP_HASH } from './authRoute';

const asset = (file: string) => `${import.meta.env.BASE_URL}landing/${file}`;

const TONES: Record<CtTone, string> = {
  arteria: '#f07f76',
  veia: '#82a9fb',
  'via-aerea': '#5fe0cc',
  esofago: '#f3cb68',
  'veia-pulmonar': '#d5a2ef',
};

const FIRST_FRAME = 4;
const RESTING_FRAME = 16;

const OFFICIAL_QUESTIONS = BUILT_IN_QUESTIONS.filter((q) =>
  q.id.startsWith('q-enamed-oficial-')
).sort((a, b) => a.id.localeCompare(b.id));
const ENAMED_OFFICIAL_COUNT = OFFICIAL_QUESTIONS.length;
const ENAMED_INEDITAS_COUNT =
  BUILT_IN_QUESTIONS.filter((q) => q.id.startsWith('q-enamed-')).length - ENAMED_OFFICIAL_COUNT;
const SAMPLE_QUESTION =
  OFFICIAL_QUESTIONS.find((q) => q.id === 'q-enamed-oficial-2026-041') ?? OFFICIAL_QUESTIONS[0];
const SAMPLE_QUESTION_INDEX = Math.max(0, OFFICIAL_QUESTIONS.indexOf(SAMPLE_QUESTION));

const NUMBERS = [
  [String(BUILT_IN_QUESTIONS.length), 'questões com gabarito comentado'],
  [String(DEFAULT_SUBJECTS.length), 'disciplinas do ciclo básico'],
  [
    String(XRAY_EXAMS.length + CT_EXAMS.length + MRI_EXAMS.length),
    'exames de imagem: raio X, tomografia e ressonância',
  ],
  ['1', 'corpo humano em 3D, separado por sistemas'],
];

const SCREENS = [
  {
    id: 'questoes',
    tab: 'Questões',
    title: 'Responda e entenda o porquê na hora',
    text: 'Filtre por disciplina ou só pelo Enamed. Cada resposta abre o comentário, e o que você errou vai para um caderno à parte.',
    alt: 'Banco de questões com uma questão de patologia respondida corretamente',
  },
  {
    id: 'flashcards',
    tab: 'Flashcards',
    title: 'Revise antes de esquecer',
    text: 'Diga se foi fácil ou difícil lembrar, e o card volta no dia certo. Se você já usa Anki, traga seus baralhos.',
    alt: 'Flashcard de anatomia com a resposta aberta e quatro opções de dificuldade',
  },
  {
    id: 'radiologia',
    tab: 'Radioanatomia',
    title: 'Aprenda a ler exames desde o básico',
    text: 'Raio X, tomografia e ressonância, com as estruturas identificadas e um modo para praticar os nomes.',
    alt: 'Tomografia de tórax com lobos pulmonares e vasos coloridos e numerados',
  },
  {
    id: 'anatomia',
    tab: 'Anatomia 3D',
    title: 'Gire, aproxime e tire camadas',
    text: 'Explore o corpo por sistema, busque uma estrutura pelo nome ou peça para ser testado.',
    alt: 'Modelo tridimensional do corpo humano com ossos, vasos e órgãos',
  },
  {
    id: 'desempenho',
    tab: 'Desempenho',
    title: 'Saiba o que estudar em seguida',
    text: 'Sua taxa de acerto geral e por disciplina mostra onde a próxima hora de estudo rende mais.',
    alt: 'Métricas com taxa de acerto, total de respostas e erros pendentes',
  },
];

const TOOLS = [
  { icon: BookOpen, name: 'Notas Cornell', text: 'Perguntas de um lado, anotações do outro e um modo que esconde a resposta.' },
  { icon: Timer, name: 'Planner e Pomodoro', text: 'Divida cada prova em tópicos e marque o quanto você confia em cada um.' },
  { icon: CalendarDays, name: 'Agenda acadêmica', text: 'Provas, trabalhos e aulas, com lembretes.' },
  { icon: Calculator, name: 'Calculadoras', text: 'Clearance de creatinina, ânion gap, osmolaridade e outras, com a fórmula à vista.' },
  { icon: Activity, name: 'Simulador PK/PD', text: 'Mude dose, intervalo e meia-vida e veja a curva do fármaco responder.' },
  { icon: Stethoscope, name: 'Casos clínicos', text: 'Escreva sua hipótese antes de ver o raciocínio esperado.' },
];

const FAQ = [
  ['Quanto custa?', 'O cadastro é gratuito e não pede cartão.'],
  [
    'Para quem é o MedBasic?',
    'Para quem está no ciclo básico de Medicina: anatomia, fisiologia, bioquímica, histologia, farmacologia, microbiologia, parasitologia, patologia, imunologia, embriologia e genética.',
  ],
  [
    'As questões são de provas oficiais?',
    `Em parte. O banco traz ${ENAMED_OFFICIAL_COUNT} questões oficiais do Enamed 2025 e 2026 (INEP), com fonte e gabarito oficial, escolhidas porque a resolução depende de mecanismos do ciclo básico, além de ${ENAMED_INEDITAS_COUNT} questões inéditas escritas para o MedBasic no formato de caso clínico com quatro alternativas. As demais questões são autorais e não reproduzem provas. Use junto com seus livros e professores.`,
  ],
  [
    'Dá para trazer meus baralhos do Anki?',
    'Sim. Exporte o baralho em .apkg ou as notas em .txt e importe na área de Flashcards.',
  ],
  [
    'Funciona no celular?',
    'Sim, direto no navegador, sem instalar nada. Entre com a mesma conta e seus dados aparecem no outro aparelho.',
  ],
  [
    'Quem vê o que eu estudo?',
    'Suas notas, respostas e flashcards ficam ligados à sua conta e não aparecem para outros alunos. Você pode baixar um backup quando quiser.',
  ],
];

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#c9efe7] text-[#06211f]">
        <Logo className="h-[22px] w-[22px]" />
      </span>
      <span className="text-lg font-semibold text-white">MedBasic</span>
    </span>
  );
}

const SIGNUP_LIGHT =
  'inline-flex min-h-12 items-center justify-center rounded-md bg-[#c9efe7] px-6 text-base font-semibold text-[#06211f] transition-colors hover:bg-white focus-visible:outline-white';

/** Tomografia do topo: o visitante percorre os cortes; ao abrir, ela sobe sozinha uma vez. */
function CtScroller() {
  const [frame, setFrame] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? RESTING_FRAME : FIRST_FRAME
  );
  const [loaded, setLoaded] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (!loaded || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (touched.current) {
        window.clearInterval(timer);
        return;
      }
      setFrame((current) => {
        if (current >= RESTING_FRAME) {
          window.clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, 170);
    return () => window.clearInterval(timer);
  }, [loaded]);

  const { columns, rows, width, height } = CT_SHEET;
  const { level, structures } = CT_FRAMES[frame];
  return (
    <div>
      <div
        className="relative overflow-hidden mix-blend-screen"
        style={{
          aspectRatio: `${width} / ${height}`,
          maskImage: 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)',
        }}
      >
        <img
          src={asset('torax-cortes.webp')}
          alt={`Corte axial de tomografia do tórax: ${level}`}
          onLoad={() => setLoaded(true)}
          className="absolute max-w-none"
          style={{
            width: `${columns * 100}%`,
            height: `${rows * 100}%`,
            left: `${-(frame % columns) * 100}%`,
            top: `${-Math.floor(frame / columns) * 100}%`,
          }}
        />
      </div>

      <label className="mt-1 block">
        <span className="flex items-baseline justify-between gap-4">
          <span className="text-xl font-semibold text-white">{level}</span>
          <span className="text-sm text-[#a9c9c4] tabular-nums">
            Corte {frame + 1} de {CT_FRAMES.length}
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={CT_FRAMES.length - 1}
          value={frame}
          aria-label="Percorrer os cortes do tórax"
          aria-valuetext={`${level}, corte ${frame + 1} de ${CT_FRAMES.length}`}
          onPointerDown={() => {
            touched.current = true;
          }}
          onChange={(event) => {
            touched.current = true;
            setFrame(Number(event.target.value));
          }}
          className="mt-3 h-8 w-full cursor-grab accent-[#5fe0cc] active:cursor-grabbing"
        />
      </label>
      <ul className="mt-1 flex min-h-14 flex-wrap content-start gap-x-5 gap-y-1.5 text-sm text-[#d6e8e5]">
        {structures.map(([name, tone]) => (
          <li key={name} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: TONES[tone] }}
            />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlatformTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const screen = SCREENS[active];

  const handleKey = (event: KeyboardEvent) => {
    const last = SCREENS.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (active + 1) % SCREENS.length
        : event.key === 'ArrowLeft'
          ? (active + last) % SCREENS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="mt-10">
      <div
        role="tablist"
        aria-label="Telas do MedBasic"
        onKeyDown={handleKey}
        className="flex gap-x-7 overflow-x-auto border-b border-line"
      >
        {SCREENS.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`aba-${item.id}`}
            aria-selected={index === active}
            aria-controls="painel-plataforma"
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={`min-h-12 shrink-0 cursor-pointer border-b-2 text-base font-medium transition-colors focus-visible:-outline-offset-2 ${
              index === active
                ? 'border-accent text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {item.tab}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="painel-plataforma"
        aria-labelledby={`aba-${screen.id}`}
        className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,18rem)_1fr] lg:gap-12"
      >
        <div>
          <h3 className="text-2xl leading-tight font-semibold text-ink">{screen.title}</h3>
          <p className="mt-3 leading-relaxed text-muted">{screen.text}</p>
        </div>
        <img
          key={screen.id}
          src={asset(`tela-${screen.id}.webp`)}
          alt={screen.alt}
          width={1280}
          height={800}
          loading="lazy"
          className="h-auto w-full rounded-lg border border-line-strong/60"
        />
      </div>
    </div>
  );
}

function SampleQuestion() {
  const [questionIndex, setQuestionIndex] = useState(SAMPLE_QUESTION_INDEX);
  const [answer, setAnswer] = useState<number | null>(null);
  const question = OFFICIAL_QUESTIONS[questionIndex] ?? SAMPLE_QUESTION;
  const { stem, options, correctIndex, explanation, source } = question;
  const answered = answer !== null;
  const isOfficial = question.id.startsWith('q-enamed-oficial-');

  const handleNext = () => {
    setAnswer(null);
    setQuestionIndex((current) => (current + 1) % OFFICIAL_QUESTIONS.length);
  };

  return (
    <div>
      <p className="mb-3 text-xs font-semibold tracking-[0.12em] text-[#5fe0cc] uppercase">
        {isOfficial ? 'Questão oficial do Enamed' : 'Questão inédita'} · responda sem login
      </p>
      <p
        id="questao-exemplo"
        className="text-xl leading-relaxed whitespace-pre-line text-white"
      >
        {stem}
      </p>
      <div role="group" aria-labelledby="questao-exemplo" className="mt-6 space-y-2.5">
        {options.map((option, index) => {
          const correct = answered && index === correctIndex;
          const wrong = answered && index === answer && index !== correctIndex;
          return (
            <button
              key={index}
              type="button"
              disabled={answered}
              onClick={() => setAnswer(index)}
              className={`flex min-h-12 w-full items-start gap-3 rounded-md border px-4 py-3 text-left leading-snug transition-colors focus-visible:outline-white ${
                correct
                  ? 'border-[#5fe0cc] bg-[#5fe0cc]/15 text-white'
                  : wrong
                    ? 'border-[#f07f76] bg-[#f07f76]/15 text-white'
                    : answered
                      ? 'border-white/15 text-[#a9c9c4]'
                      : 'cursor-pointer border-white/30 text-[#e3f0ee] hover:border-white hover:bg-white/5'
              }`}
            >
              <span className="font-semibold" aria-hidden="true">
                {'ABCD'[index]}
              </span>
              <span className="flex-1">{option}</span>
              {correct && <Check className="h-5 w-5 shrink-0 text-[#5fe0cc]" aria-label="Resposta correta" />}
              {wrong && <X className="h-5 w-5 shrink-0 text-[#f07f76]" aria-label="Sua resposta" />}
            </button>
          );
        })}
      </div>
      <div role="status">
        {answered && (
          <div className="mt-6 border-l-2 border-[#5fe0cc] pl-5">
            <p className="font-semibold text-white">
              {answer === correctIndex ? 'Você acertou.' : `A resposta é ${'ABCD'[correctIndex]}.`}
            </p>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-[#d6e8e5]">{explanation}</p>
            {source && <p className="mt-3 text-sm text-[#a9c9c4]">Fonte: {source}</p>}
          </div>
        )}
      </div>
      {answered && OFFICIAL_QUESTIONS.length > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#a9c9c4]">
            Questão {questionIndex + 1} de {OFFICIAL_QUESTIONS.length} oficiais
          </p>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-11 items-center rounded-md border border-white/30 px-4 text-sm font-semibold text-white hover:border-white hover:bg-white/5 focus-visible:outline-white"
          >
            Próxima questão oficial
          </button>
        </div>
      )}
    </div>
  );
}

export function Landing() {
  return (
    <main id="inicio" className="min-h-screen bg-paper text-ink">
      <div className="bg-[#06211f] text-[#d6e8e5]">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Brand />
          <nav aria-label="Seções" className="hidden gap-7 text-sm font-medium md:flex">
            <a className="hover:text-white focus-visible:outline-white" href="#plataforma">Plataforma</a>
            <a className="hover:text-white focus-visible:outline-white" href="#enamed">Enamed</a>
            <a className="hover:text-white focus-visible:outline-white" href="#duvidas">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href={LOGIN_HASH}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold whitespace-nowrap text-white hover:bg-white/10 focus-visible:outline-white sm:px-4"
            >
              Já tenho conta
            </a>
            <a
              href={SIGNUP_HASH}
              className="hidden min-h-11 items-center rounded-md bg-[#c9efe7] px-4 text-sm font-semibold text-[#06211f] hover:bg-white focus-visible:outline-white sm:inline-flex"
            >
              Criar conta
            </a>
          </div>
        </header>

          <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-14 sm:px-8 lg:grid-cols-[1fr_1.08fr] lg:gap-14 lg:pt-12 lg:pb-20">
            <div>
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.5rem]">
                O ciclo básico de Medicina, corte a corte
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed">
                Questões comentadas, flashcards, anatomia em 3D e tomografias de verdade para estudar
                da primeira aula à prova prática.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <a href={SIGNUP_HASH} className={SIGNUP_LIGHT}>
                  Criar conta grátis
                </a>
                <a
                  href="#plataforma"
                  className="inline-flex min-h-12 items-center font-medium text-white underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:outline-white"
                >
                  Ver por dentro
                </a>
              </div>
            </div>
            <CtScroller />
          </section>
      </div>

      <section aria-label="O MedBasic em números" className="border-b border-line bg-surface">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-8 gap-y-8 px-5 py-10 sm:px-8 lg:grid-cols-4">
          {NUMBERS.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="mt-2 max-w-48 text-sm leading-snug text-muted">{label}</dt>
              <dd className="text-4xl leading-none font-semibold text-accent tabular-nums sm:text-5xl">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="plataforma" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="max-w-2xl text-3xl leading-tight font-semibold tracking-[-0.015em] sm:text-4xl">
          Tudo o que você usa para estudar, em um lugar só
        </h2>
        <PlatformTabs />
      </section>

      <section id="enamed" className="scroll-mt-0 bg-[#06211f] text-[#d6e8e5]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-16 lg:py-24">
          <div>
            <h2 className="text-3xl leading-tight font-semibold tracking-[-0.015em] text-white sm:text-4xl">
              O Enamed também cobra o básico
            </h2>
            <p className="mt-4 leading-relaxed">
              São {ENAMED_OFFICIAL_COUNT} questões oficiais do Enamed 2025 e 2026, com fonte, e{' '}
              {ENAMED_INEDITAS_COUNT} inéditas que pedem o mecanismo por trás da conduta. Tente esta.
            </p>
          </div>
          <SampleQuestion />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="max-w-2xl text-3xl leading-tight font-semibold tracking-[-0.015em] sm:text-4xl">
          E o que faltava para organizar o semestre
        </h2>
        <ul className="mt-10 grid gap-x-12 sm:grid-cols-2">
          {TOOLS.map(({ icon: Icon, name, text }) => (
            <li key={name} className="flex gap-4 border-t border-line py-6">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{name}</h3>
                <p className="mt-1 leading-relaxed text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-3 border-t border-line pt-6 text-muted">
          <Upload className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          Quer começar do que já tem? Importe seus baralhos do Anki e cadastre suas próprias questões.
        </p>
      </section>

      <section id="duvidas" className="scroll-mt-0 border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-16 lg:py-24">
          <h2 className="text-3xl leading-tight font-semibold tracking-[-0.015em] sm:text-4xl">
            Dúvidas frequentes
          </h2>
          <div className="border-t border-line">
            {FAQ.map(([question, reply]) => (
              <details key={question} className="group border-b border-line">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {question}
                  <Plus
                    className="h-5 w-5 shrink-0 text-accent transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <p className="max-w-2xl pb-5 leading-relaxed text-muted">{reply}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-[#06211f] text-[#a9c9c4]">
        <section className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-14 sm:px-8 lg:py-20">
          <h2 className="max-w-xl text-3xl leading-tight font-semibold tracking-[-0.015em] text-white sm:text-4xl">
            Comece pela matéria da próxima prova
          </h2>
          <a href={SIGNUP_HASH} className={SIGNUP_LIGHT}>
            Criar conta grátis
          </a>
        </section>
        <footer className="mx-auto max-w-6xl px-5 text-sm leading-relaxed sm:px-8">
          <div className="border-t border-white/15 py-8">
          <p>
            Material didático. Não substitui livros, professores nem orientação médica, e não serve
            para diagnóstico.
          </p>
          <p className="mt-2">
            Tomografia do topo:{' '}
            <a
              className="underline underline-offset-2 hover:text-white focus-visible:outline-white"
              href="https://doi.org/10.5281/zenodo.6802613"
            >
              TotalSegmentator (Wasserthal et al.)
            </a>
            , com cores e recorte do MedBasic,{' '}
            <a
              className="underline underline-offset-2 hover:text-white focus-visible:outline-white"
              href="https://creativecommons.org/licenses/by/4.0/"
            >
              CC BY 4.0
            </a>
            . Modelo anatômico 3D:{' '}
            <a
              className="underline underline-offset-2 hover:text-white focus-visible:outline-white"
              href="https://github.com/MervinR07/open-anatomy-3d"
            >
              Open Anatomy 3D
            </a>
            , baseado em BodyParts3D © DBCLS, CC BY 4.0.
          </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
