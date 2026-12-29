import { useState } from 'react';
import { Activity, Eye, EyeOff, Info } from 'lucide-react';
import { CtViewer } from '../components/CtViewer';
import { ModuleHeader } from '../components/ModuleHeader';
import { QuizPanel } from '../components/RadiologyQuiz';
import { CT_EXAMS, MRI_EXAMS, XRAY_EXAMS, type XrayExam } from '../data/radiologyExams';
import { buildQuestion, type QuizQuestion } from '../lib/radiologyQuiz';

function XrayViewer({ exam }: { exam: XrayExam }) {
  const { points } = exam;
  const [showLabels, setShowLabels] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [answerId, setAnswerId] = useState<string | null>(null);

  const nextQuestion = () => {
    setQuestion(buildQuestion(points, (id) => points.filter((p) => p.id !== id), question?.targetId));
    setAnswerId(null);
    setSelectedId(null);
  };
  const pins = question
    ? points.filter((p) => p.id === question.targetId)
    : showLabels
      ? points
      : points.filter((p) => p.id === selectedId);

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <section className="min-w-0 overflow-hidden rounded-lg border border-line bg-[#080f18] text-white xl:col-span-8">
        <div
          className="relative mx-auto"
          style={{ maxWidth: `min(48rem, calc(85vh * ${exam.width / exam.height}))` }}
        >
          <img
            src={`${import.meta.env.BASE_URL}radiology/${exam.id}.webp`}
            width={exam.width}
            height={exam.height}
            alt={exam.alt}
            className="h-auto w-full"
          />
          {exam.sides && (
            <>
              <span aria-hidden="true" className="absolute top-[36%] left-2 text-sm font-semibold text-slate-200">D</span>
              <span aria-hidden="true" className="absolute top-[36%] right-2 text-sm font-semibold text-slate-200">E</span>
            </>
          )}
          {pins.map((point) => (
            <button
              key={point.id}
              type="button"
              disabled={question !== null}
              aria-label={question ? 'Estrutura destacada' : point.name}
              aria-pressed={selectedId === point.id}
              onClick={() => setSelectedId(selectedId === point.id ? null : point.id)}
              className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[11px] font-semibold ${
                question
                  ? 'border-[3px] border-amber-300'
                  : selectedId === point.id
                    ? 'cursor-pointer border-2 border-white bg-amber-300 text-black'
                    : 'cursor-pointer border border-black/60 bg-teal-300 text-black hover:bg-teal-200'
              }`}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
            >
              {question ? '' : points.indexOf(point) + 1}
            </button>
          ))}
        </div>
        {!question && (
          <div className="flex justify-end border-t border-white/10 px-3 py-3 sm:px-5">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {showLabels ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              {showLabels ? 'Ocultar marcações' : 'Mostrar marcações'}
            </button>
          </div>
        )}
      </section>

      <div className="min-w-0 space-y-5 xl:col-span-4">
        {question ? (
          <QuizPanel
            question={question}
            answerId={answerId}
            hint={points.find((p) => p.id === question.targetId)?.hint}
            onAnswer={setAnswerId}
            onNext={nextQuestion}
            onExit={() => setQuestion(null)}
          />
        ) : (
          <>
            <section className="card p-5">
              <div className="eyebrow">{exam.detail}</div>
              <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{exam.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{exam.teachingPoint}</p>
              <button type="button" onClick={nextQuestion} className="btn-primary mt-4">
                <Activity className="h-4 w-4" aria-hidden="true" />
                Praticar
              </button>
            </section>
            <section className="card overflow-hidden">
              <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold text-ink">Pontos de referência</h2>
              <ol className="divide-y divide-line">
                {points.map((point, i) => (
                  <li key={point.id}>
                    <button
                      type="button"
                      aria-pressed={selectedId === point.id}
                      onClick={() => setSelectedId(selectedId === point.id ? null : point.id)}
                      className={`flex w-full cursor-pointer gap-3 px-5 py-3 text-left hover:bg-subtle ${selectedId === point.id ? 'bg-subtle' : ''}`}
                    >
                      <span className="w-5 shrink-0 text-sm font-semibold text-accent tabular-nums">{i + 1}</span>
                      <span>
                        <span className="block text-sm font-medium text-ink">{point.name}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{point.hint}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

const MODALITIES = [
  { key: 'rx', name: 'Raio X', exams: XRAY_EXAMS },
  { key: 'tc', name: 'Tomografia', exams: CT_EXAMS },
  { key: 'rm', name: 'Ressonância', exams: MRI_EXAMS },
] as const;

const link = 'text-accent underline underline-offset-2';

export function Radiology() {
  const [modalityKey, setModalityKey] = useState<(typeof MODALITIES)[number]['key']>('rx');
  const [examIds, setExamIds] = useState<Record<string, string>>({});
  const modality = MODALITIES.find((m) => m.key === modalityKey)!;
  const examId = examIds[modalityKey] ?? modality.exams[0].id;
  const xray = XRAY_EXAMS.find((exam) => exam.id === examId);
  const volume = [...CT_EXAMS, ...MRI_EXAMS].find((exam) => exam.id === examId);

  return (
    <div>
      <ModuleHeader
        eyebrow="Visualização & fórmulas"
        title="Laboratório de Radioanatomia"
        description="Raio X, tomografia e ressonância com as estruturas identificadas. Uso didático, sem finalidade diagnóstica."
      />
      <div className="mb-4 flex w-fit max-w-full rounded-lg bg-subtle p-1" role="group" aria-label="Tipo de exame">
        {MODALITIES.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={modalityKey === m.key}
            onClick={() => setModalityKey(m.key)}
            className={`min-h-10 cursor-pointer rounded-md px-4 text-sm font-medium transition-colors ${
              modalityKey === m.key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Escolher exame">
        {modality.exams.map((exam) => (
          <button
            key={exam.id}
            type="button"
            aria-pressed={examId === exam.id}
            onClick={() => setExamIds((current) => ({ ...current, [modalityKey]: exam.id }))}
            className={`min-h-11 cursor-pointer rounded-md border px-4 py-2 text-left text-sm font-medium whitespace-nowrap transition-colors ${
              examId === exam.id
                ? 'border-accent bg-accent-soft text-ink'
                : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            {exam.name}
            {'megabytes' in exam && (
              <span className="ml-2 text-xs font-normal text-muted">{exam.megabytes.toLocaleString('pt-BR')} MB</span>
            )}
          </button>
        ))}
      </div>

      {xray && <XrayViewer key={xray.id} exam={xray} />}
      {volume && <CtViewer key={volume.id} exam={volume} />}

      <div className="mt-6 flex gap-2.5 rounded-lg border border-line bg-subtle/60 p-4 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {modalityKey === 'rm' ? (
          <p>
            Imagem: modelo{' '}
            <a className={link} href="https://www.bic.mni.mcgill.ca/ServicesAtlases/ICBM152NLin2009" target="_blank" rel="noreferrer">
              ICBM 152 (2009b)
            </a>{' '}
            do Montreal Neurological Institute, a média de ressonâncias de 152 adultos. Por ser uma média, mostra só o
            encéfalo e suaviza os sulcos. Contornos: Allen Human Reference Atlas 3D (2020), do Allen Institute, baseado em Ding et al.
            (2016),{' '}
            <a className={link} href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
            , em versão do{' '}
            <a className={link} href="https://github.com/niivue/niivue-demo-images" target="_blank" rel="noreferrer">
              NiiVue
            </a>
            . Aqui, regiões foram agrupadas e traduzidas, e a tradução aguarda revisão.
          </p>
        ) : modalityKey === 'rx' && examId !== 'rx-torax' ? (
          <p>
            Radiografia real de um adulto de 31 anos, por{' '}
            <a className={link} href="https://commons.wikimedia.org/wiki/Category:Mikael_H%C3%A4ggstr%C3%B6m" target="_blank" rel="noreferrer">
              Mikael Häggström, M.D.
            </a>
            , via Wikimedia Commons (domínio público, CC0). Na imagem, "Sin" indica o lado esquerdo e "Dx", o direito. Os pontos
            foram marcados manualmente e aguardam revisão.
          </p>
        ) : (
          <p>
            Imagens e contornos do{' '}
            <a className={link} href="https://doi.org/10.5281/zenodo.6802613" target="_blank" rel="noreferrer">
              conjunto TotalSegmentator
            </a>{' '}
            (Wasserthal et al.,{' '}
            <a className={link} href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
            ), preparados pelo{' '}
            <a className={link} href="https://github.com/aminefourari/radiology" target="_blank" rel="noreferrer">
              CT Anatomy Atlas
            </a>{' '}
            e adaptados aqui. Os contornos são automáticos e podem ter erros. O raio X de tórax é uma simulação calculada a
            partir da tomografia. Os pontos amarelos e os do raio X foram marcados manualmente e aguardam revisão.
          </p>
        )}
      </div>
    </div>
  );
}
