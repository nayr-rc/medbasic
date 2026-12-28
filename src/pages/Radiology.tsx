import { useState } from 'react';
import { Activity, CheckCircle2, Eye, EyeOff, Info, ScanLine, XCircle } from 'lucide-react';
import { RADIOLOGY_ITEMS } from '../data/radiologyItems';
import { ModuleHeader } from '../components/ModuleHeader';
import type { RadiologyItem } from '../types';

function RadiologySVG({
  type,
  showLabels,
  activeStructureId,
}: {
  type: RadiologyItem['svgType'];
  showLabels: boolean;
  activeStructureId: string | null;
}) {
  const labelStyle = (id: string) =>
    `transition-opacity ${showLabels || activeStructureId === id ? 'opacity-100' : 'opacity-0'}`;

  if (type === 'rx-torax') {
    return (
      <svg viewBox="0 0 400 500" role="img" aria-label="Radiografia de tórax esquemática em incidência posteroanterior" className="w-full max-h-[620px]">
        <defs>
          <radialGradient id="lungGrad" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="72%" stopColor="#0b1725" />
            <stop offset="100%" stopColor="#1e293b" />
          </radialGradient>
          <linearGradient id="xray-film" x1="0" x2="1">
            <stop offset="0%" stopColor="#0b1622" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0b1622" />
          </linearGradient>
          <radialGradient id="mediastinum-grad">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity=".68" />
            <stop offset="100%" stopColor="#64748b" stopOpacity=".22" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="400" height="500" fill="url(#xray-film)" rx="12" />
        <path d="M104 84Q200 54 296 84L332 128 350 337Q330 389 288 410L112 410Q70 389 50 337L68 128Z" fill="#94a3b8" fillOpacity=".12" stroke="#cbd5e1" strokeOpacity=".18" />
        <path d="M147 96Q200 119 253 96M144 104 105 121M256 104 295 121" fill="none" stroke="#e2e8f0" strokeOpacity=".62" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 106V389" stroke="#cbd5e1" strokeOpacity=".22" strokeWidth="12" />
        <path d="M200 106V389" stroke="#f8fafc" strokeOpacity=".18" strokeWidth="3" />
        <path d="M95 142Q145 125 188 145L185 337Q149 363 103 336Q78 269 95 142Z" fill="url(#lungGrad)" stroke="#cbd5e1" strokeOpacity=".18" />
        <path d="M212 145Q255 125 305 142Q322 269 297 336Q251 363 215 337Z" fill="url(#lungGrad)" stroke="#cbd5e1" strokeOpacity=".18" />
        {/* Posterior ribs */}
        {[142, 174, 206, 238, 270, 302, 334].map((y, i) => (
          <path
            key={i}
            d={`M ${67 + i * 3} ${y} Q 122 ${y - 25} 188 ${y - 2} M 212 ${y - 2} Q 278 ${y - 25} ${333 - i * 3} ${y}`}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2.2"
            opacity="0.28"
          />
        ))}
        <path d="M198 123C170 151 142 181 137 228M202 123C230 151 258 181 263 228M137 228 122 265M137 228 154 270M263 228 245 270M263 228 278 265" fill="none" stroke="#94a3b8" strokeOpacity=".42" strokeWidth="3" strokeLinecap="round" />
        <path d="M190 107V159Q200 171 210 159V107" fill="#020617" stroke="#cbd5e1" strokeOpacity=".35" strokeWidth="2" />
        <path d="M190 159 181 174M210 159 219 174" fill="none" stroke="#cbd5e1" strokeOpacity=".5" strokeWidth="3" />
        {/* Heart / mediastinum */}
        <path
          d="M 184 208 C 161 202 145 229 146 266 C 147 318 175 363 222 382 C 263 359 284 319 278 267 C 274 232 257 210 235 207 L 222 228 L 203 229 Z"
          fill="url(#mediastinum-grad)"
          opacity="0.82"
          stroke="#cbd5e1"
          strokeWidth="2"
        />
        <path d="M199 184Q205 150 236 153Q258 159 250 190" fill="none" stroke="#e2e8f0" strokeWidth="5" opacity=".62" />
        <path d="M49 366Q103 342 159 359Q177 365 193 381M207 381Q229 358 266 358Q310 350 351 369" fill="none" stroke="#f1f5f9" strokeWidth="4" opacity=".72" />
        <path d="M49 369Q100 347 155 364M213 386Q267 362 350 373" fill="none" stroke="#64748b" strokeWidth="1.5" opacity=".45" />
        <path d="M87 142Q78 240 100 334M313 142Q322 240 300 334" fill="none" stroke="#e2e8f0" strokeWidth="2" opacity=".22" />
        <rect x="32" y="32" width="24" height="22" rx="4" fill="#020617" stroke="#94a3b8" strokeOpacity=".4" />
        <text x="44" y="47" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">R</text>
        <text x="368" y="47" textAnchor="middle" fill="#94a3b8" fontSize="9" letterSpacing="1">PA</text>

        {/* Markers / labels */}
        <g className={labelStyle('t1')}>
          <circle cx="200" cy="100" r="4" fill="#2dd4bf" />
          <text x="214" y="104" fill="#5eead4" fontSize="11" fontWeight="700">Traqueia</text>
          <path d="M204 100H210" stroke="#2dd4bf" />
        </g>
        <g className={labelStyle('t2')}>
          <circle cx="235" cy="160" r="4" fill="#2dd4bf" />
          <text x="246" y="164" fill="#5eead4" fontSize="10" fontWeight="700">Botão aórtico</text>
          <path d="M239 160H243" stroke="#2dd4bf" />
        </g>
        <g className={labelStyle('t3')}>
          <circle cx="150" cy="290" r="4" fill="#2dd4bf" />
          <text x="57" y="289" fill="#5eead4" fontSize="10" fontWeight="700">Borda cardíaca D</text>
          <path d="M145 290H130" stroke="#2dd4bf" />
        </g>
        <g className={labelStyle('t4')}>
          <circle cx="260" cy="320" r="4" fill="#2dd4bf" />
          <text x="270" y="324" fill="#5eead4" fontSize="10" fontWeight="700">Contorno do VE</text>
          <path d="M264 320H267" stroke="#2dd4bf" />
        </g>
        <g className={labelStyle('t5')}>
          <circle cx="62" cy="369" r="4" fill="#2dd4bf" />
          <text x="24" y="397" fill="#5eead4" fontSize="9" fontWeight="700">Seio costofrênico D</text>
          <path d="M62 374 62 388" stroke="#2dd4bf" />
        </g>
        <g className={labelStyle('t6')}>
          <circle cx="323" cy="369" r="4" fill="#2dd4bf" />
          <text x="248" y="397" fill="#5eead4" fontSize="9" fontWeight="700">Cúpula diafragmática E</text>
          <path d="M323 374 323 388" stroke="#2dd4bf" />
        </g>
      </svg>
    );
  }

  // TC Crânio axial schematic
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="Tomografia de crânio axial esquemática sem contraste" className="w-full max-h-[620px]">
      <defs>
        <radialGradient id="ct-brain-grad">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="72%" stopColor="#475569" />
        <stop offset="100%" stopColor="#334155" />
        </radialGradient>
        <radialGradient id="ct-skull-grad">
        <stop offset="82%" stopColor="#e2e8f0" />
        <stop offset="92%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="400" height="400" fill="#080f18" rx="12" />
      <ellipse cx="200" cy="200" rx="166" ry="148" fill="url(#ct-skull-grad)" />
      <ellipse cx="200" cy="200" rx="153" ry="135" fill="#0f172a" />
      <ellipse cx="200" cy="203" rx="145" ry="127" fill="url(#ct-brain-grad)" stroke="#94a3b8" strokeOpacity=".55" strokeWidth="2" />
      <path d="M78 184Q98 168 116 184M82 222Q101 208 118 222M322 184Q302 168 284 184M318 222Q299 208 282 222" fill="none" stroke="#cbd5e1" strokeOpacity=".35" strokeWidth="5" />
      <path d="M88 147Q110 124 136 136M312 147Q290 124 264 136M92 260Q116 278 140 267M308 260Q284 278 260 267" fill="none" stroke="#cbd5e1" strokeOpacity=".28" strokeWidth="4" />
      <path d="M113 203Q132 187 146 205M287 203Q268 187 254 205" fill="none" stroke="#0f172a" strokeWidth="4" />
      {/* Falx */}
      <line x1="200" y1="75" x2="200" y2="150" stroke="#e2e8f0" strokeWidth="3" opacity="0.7" />
      <line x1="200" y1="260" x2="200" y2="330" stroke="#e2e8f0" strokeWidth="2" opacity="0.4" />
      {/* Deep gray nuclei and white matter landmarks */}
      <path d="M143 178Q151 165 164 174L169 197Q156 203 146 194ZM257 178Q249 165 236 174L231 197Q244 203 254 194Z" fill="#64748b" />
      <path d="M153 211Q164 198 181 205L187 229Q172 239 158 229ZM247 211Q236 198 219 205L213 229Q228 239 242 229Z" fill="#64748b" />
      <path d="M184 193Q192 184 198 192L198 230Q190 235 184 228ZM216 193Q208 184 202 192L202 230Q210 235 216 228Z" fill="#94a3b8" opacity=".68" />
      {/* Ventricles (CSF dark) */}
      <path d="M 170 160 C 165 145 180 135 195 140 L 195 175 C 185 180 170 175 170 160 Z" fill="#0f172a" />
      <path d="M 230 160 C 235 145 220 135 205 140 L 205 175 C 215 180 230 175 230 160 Z" fill="#0f172a" />
      {/* Posterior horns */}
      <ellipse cx="155" cy="250" rx="22" ry="14" fill="#0f172a" />
      <ellipse cx="245" cy="250" rx="22" ry="14" fill="#0f172a" />
      {/* Thalami and third ventricle */}
      <ellipse cx="178" cy="218" rx="17" ry="20" fill="#64748b" stroke="#94a3b8" strokeOpacity=".4" />
      <ellipse cx="222" cy="218" rx="17" ry="20" fill="#64748b" stroke="#94a3b8" strokeOpacity=".4" />
      <rect x="198" y="185" width="4" height="45" rx="2" fill="#0f172a" />
      <text x="200" y="34" textAnchor="middle" fill="#cbd5e1" fontSize="9" letterSpacing="1.5">A · ANTERIOR</text>
      <text x="200" y="378" textAnchor="middle" fill="#cbd5e1" fontSize="9" letterSpacing="1.5">P · POSTERIOR</text>
      <text x="47" y="205" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">D</text>
      <text x="353" y="205" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">E</text>

      {/* Labels */}
      <g className={labelStyle('c1')}>
        <circle cx="182" cy="155" r="4" fill="#2dd4bf" />
        <text x="35" y="127" fill="#5eead4" fontSize="10" fontWeight="700">Corno frontal</text>
        <line x1="120" y1="135" x2="178" y2="152" stroke="#2dd4bf" strokeWidth="1" />
      </g>
      <g className={labelStyle('c2')}>
        <circle cx="178" cy="218" r="4" fill="#2dd4bf" />
        <text x="50" y="238" fill="#5eead4" fontSize="11" fontWeight="700">Tálamo</text>
        <line x1="91" y1="234" x2="172" y2="220" stroke="#2dd4bf" strokeWidth="1" />
      </g>
      <g className={labelStyle('c3')}>
        <circle cx="245" cy="250" r="4" fill="#2dd4bf" />
        <text x="267" y="271" fill="#5eead4" fontSize="10" fontWeight="700">Corno occipital</text>
        <line x1="249" y1="251" x2="263" y2="265" stroke="#2dd4bf" strokeWidth="1" />
      </g>
      <g className={labelStyle('c4')}>
        <circle cx="200" cy="100" r="4" fill="#2dd4bf" />
        <text x="216" y="105" fill="#5eead4" fontSize="10" fontWeight="700">Foice cerebral</text>
        <line x1="204" y1="100" x2="211" y2="100" stroke="#2dd4bf" strokeWidth="1" />
      </g>
      <g className={labelStyle('c5')}>
        <circle cx="70" cy="200" r="4" fill="#2dd4bf" />
        <text x="15" y="184" fill="#5eead4" fontSize="10" fontWeight="700">Calota</text>
      </g>
    </svg>
  );
}

export function Radiology() {
  const [selectedId, setSelectedId] = useState(RADIOLOGY_ITEMS[0].id);
  const [showLabels, setShowLabels] = useState(true);
  const [quizMode, setQuizMode] = useState(false);
  const [quizTargetId, setQuizTargetId] = useState<string | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<'correct' | 'wrong' | null>(null);

  const item = RADIOLOGY_ITEMS.find((r) => r.id === selectedId) ?? RADIOLOGY_ITEMS[0];

  const startQuiz = () => {
    const target = item.structures[Math.floor(Math.random() * item.structures.length)];
    setQuizTargetId(target.id);
    setQuizAnswer(null);
    setQuizResult(null);
    setQuizMode(true);
    setShowLabels(false);
  };

  const submitQuiz = (structureId: string) => {
    setQuizAnswer(structureId);
    setQuizResult(structureId === quizTargetId ? 'correct' : 'wrong');
  };

  const quizTarget = item.structures.find((s) => s.id === quizTargetId) ?? null;

  return (
    <div>
      <ModuleHeader
        eyebrow="Visualização & fórmulas"
        title="Laboratório de Radioanatomia"
        description="Reconheça marcos anatômicos em esquemas de radiografia e tomografia. Imagens ilustrativas, sem finalidade diagnóstica."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="btn-secondary"
            >
              {showLabels ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
              {showLabels ? 'Ocultar legendas' : 'Mostrar legendas'}
            </button>
            <button type="button" onClick={startQuiz} className="btn-primary">
              <Activity className="h-4 w-4" aria-hidden="true" />
              Praticar
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-lg border border-line bg-[#080f18] text-white xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-300">
                <ScanLine className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-semibold">Visualizador didático</div>
                <div className="text-xs text-slate-400">Orientação e marcos anatômicos</div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Esquema sintético
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-5 py-3">
            {RADIOLOGY_ITEMS.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => {
                  setSelectedId(r.id);
                  setQuizMode(false);
                  setQuizResult(null);
                  setShowLabels(true);
                }}
                aria-pressed={selectedId === r.id}
                className={`min-h-8 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedId === r.id
                    ? 'border-teal-400/50 bg-teal-500/15 text-teal-100'
                    : 'border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {r.modality}
              </button>
            ))}
          </div>

          <div className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,rgba(56,189,248,0.08),transparent_62%),#080f18] px-2 py-3 sm:px-5">
            <RadiologySVG
              type={item.svgType}
              showLabels={showLabels && !quizMode}
              activeStructureId={quizMode && quizResult ? quizTargetId : null}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-[11px] text-slate-400">
            <span>
              {item.region} · {item.modality}
            </span>
            <span className="font-medium tracking-[0.12em] text-slate-500 uppercase">
              Não representa imagem clínica real
            </span>
          </div>
        </section>

        <div className="space-y-5 xl:col-span-5">
          <section className="card p-5">
            <div className="eyebrow flex items-center gap-2">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
              {item.modality}
            </div>
            <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.teachingPoint}</p>
          </section>

          {quizMode && quizTarget ? (
            <section className="card p-5">
              <div className="eyebrow">Prática · identificar estrutura</div>
              <h2 className="mt-1 font-serif text-lg font-semibold text-ink">
                Onde está: <span className="underline decoration-accent/60 underline-offset-4">{quizTarget.label}</span>?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">Dica: {quizTarget.hint}</p>
              <div className="mt-4 space-y-2">
                {item.structures.map((s) => {
                  const state =
                    quizResult && s.id === quizTargetId
                      ? 'correct'
                      : quizResult && quizAnswer === s.id
                        ? 'wrong'
                        : 'idle';
                  return (
                    <button
                      type="button"
                      key={s.id}
                      disabled={quizResult !== null}
                      onClick={() => submitQuiz(s.id)}
                      className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default ${
                        state === 'correct'
                          ? 'border-ok/50 bg-ok-soft font-medium text-ok'
                          : state === 'wrong'
                            ? 'border-danger/50 bg-danger-soft font-medium text-danger'
                            : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle'
                      }`}
                    >
                      <span>{s.label}</span>
                      {quizResult && s.id === quizTargetId && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" aria-hidden="true" />
                      )}
                      {quizResult && quizAnswer === s.id && s.id !== quizTargetId && (
                        <XCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
              {quizResult && (
                <button type="button" onClick={startQuiz} className="btn-primary mt-4 w-full">
                  Próxima pergunta
                </button>
              )}
            </section>
          ) : (
            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-3.5">
                <div className="eyebrow">Guia de leitura</div>
                <h2 className="mt-0.5 text-sm font-semibold text-ink">Marcos anatômicos</h2>
              </div>
              <ul className="divide-y divide-line">
                {item.structures.map((s) => (
                  <li key={s.id} className="flex gap-3 px-5 py-3">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <div>
                      <div className="text-sm font-medium text-ink">{s.label}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted">{s.hint}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="rounded-lg border border-line bg-subtle/60 p-4 text-xs leading-relaxed text-muted">
            <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Info className="h-4 w-4 text-muted" aria-hidden="true" />
              Referência e segurança
            </div>
            Orientação didática sintetizada a partir do{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href="https://radiologyassistant.nl/chest/chest-x-ray/basic-interpretation"
              target="_blank"
              rel="noreferrer"
            >
              Radiology Assistant: Chest X-Ray
            </a>
            . Este módulo não contém exames reais e não deve ser usado para diagnóstico.
          </div>
        </div>
      </div>
    </div>
  );
}
