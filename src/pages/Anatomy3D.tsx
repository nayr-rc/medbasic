import { useState, useMemo, type KeyboardEvent } from 'react';
import { Activity, BookOpen, Eye, EyeOff, Layers3, RotateCw, Search, Sparkles } from 'lucide-react';
import {
  ANATOMY_MODEL_LAYERS,
  ANATOMY_MODEL_STRUCTURES,
  type AnatomyModelLayerKey,
} from '../data/anatomyModelGroups';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures';
import { AnatomyGLBViewer } from '../components/AnatomyGLBViewer';
import { ModuleHeader } from '../components/ModuleHeader';

interface ModelProps {
  visibleParts: Set<string>;
  activeId: string | null;
  onSelect: (id: string) => void;
}

function SimplifiedBodyModel({ visibleParts, activeId, onSelect }: ModelProps) {
  const isVis = (k: string) => visibleParts.has(k);
  const isActive = (k: string) => activeId === k;

  const partClass = (key: string, base: string) =>
    `${base} cursor-pointer transition-all duration-200 ${
      isVis(key) ? 'opacity-90 hover:opacity-100' : 'opacity-10 hover:opacity-30'
    } ${isActive(key) ? 'stroke-accent stroke-[2.5]' : 'stroke-ink/20 stroke-[0.5]'}`;

  const interactive = (key: string, label: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': isActive(key),
    onClick: () => onSelect(key),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(key);
      }
    },
  });

  return (
    <svg viewBox="0 0 300 500" role="group" aria-label="Modelo anatômico esquemático em vista anterior" className="w-full h-full max-h-[620px] select-none">
      <defs>
        <radialGradient id="anatomy-halo">
          <stop offset="0%" stopColor="#0f766e" stopOpacity=".28" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="anatomy-shell" x1="0" x2="1">
          <stop offset="0%" stopColor="#475569" stopOpacity=".58" />
          <stop offset="48%" stopColor="#cbd5e1" stopOpacity=".3" />
          <stop offset="100%" stopColor="#475569" stopOpacity=".58" />
        </linearGradient>
        <radialGradient id="organ-brain" cx="35%" cy="28%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#ca8a04" />
        </radialGradient>
        <linearGradient id="organ-airway" x1="0" x2="1">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="55%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
        <linearGradient id="organ-lung" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="58%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="organ-vessel" x1="0" x2="1">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <radialGradient id="organ-heart" cx="35%" cy="25%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="56%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <linearGradient id="organ-liver" x1="0" x2="1">
          <stop offset="0%" stopColor="#c2410c" />
          <stop offset="100%" stopColor="#7c2d12" />
        </linearGradient>
        <radialGradient id="organ-stomach" cx="35%" cy="25%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
        <linearGradient id="organ-kidney" x1="0" x2="1">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="255" rx="142" ry="235" fill="url(#anatomy-halo)" />
      <path
        d="M132 83 126 91Q103 94 91 108L77 150 68 215 78 275 93 271 100 219 111 173 111 298 104 353 111 390 136 390 147 307 153 307 164 390 189 390 196 353 189 298 189 173 200 219 207 271 222 275 232 215 223 150 209 108Q197 94 174 91L168 83Z"
        fill="url(#anatomy-shell)"
        stroke="#94a3b8"
        strokeOpacity=".55"
        strokeWidth="1.5"
      />
      <circle cx="150" cy="51" r="32" fill="url(#anatomy-shell)" stroke="#94a3b8" strokeOpacity=".55" />
      <path d="M132 79 130 103M168 79 170 103" stroke="#94a3b8" strokeOpacity=".35" strokeWidth="2" />
      <path d="M111 127Q150 110 189 127M107 144Q150 127 193 144M104 162Q150 144 196 162M103 181Q150 164 197 181M102 201Q150 184 198 201M103 221Q150 204 197 221" fill="none" stroke="#cbd5e1" strokeOpacity=".12" strokeWidth="2" />
      <path d="M150 112V281M150 300V377" stroke="#e2e8f0" strokeOpacity=".18" strokeWidth="3" strokeDasharray="3 5" />
      <path d="M115 392 140 392 138 451 142 487 113 487 111 450ZM160 392 185 392 189 450 187 487 158 487 162 451Z" fill="url(#anatomy-shell)" stroke="#94a3b8" strokeOpacity=".45" />
      <text x="18" y="36" fill="#94a3b8" fontSize="8" letterSpacing="1.5">VISTA ANTERIOR</text>
      <text x="19" y="53" fill="#64748b" fontSize="8">D</text>
      <text x="273" y="53" fill="#64748b" fontSize="8">E</text>

      {/* Brain */}
      <g
        {...interactive('brain', 'Selecionar encéfalo')}
        className={partClass('brain', 'fill-yellow-400')}
        style={{ fill: 'url(#organ-brain)' }}
      >
        <path d="M 124 40 C 124 24 136 18 150 18 C 164 18 176 24 176 40 C 178 56 170 68 160 72 L 140 72 C 130 68 122 56 124 40 Z" />
        <path d="M 150 20 L 150 70" fill="none" />
        <path d="M 136 30 Q 150 36 164 30 M 134 46 Q 150 54 166 46 M 136 60 Q 150 66 164 60" fill="none" />
      </g>

      {/* Trachea */}
      <g {...interactive('trachea', 'Selecionar traqueia')} className={partClass('trachea', 'fill-cyan-300')} style={{ fill: 'url(#organ-airway)' }}>
        <rect x="144" y="80" width="12" height="52" rx="3" />
        <line x1="144" y1="86" x2="156" y2="86" />
        <line x1="144" y1="92" x2="156" y2="92" />
        <line x1="144" y1="98" x2="156" y2="98" />
        <line x1="144" y1="104" x2="156" y2="104" />
        <line x1="144" y1="110" x2="156" y2="110" />
        <line x1="144" y1="116" x2="156" y2="116" />
      </g>

      {/* Lungs */}
      <g {...interactive('lung_r', 'Selecionar pulmão direito')} className={partClass('lung_r', 'fill-pink-300')} style={{ fill: 'url(#organ-lung)' }}>
        <path d="M 145 130 C 128 130 114 140 110 165 C 106 190 108 220 118 235 C 130 240 142 230 146 210 Z" />
        <path d="M 112 170 L 142 175 M 114 200 L 140 200 M 111 184Q126 178 145 183M115 215Q129 207 143 208" fill="none" stroke="#be185d" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M143 145 130 164M143 145 126 189M143 145 132 216" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.1" />
      </g>
      <g {...interactive('lung_l', 'Selecionar pulmão esquerdo')} className={partClass('lung_l', 'fill-pink-400')} style={{ fill: 'url(#organ-lung)' }}>
        <path d="M 155 130 C 172 130 186 140 190 165 C 194 190 192 220 182 235 C 170 240 158 230 154 210 Z" />
        <path d="M 158 175 L 188 170 M 160 200 L 186 200 M157 184Q173 179 189 183M157 215Q171 207 185 208" fill="none" stroke="#be185d" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M157 145 170 164M157 145 174 189M157 145 168 216" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.1" />
        <path d="M 154 210 Q 160 225 168 235" fill="none" />
      </g>

      {/* Aorta */}
      <g {...interactive('aorta', 'Selecionar aorta')} className={partClass('aorta', 'fill-red-500')} style={{ fill: 'url(#organ-vessel)' }}>
        <path d="M 158 145 C 176 140 182 125 176 112 C 170 102 156 100 150 106 L 154 114 C 160 110 166 114 168 122 C 170 132 164 140 154 145 Z" />
        <path d="M172 111 184 105M174 116 190 114M172 121 186 125" fill="none" stroke="#fecaca" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Heart */}
      <g {...interactive('heart', 'Selecionar coração')} className={partClass('heart', 'fill-rose-500')} style={{ fill: 'url(#organ-heart)' }}>
        <path d="M 150 162 C 140 150 126 154 124 168 C 122 186 138 206 150 218 C 162 206 178 186 176 168 C 174 154 160 150 150 162 Z" />
        <path d="M 150 162 L 150 218" fill="none" />
        <path d="M 136 170 Q 150 178 164 170" fill="none" />
        <path d="M148 163C144 151 147 142 153 136M154 165C160 153 169 149 175 151" fill="none" stroke="#fecdd3" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Liver */}
      <g {...interactive('liver', 'Selecionar fígado')} className={partClass('liver', 'fill-orange-800')} style={{ fill: 'url(#organ-liver)' }}>
        <path d="M 112 238 C 112 224 130 218 152 222 C 172 226 184 240 180 258 C 176 272 158 278 138 274 C 120 270 112 256 112 238 Z" />
        <path d="M 150 224 L 146 272" fill="none" />
        <path d="M124 235Q140 231 151 238M146 245 165 237M146 250 166 257" fill="none" stroke="#fed7aa" strokeOpacity=".5" strokeWidth="1.2" />
      </g>

      {/* Stomach */}
      <g {...interactive('stomach', 'Selecionar estômago')} className={partClass('stomach', 'fill-amber-400')} style={{ fill: 'url(#organ-stomach)' }}>
        <path d="M 152 246 C 166 242 184 246 188 264 C 192 284 180 298 162 296 C 148 294 144 278 146 262 Z" />
        <path d="M160 257Q177 264 171 282M166 253Q183 262 178 277" fill="none" stroke="#fff7ed" strokeOpacity=".55" strokeWidth="1.2" />
      </g>

      {/* Kidneys */}
      <g {...interactive('kidney_r', 'Selecionar rim direito')} className={partClass('kidney_r', 'fill-violet-500')} style={{ fill: 'url(#organ-kidney)' }}>
        <path d="M 122 282 C 112 282 106 294 108 310 C 110 326 122 332 132 328 C 140 324 142 308 138 294 C 136 286 130 282 122 282 Z M 134 300 L 146 295" />
      </g>
      <g {...interactive('kidney_l', 'Selecionar rim esquerdo')} className={partClass('kidney_l', 'fill-violet-400')} style={{ fill: 'url(#organ-kidney)' }}>
        <path d="M 178 282 C 188 282 194 294 192 310 C 190 326 178 332 168 328 C 160 324 158 308 162 294 C 164 286 170 282 178 282 Z M 166 300 L 154 295" />
        <path d="M178 292Q168 303 178 319M122 292Q132 303 122 319" fill="none" stroke="#ede9fe" strokeOpacity=".65" strokeWidth="1.4" />
      </g>

      <text x="150" y="474" textAnchor="middle" fontSize="8" letterSpacing="1" fill="#94a3b8">
        SELECIONE UMA ESTRUTURA PARA EXPLORAR
      </text>
    </svg>
  );
}

const CATEGORY_LABELS: Record<string, string> = {
  Cardiovascular: 'Cardiovascular',
  Respiratory: 'Respiratório',
  Digestive: 'Digestório',
  'Renal / Urinary': 'Urinário',
  Neurological: 'Nervoso',
  Musculoskeletal: 'Musculoesquelético',
  Endocrine: 'Endócrino',
  'Immune / Lymphatic': 'Imune / Linfático',
  'Eye / Sensory': 'Órgãos dos sentidos',
  Reproductive: 'Reprodutor',
  'Oral / ENT': 'Oral / ORL',
};

const MODEL_LAYER_LABEL_BY_KEY = new Map(
  ANATOMY_MODEL_LAYERS.map(({ key, label }) => [key, label])
);

const MODEL_STRUCTURES = ANATOMY_MODEL_STRUCTURES.map((entry) => {
  const details = ANATOMY_STRUCTURES.find((structure) => structure.meshKey === entry.key);
  const system = details?.system ?? CATEGORY_LABELS[entry.category] ?? entry.category;
  const region = details?.region ?? MODEL_LAYER_LABEL_BY_KEY.get(entry.system) ?? '';
  return {
    id: details?.id ?? entry.key,
    meshKey: entry.key,
    name: details?.name ?? entry.label,
    catalogLabel: entry.label,
    latinName: details?.latinName ?? '',
    system,
    layer: entry.system,
    region,
    description: details?.description ?? '',
    clinicalPearl: details?.clinicalPearl ?? '',
    color: details?.color ?? entry.color,
    searchText: `${details?.name ?? entry.label} ${entry.label} ${entry.key} ${
      details?.latinName ?? ''
    } ${system} ${region} ${entry.category}`.toLowerCase(),
  };
}).sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));

const MODEL_STRUCTURE_BY_KEY = new Map(
  MODEL_STRUCTURES.map((structure) => [structure.meshKey, structure])
);

export function Anatomy3D() {
  const [query, setQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState('');
  const [activeId, setActiveId] = useState<string | null>('heart');
  const [visibleLayers, setVisibleLayers] = useState<Set<AnatomyModelLayerKey>>(
    new Set(['organs', 'skeleton'])
  );
  const [visibleStructures, setVisibleStructures] = useState<Set<string>>(
    new Set(ANATOMY_MODEL_STRUCTURES.map((structure) => structure.key))
  );
  const [isolatedStructureId, setIsolatedStructureId] = useState<string | null>(null);
  const [quizMode, setQuizMode] = useState(false);
  const [quizReveal, setQuizReveal] = useState(false);
  const [quizDeck, setQuizDeck] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return MODEL_STRUCTURES.filter((s) => {
      const matchesQuery = !q || s.searchText.includes(q);
      return (!selectedSystem || s.system === selectedSystem) && matchesQuery;
    });
  }, [query, selectedSystem]);

  const active = activeId ? MODEL_STRUCTURE_BY_KEY.get(activeId) ?? null : null;
  const visibleModelParts = useMemo(() => {
    if (!visibleLayers.has('organs')) return new Set<string>();
    return new Set(
      ANATOMY_STRUCTURES.filter((structure) => visibleStructures.has(structure.meshKey)).map(
        (structure) => structure.meshKey
      )
    );
  }, [visibleLayers, visibleStructures]);
  const visibleModelStructures = useMemo(
    () =>
      new Set(
        MODEL_STRUCTURES.filter(
          (structure) =>
            visibleStructures.has(structure.meshKey) &&
            visibleLayers.has(structure.layer) &&
            (!selectedSystem || structure.system === selectedSystem)
        ).map((structure) => structure.meshKey)
      ),
    [selectedSystem, visibleLayers, visibleStructures]
  );
  const quizKeys = useMemo(
    () =>
      MODEL_STRUCTURES.filter(
        (structure) =>
          visibleLayers.has(structure.layer) &&
          visibleStructures.has(structure.meshKey) &&
          (!selectedSystem || structure.system === selectedSystem)
      ).map((structure) => structure.meshKey),
    [selectedSystem, visibleLayers, visibleStructures]
  );

  const toggleVisibility = (meshKey: string) => {
    const shouldHide = visibleStructures.has(meshKey);
    setVisibleStructures((prev) => {
      const next = new Set(prev);
      if (shouldHide) next.delete(meshKey);
      else next.add(meshKey);
      return next;
    });
    if (shouldHide && isolatedStructureId === meshKey) setIsolatedStructureId(null);
  };

  const toggleLayer = (key: AnatomyModelLayerKey) => {
    setVisibleLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const showAll = () => {
    setVisibleLayers(new Set(ANATOMY_MODEL_LAYERS.map(({ key }) => key)));
    setVisibleStructures(new Set(ANATOMY_MODEL_STRUCTURES.map((structure) => structure.key)));
    setIsolatedStructureId(null);
    setSelectedSystem('');
  };

  const handleSelect = (meshKey: string) => {
    setActiveId(meshKey);
    setQuizReveal(false);
    if (isolatedStructureId) setIsolatedStructureId(meshKey);
  };

  const selectSystem = (system: string) => {
    setSelectedSystem(system);
    if (system && !MODEL_STRUCTURES.some((s) => s.system === system && s.meshKey === activeId)) {
      const firstStructure = MODEL_STRUCTURES.find((s) => s.system === system);
      if (firstStructure) handleSelect(firstStructure.meshKey);
    }
  };

  /** Shuffle remaining structures into a deck so a quiz round never repeats until exhausted. */
  const shuffleKeys = (keys: string[]): string[] => {
    const arr = [...keys];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const randomQuiz = () => {
    if (quizKeys.length === 0) return;
    let deck = quizDeck.filter((key) => key !== activeId && quizKeys.includes(key));
    if (deck.length === 0) {
      deck = shuffleKeys(quizKeys.filter((key) => key !== activeId));
    }
    const [next, ...rest] = deck;
    setQuizDeck(rest);
    if (next) handleSelect(next);
    setQuizReveal(false);
    setQuizMode(true);
  };

  return (
    <div>
      <ModuleHeader
        eyebrow="Visualização & fórmulas"
        title="Atlas de Anatomia"
        description="Gire e aproxime um modelo corporal 3D, explore camadas por sistema e revise descrições anatômicas sintetizadas. Uso didático; não substitui atlas ou avaliação profissional."
        actions={
          <>
            <button
              type="button"
              onClick={randomQuiz}
              disabled={quizKeys.length === 0}
              className="btn-primary"
            >
              <Sparkles className="h-4 w-4" />
              Identificar estrutura
            </button>
            <button
              type="button"
              onClick={() => {
                setQuizMode(false);
                setQuizReveal(false);
              }}
              className="btn-secondary"
            >
              Modo estudo
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-lg border border-line bg-[#0d1418] text-white xl:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/10 text-teal-300">
                <Layers3 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">Modelo humano em 3D</div>
                <div className="text-xs text-slate-400">
                  Arraste para girar · roda ou pinça para aproximar
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={showAll}
              className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Mostrar tudo
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-5 py-3">
            {ANATOMY_MODEL_LAYERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={visibleLayers.has(key)}
                onClick={() => toggleLayer(key)}
                className={`inline-flex min-h-8 cursor-pointer items-center rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  visibleLayers.has(key)
                    ? 'border-teal-300/40 bg-teal-700/30 text-teal-100'
                    : 'border-white/10 text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative flex min-h-[480px] items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,184,166,0.10),transparent_58%),linear-gradient(145deg,#0b1721,#101a28_52%,#08111a)] px-3 py-5 sm:px-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(148,163,184,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.45)_1px,transparent_1px)] [background-size:34px_34px]"
            />
            <AnatomyGLBViewer
              activeId={activeId}
              activeLabel={active?.name ?? null}
              visibleLayers={visibleLayers}
              visibleStructures={visibleModelStructures}
              isolatedStructureId={isolatedStructureId}
              onSelect={handleSelect}
              fallback={
                <SimplifiedBodyModel
                  visibleParts={visibleModelParts}
                  activeId={activeId}
                  onSelect={handleSelect}
                />
              }
            />
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-md border border-white/10 bg-[#0b1418]/85 px-2.5 py-1.5 text-[11px] text-slate-300">
              <Activity className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              {visibleModelStructures.size} estruturas visíveis
            </div>
          </div>

          {quizMode && active && (
            <div className="border-t border-white/10 bg-white/[0.04] p-4">
              <div className="text-sm font-semibold text-white">
                Qual é a estrutura destacada em cor/seleção?
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {quizReveal ? (
                  <span className="text-sm text-slate-200">
                    <strong className="text-white">Resposta:</strong> {active.name} (
                    <span className="italic">{active.latinName}</span>)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuizReveal(true)}
                    className="inline-flex min-h-8 cursor-pointer items-center rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-500"
                  >
                    Revelar resposta
                  </button>
                )}
                <button
                  type="button"
                  onClick={randomQuiz}
                  className="inline-flex min-h-8 cursor-pointer items-center rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10"
                >
                  Próxima estrutura →
                </button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-[11px] text-slate-400">
            <span>Toque ou clique em uma estrutura para abrir sua ficha.</span>
            <span className="font-medium tracking-[0.12em] text-slate-500 uppercase">
              Modelo didático · sem valor diagnóstico
            </span>
          </div>
        </section>

        {/* Structure list + details */}
        <div className="space-y-5 xl:col-span-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar estrutura, sistema ou região..."
              aria-label="Buscar estrutura, sistema ou região"
              className="field pl-9"
            />
          </div>

          <div
            className="flex gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Filtrar por sistema"
          >
            {['Todos', ...Array.from(new Set(MODEL_STRUCTURES.map((s) => s.system)))].map(
              (system) => {
                const value = system === 'Todos' ? '' : system;
                return (
                  <button
                    key={system}
                    type="button"
                    aria-pressed={selectedSystem === value}
                    onClick={() => selectSystem(value)}
                    className={`chip shrink-0 ${selectedSystem === value ? 'chip-active' : ''}`}
                  >
                    {system}
                  </button>
                );
              }
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Estruturas</h2>
                <div className="text-xs tabular-nums text-muted">
                  {filtered.length} resultado{filtered.length === 1 ? '' : 's'}
                </div>
              </div>
              <span className="eyebrow text-xs">Anatomia</span>
            </div>
            <div className="max-h-[300px] divide-y divide-line overflow-y-auto">
              {filtered.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted">
                  Nenhuma estrutura corresponde à busca.
                </p>
              )}
              {filtered.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-1 px-2 py-1 transition-colors ${
                    activeId === s.meshKey ? 'bg-accent-soft' : 'hover:bg-subtle'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleVisibility(s.meshKey)}
                    aria-label={
                      visibleStructures.has(s.meshKey)
                        ? `Ocultar ${s.name}`
                        : `Mostrar ${s.name}`
                    }
                    className="icon-btn h-8 w-8"
                    title={visibleStructures.has(s.meshKey) ? 'Ocultar' : 'Mostrar'}
                  >
                    {visibleStructures.has(s.meshKey) ? (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect(s.meshKey)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-2 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {s.name}
                      </span>
                      <span className="block truncate text-[11px] text-muted">
                        {s.system} · {s.region}
                      </span>
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {active && (
            <article className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="eyebrow">{active.system}</div>
                  <h2 className="mt-0.5 font-serif text-xl font-semibold text-ink">
                    {active.name}
                  </h2>
                  {active.latinName && (
                    <p className="font-serif text-sm text-muted italic">{active.latinName}</p>
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className="mt-1 h-4 w-4 shrink-0 rounded-full"
                  style={{ backgroundColor: active.color }}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setIsolatedStructureId((current) =>
                    current === active.meshKey ? null : active.meshKey
                  )
                }
                className="btn-secondary mt-3"
              >
                {isolatedStructureId === active.meshKey
                  ? 'Mostrar outras estruturas'
                  : 'Isolar estrutura no modelo'}
              </button>
              {active.description ? (
                <p className="mt-3 text-sm leading-relaxed text-ink">{active.description}</p>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {active.catalogLabel} · {active.region}. Ficha detalhada ainda não disponível.
                </p>
              )}
              {active.clinicalPearl && (
                <div className="mt-4 border-t border-line pt-4">
                  <div className="eyebrow mb-1.5 inline-flex items-center gap-1.5 text-[13px]">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Pérola clínica · anatômica
                  </div>
                  <p className="text-sm leading-relaxed text-muted">{active.clinicalPearl}</p>
                </div>
              )}
            </article>
          )}
          <div className="rounded-lg border border-line bg-subtle/60 p-4 text-xs leading-relaxed text-muted">
            <div className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-ink">
              <BookOpen className="h-4 w-4 text-muted" aria-hidden="true" />
              Leituras de referência
            </div>
            Síntese própria consultando{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href="https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy"
              target="_blank"
              rel="noreferrer"
            >
              OpenStax 19.1 · coração
            </a>{' '}
            e{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href="https://openstax.org/books/anatomy-and-physiology-2e/pages/22-1-organs-and-structures-of-the-respiratory-system"
              target="_blank"
              rel="noreferrer"
            >
              22.1 · sistema respiratório
            </a>
            .{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href="https://github.com/MervinR07/open-anatomy-3d"
              target="_blank"
              rel="noreferrer"
            >
              Open Anatomy 3D
            </a>
            : modelo masculino baseado em BodyParts3D (© DBCLS), com órgãos, músculos, esqueleto,
            vasos e nervos em camadas separadas. Créditos da obra adaptada e dos dados de origem em{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
            . Modelo distribuído sem alterações; realces, rótulos e controles são da interface.
            Uso educacional, não serve para diagnóstico.{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href={`${import.meta.env.BASE_URL}models/LICENSE-MODEL.txt`}
              target="_blank"
              rel="noreferrer"
            >
              créditos e termos
            </a>
            .{' '}
            <a
              className="font-medium text-accent underline underline-offset-2"
              href={`${import.meta.env.BASE_URL}licenses/THIRD-PARTY-NOTICES.txt`}
              target="_blank"
              rel="noreferrer"
            >
              Avisos de terceiros (Three.js MIT · Draco Apache 2.0)
            </a>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
