import { useState } from 'react';
import { Eye, Lightbulb, CheckCircle2 } from 'lucide-react';
import { SEED_CASES } from '../data/seedCases';
import { ModuleHeader } from '../components/ModuleHeader';
import { SubjectBadge } from '../components/SubjectBadge';
import type { Subject } from '../types';

export function Cases({ subjects }: { subjects: Subject[] }) {
  const [selectedId, setSelectedId] = useState(SEED_CASES[0].id);
  const [studentHypothesis, setStudentHypothesis] = useState('');
  const [studentMechanism, setStudentMechanism] = useState('');
  const [showClues, setShowClues] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  const active = SEED_CASES.find((c) => c.id === selectedId) ?? SEED_CASES[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setStudentHypothesis('');
    setStudentMechanism('');
    setShowClues(false);
    setShowFeedback(false);
  };

  return (
    <div>
      <ModuleHeader
        eyebrow="Raciocínio & IA"
        title="Casos Clínicos"
        description="Treino em etapas: vinheta → hipóteses → mecanismo esperado → feedback (inspirado em Stanford MedCaseReasoning)."
      />

      <div className="alert alert-warn mb-6">
        Fins educacionais · não substitui julgamento clínico; revise sempre fontes e diretrizes.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <nav aria-label="Lista de casos clínicos" className="lg:col-span-4">
          <div className="eyebrow mb-2 px-1">Casos disponíveis · {SEED_CASES.length}</div>
          <div className="card divide-y divide-line overflow-hidden">
            {SEED_CASES.map((c) => {
              const isActive = active.id === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => handleSelect(c.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative block w-full cursor-pointer px-4 py-3.5 text-left transition-colors ${
                    isActive ? 'bg-accent-soft' : 'hover:bg-subtle'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-accent"
                    />
                  )}
                  <SubjectBadge subject={c.subject} subjects={subjects} />
                  <span className="mt-1.5 block font-serif text-[15px] leading-snug font-semibold text-ink">
                    {c.title}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="lg:col-span-8">
          <article className="card p-5 sm:p-6">
            <SubjectBadge subject={active.subject} subjects={subjects} />
            <h2 className="mt-1.5 font-serif text-2xl leading-tight font-semibold text-ink">
              {active.title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink">{active.vignette}</p>
            {active.vitals && (
              <div className="mt-4 rounded-md border border-line bg-paper px-3.5 py-2.5 font-mono text-xs leading-relaxed text-muted">
                {active.vitals}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5">
              <div>
                <label htmlFor="case-hypothesis" className="label">
                  1. Quais suas principais hipóteses diagnósticas?
                </label>
                <textarea
                  id="case-hypothesis"
                  rows={2}
                  value={studentHypothesis}
                  onChange={(e) => setStudentHypothesis(e.target.value)}
                  placeholder="Escreva 2–3 diferenciais antes de revelar..."
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="case-mechanism" className="label">
                  2. Explique o mecanismo fisiopatológico provável:
                </label>
                <textarea
                  id="case-mechanism"
                  rows={3}
                  value={studentMechanism}
                  onChange={(e) => setStudentMechanism(e.target.value)}
                  placeholder="Tente explicar o 'porquê' dos sintomas usando anatomia, fisiologia ou bioquímica..."
                  className="field"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setShowClues((v) => !v)}
                aria-expanded={showClues}
                className="btn-secondary"
              >
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
                {showClues ? 'Ocultar pistas' : 'Ver pistas'}
              </button>
              <button
                type="button"
                onClick={() => setShowFeedback(true)}
                className="btn-primary"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Revelar raciocínio esperado
              </button>
            </div>

            {showClues && (
              <div className="alert alert-warn mt-4">
                <div className="eyebrow mb-1.5 text-[13px] text-warn">Pistas-chave</div>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {active.keyClues.map((clue, i) => (
                    <li key={i}>{clue}</li>
                  ))}
                </ul>
              </div>
            )}

            {showFeedback && (
              <section className="mt-6 border-t border-line pt-5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-ok"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="eyebrow">Raciocínio esperado</div>
                    <h3 className="mt-0.5 font-serif text-xl leading-snug font-semibold text-ink">
                      Diagnóstico mais provável: {active.finalDiagnosis}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                  <div>
                    <div className="eyebrow mb-1 text-xs">Diferenciais relevantes</div>
                    <p className="text-sm leading-relaxed text-muted">
                      {active.differentialList.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <div className="eyebrow mb-1 text-xs">Mecanismo fisiopatológico esperado</div>
                    <p className="text-sm leading-relaxed text-ink">{active.expectedMechanism}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-md border border-line bg-subtle/60 px-3.5 py-3 text-sm leading-relaxed text-ink">
                  <strong className="font-semibold">Dica de integração:</strong> {active.feedback}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
