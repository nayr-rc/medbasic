import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Eye, EyeOff, Minus, Plus, Search } from 'lucide-react';
import type { VolumeExam } from '../data/radiologyExams';
import {
  extractSlice,
  loadCtCase,
  mergeIntoParents,
  planeSize,
  projectPoint,
  regionsInSlice,
  sliceCount,
  WINDOWS,
  windowTable,
  type CtCase,
  type Plane,
  type WindowKey,
} from '../lib/ctVolume';
import { buildQuestion, type QuizQuestion } from '../lib/radiologyQuiz';
import { QuizPanel } from './RadiologyQuiz';

const PLANES: { key: Plane; name: string; edges: [string, string, string, string] }[] = [
  { key: 'axial', name: 'Axial', edges: ['A', 'P', 'D', 'E'] },
  { key: 'coronal', name: 'Coronal', edges: ['S', 'I', 'D', 'E'] },
  { key: 'sagital', name: 'Sagital', edges: ['S', 'I', 'A', 'P'] },
];
const POINT_COLOR = '#fbbf24';
const POINT_REACH = 2;
const MAX_PINS = 14;
const MIN_QUIZ_AREA = 40;

interface VisibleItem {
  id: number;
  name: string;
  color: string;
  col: number;
  row: number;
  isPoint: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const chip = (active: boolean) =>
  `min-h-9 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
    active
      ? 'border-teal-400/50 bg-teal-500/15 text-teal-100'
      : 'border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
  }`;

export function CtViewer({ exam }: { exam: VolumeExam }) {
  const [data, setData] = useState<CtCase | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadCtCase(`${import.meta.env.BASE_URL}radiology/${exam.id}`, controller.signal, setProgress)
      .then((loaded) => {
        if (!controller.signal.aborted) setData(loaded);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : 'Não foi possível abrir o exame.');
      });
    return () => controller.abort();
  }, [exam.id, attempt]);

  if (data) return <LoadedViewer exam={exam} data={data} />;
  return (
    <section className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-lg border border-line bg-[#080f18] p-6 text-center text-slate-200">
      {error ? (
        <>
          <p role="alert" className="text-sm">
            {error}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setError(null);
              setProgress(0);
              setAttempt((n) => n + 1);
            }}
          >
            Tentar de novo
          </button>
        </>
      ) : (
        <>
          <p className="text-sm" role="status">
            Baixando o exame ({exam.megabytes.toLocaleString('pt-BR')} MB)
          </p>
          <progress className="h-2 w-56 accent-teal-500" value={progress} max={1} aria-label="Progresso do download" />
        </>
      )}
    </section>
  );
}

function LoadedViewer({ exam, data }: { exam: VolumeExam; data: CtCase }) {
  const { meta } = data;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const [plane, setPlane] = useState<Plane>('axial');
  const [index, setIndex] = useState(
    () => meta.levels[Math.floor(meta.levels.length / 2)]?.z ?? Math.floor(meta.dims[2] / 2)
  );
  const [windowKey, setWindowKey] = useState<WindowKey>(meta.windows[0]);
  const [systems, setSystems] = useState(() => new Set(meta.systems.filter((s) => s.on).map((s) => s.key)));
  const [showLabels, setShowLabels] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [query, setQuery] = useState('');
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [answerId, setAnswerId] = useState<string | null>(null);

  const byId = useMemo(() => new Map(meta.structures.map((s) => [s.id, s])), [meta]);
  const [width, height] = planeSize(meta.dims, plane);
  const count = sliceCount(meta.dims, plane);
  const quizTarget = question ? Number(question.targetId) : null;
  const labelSlice = useMemo(() => {
    const focus = quizTarget ?? selectedId;
    const merge = new Map<number, number>();
    for (const s of meta.structures) {
      if (s.parent === undefined || s.id === focus) continue;
      if (s.parent === focus || !systems.has(s.system)) merge.set(s.id, s.parent);
    }
    return mergeIntoParents(extractSlice(data.labels, meta.dims, plane, index), merge);
  }, [data, index, meta, plane, quizTarget, selectedId, systems]);
  const regions = useMemo(() => regionsInSlice(labelSlice, width), [labelSlice, width]);

  const visible = useMemo<VisibleItem[]>(() => {
    const points = meta.points
      .map((p) => ({ p, at: projectPoint(p, meta.dims, plane, index) }))
      .filter(({ at }) => at.distance <= POINT_REACH)
      .map(({ p, at }) => ({ id: p.id, name: p.name, color: POINT_COLOR, col: at.col, row: at.row, isPoint: true }));
    const areas = regions
      .filter((r) => r.id === selectedId || systems.has(byId.get(r.id)?.system ?? ''))
      .map((r) => ({ ...r, name: byId.get(r.id)!.name, color: byId.get(r.id)!.color, isPoint: false }));
    return [...points, ...areas].slice(0, MAX_PINS + points.length);
  }, [byId, index, meta, plane, regions, selectedId, systems]);

  const moveSlice = useCallback(
    (step: number) => setIndex((i) => Math.min(count - 1, Math.max(0, i + step))),
    [count]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const gray = extractSlice(data.ct, meta.dims, plane, index);
    const table = windowTable(meta.knots, windowKey);
    const image = context.createImageData(width, height);
    const tint = new Map<number, [number, number, number, number]>();
    for (const { id } of regions) {
      const structure = byId.get(id);
      if (!structure) continue;
      const alpha =
        quizTarget !== null
          ? id === quizTarget
            ? 0.55
            : 0
          : id === selectedId
            ? 0.6
            : showLabels && systems.has(structure.system)
              ? 0.32
              : 0;
      if (alpha) tint.set(id, [...hexToRgb(structure.color), alpha]);
    }
    for (let i = 0, j = 0; i < gray.length; i += 1, j += 4) {
      const g = table[gray[i]];
      const t = tint.get(labelSlice[i]);
      image.data[j] = t ? g * (1 - t[3]) + t[0] * t[3] : g;
      image.data[j + 1] = t ? g * (1 - t[3]) + t[1] * t[3] : g;
      image.data[j + 2] = t ? g * (1 - t[3]) + t[2] * t[3] : g;
      image.data[j + 3] = 255;
    }
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    source.getContext('2d')?.putImageData(image, 0, 0);
    const scale = 4;
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [byId, data, height, index, labelSlice, meta, plane, quizTarget, regions, selectedId, showLabels, systems, width, windowKey]);

  // A roda do mouse percorre os cortes; precisa de um ouvinte não passivo para não rolar a página.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      moveSlice(event.deltaY > 0 ? -1 : 1);
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [moveSlice]);

  const changePlane = (next: Plane, at?: number) => {
    setPlane(next);
    setIndex(
      at ??
        meta.start?.[next === 'axial' ? 0 : next === 'coronal' ? 1 : 2] ??
        Math.floor(sliceCount(meta.dims, next) / 2)
    );
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const goTo = (id: number) => {
    const structure = byId.get(id);
    const point = meta.points.find((p) => p.id === id);
    setSelectedId(id);
    if (structure) {
      setIndex(structure.best[plane === 'axial' ? 0 : plane === 'coronal' ? 1 : 2]);
    } else if (point) {
      setIndex(plane === 'axial' ? point.z : plane === 'coronal' ? point.y : point.x);
    }
  };

  const nextQuestion = () => {
    const targets = [
      ...meta.points.map((p) => ({ id: String(p.id), name: p.name })),
      ...meta.structures
        .filter((s) => systems.has(s.system))
        .map((s) => ({ id: String(s.id), name: s.name })),
    ];
    const all = [...meta.points, ...meta.structures].map((s) => ({ id: String(s.id), name: s.name }));
    const next = buildQuestion(
      targets,
      (targetId) => {
        // Prefere estruturas do mesmo tipo, para que a alternativa certa não se destaque.
        const system = byId.get(Number(targetId))?.system;
        const similar = all.filter((o) => o.id !== targetId && byId.get(Number(o.id))?.system === system);
        return similar.length >= 3 ? similar : all.filter((o) => o.id !== targetId);
      },
      question?.targetId
    );
    if (!next) return;
    const id = Number(next.targetId);
    const structure = byId.get(id);
    setPlane('axial');
    setIndex(structure ? structure.best[0] : meta.points.find((p) => p.id === id)!.z);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedId(null);
    setAnswerId(null);
    setQuestion(next);
  };

  const pickAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = canvasRef.current?.getBoundingClientRect();
    if (!box || question) return;
    const col = Math.floor(((event.clientX - box.left) / box.width) * width);
    const row = Math.floor(((event.clientY - box.top) / box.height) * height);
    if (col < 0 || row < 0 || col >= width || row >= height) return;
    setSelectedId(labelSlice[row * width + col] || null);
  };

  const edges = PLANES.find((p) => p.key === plane)!.edges;
  const selected = selectedId === null ? null : (byId.get(selectedId) ?? meta.points.find((p) => p.id === selectedId));
  const pins = question
    ? (() => {
        const point = meta.points.find((p) => p.id === quizTarget);
        const region = regions.find((r) => r.id === quizTarget);
        const at = point ? projectPoint(point, meta.dims, plane, index) : region;
        if (!at || (point && projectPoint(point, meta.dims, plane, index).distance > POINT_REACH)) return [];
        return point || (region && region.area < MIN_QUIZ_AREA)
          ? [{ id: quizTarget!, name: '', color: POINT_COLOR, col: at.col, row: at.row, isPoint: true }]
          : [];
      })()
    : showLabels
      ? visible
      : [];
  const normalized = query.trim().toLocaleLowerCase('pt-BR');
  const results = normalized
    ? [...meta.points, ...meta.structures].filter((s) => s.name.toLocaleLowerCase('pt-BR').includes(normalized))
    : [];

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <section className="min-w-0 overflow-hidden rounded-lg border border-line bg-[#080f18] text-white xl:col-span-8">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-5">
          <div className="flex gap-1.5" role="group" aria-label="Plano de corte">
            {PLANES.map((p) => (
              <button key={p.key} type="button" aria-pressed={plane === p.key} disabled={question !== null} onClick={() => changePlane(p.key)} className={chip(plane === p.key)}>
                {p.name}
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-xs text-slate-300">
            Janela
            <select
              value={windowKey}
              onChange={(event) => setWindowKey(event.target.value as WindowKey)}
              className="min-h-9 rounded-md border border-white/15 bg-[#0f1a28] px-2 text-xs text-white"
            >
              {meta.windows.map((w) => (
                <option key={w} value={w}>
                  {WINDOWS[w].name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          ref={frameRef}
          className={`relative mx-auto overflow-hidden bg-black ${zoom > 1 ? 'cursor-grab touch-none' : 'cursor-crosshair touch-pan-y'}`}
          style={{ aspectRatio: `${width} / ${height}`, maxHeight: '68vh', maxWidth: `calc(68vh * ${width / height})` }}
          onPointerDown={(event) => {
            dragRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y, moved: false };
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            if (!drag) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (Math.hypot(dx, dy) > 6) drag.moved = true;
            if (zoom > 1 && drag.moved) {
              const box = event.currentTarget.getBoundingClientRect();
              const limit = (size: number) => ((zoom - 1) * size) / 2;
              const clamp = (value: number, max: number) => Math.min(max, Math.max(-max, value));
              setPan({ x: clamp(drag.panX + dx, limit(box.width)), y: clamp(drag.panY + dy, limit(box.height)) });
            }
          }}
          onPointerUp={(event) => {
            if (dragRef.current && !dragRef.current.moved) pickAt(event);
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onPointerLeave={() => {
            dragRef.current = null;
          }}
        >
          <div className="absolute inset-0" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
            <canvas ref={canvasRef} role="img" aria-label={`${exam.name}, corte ${plane} ${index + 1} de ${count}`} className="h-full w-full" />
            {pins.map((pin, i) => (
              <span
                key={pin.id}
                aria-hidden="true"
                className={`pointer-events-none absolute flex items-center justify-center rounded-full font-semibold ${
                  question
                    ? 'h-7 w-7 border-[3px] border-amber-300'
                    : `h-[18px] min-w-[18px] border border-black/60 text-[10px] leading-none text-black ${pin.id === selectedId ? 'ring-2 ring-white' : ''}`
                }`}
                style={{
                  left: `${((pin.col + 0.5) / width) * 100}%`,
                  top: `${((pin.row + 0.5) / height) * 100}%`,
                  transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                  backgroundColor: question ? 'transparent' : pin.color,
                }}
              >
                {question ? '' : i + 1}
              </span>
            ))}
          </div>
          {edges.map((edge, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`pointer-events-none absolute text-xs font-semibold text-slate-300 ${
                ['top-2 left-1/2', 'bottom-2 left-1/2', 'top-1/2 left-2', 'top-1/2 right-2'][i]
              }`}
            >
              {edge}
            </span>
          ))}
          {selected && !question && (
            <span role="status" className="pointer-events-none absolute top-2 left-2 max-w-[75%] rounded-md bg-black/75 px-2.5 py-1.5 text-xs font-medium text-white">
              {selected.name}
            </span>
          )}
        </div>

        <div className="space-y-3 border-t border-white/10 px-3 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Corte anterior" onClick={() => moveSlice(-1)} className={chip(false)}>
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="range"
              min={0}
              max={count - 1}
              value={index}
              onChange={(event) => setIndex(Number(event.target.value))}
              aria-label={`Corte ${plane}`}
              className="h-9 min-w-0 flex-1 cursor-pointer accent-teal-500"
            />
            <button type="button" aria-label="Próximo corte" onClick={() => moveSlice(1)} className={chip(false)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="w-16 text-right text-xs tabular-nums text-slate-400">
              {index + 1}/{count}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-slate-400">Zoom</span>
            {[1, 2, 3].map((z) => (
              <button
                key={z}
                type="button"
                aria-pressed={zoom === z}
                onClick={() => {
                  setZoom(z);
                  setPan({ x: 0, y: 0 });
                }}
                className={chip(zoom === z)}
              >
                {z}×
              </button>
            ))}
            {!question && (
              <button type="button" onClick={() => setShowLabels((v) => !v)} className={`${chip(false)} ml-auto inline-flex items-center gap-1.5`}>
                {showLabels ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                {showLabels ? 'Ocultar marcações' : 'Mostrar marcações'}
              </button>
            )}
          </div>
          {plane === 'axial' && !question && (
            <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Níveis importantes">
              {meta.levels.map((level) => (
                <button key={level.name} type="button" aria-pressed={index === level.z} onClick={() => setIndex(level.z)} className={chip(index === level.z)}>
                  {level.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="min-w-0 space-y-5 xl:col-span-4">
        {question ? (
          <QuizPanel
            question={question}
            answerId={answerId}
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

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Sistemas</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {meta.systems.map((system) => {
                  const on = systems.has(system.key);
                  return (
                    <button
                      key={system.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        const next = new Set(systems);
                        if (on) next.delete(system.key);
                        else next.add(system.key);
                        setSystems(next);
                      }}
                      className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                        on ? 'border-line-strong bg-subtle text-ink' : 'border-line text-muted hover:bg-subtle'
                      }`}
                    >
                      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border" style={{ borderColor: system.color, backgroundColor: on ? system.color : 'transparent' }} />
                      {system.name}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card p-5">
              <label className="relative block">
                <span className="sr-only">Buscar estrutura</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar estrutura" className="field w-full pl-9" />
              </label>
              <h2 className="mt-4 text-sm font-semibold text-ink">{normalized ? 'Resultados' : 'Nesta imagem'}</h2>
              <ul className="mt-2 max-h-96 space-y-0.5 overflow-y-auto">
                {(normalized ? results : visible).map((item, i) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={selectedId === item.id}
                      onClick={() => (normalized ? goTo(item.id) : setSelectedId(selectedId === item.id ? null : item.id))}
                      className={`flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                        selectedId === item.id ? 'bg-subtle font-medium text-ink' : 'text-ink hover:bg-subtle'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full text-[10px] font-semibold text-black"
                        style={{ backgroundColor: 'color' in item ? item.color : POINT_COLOR }}
                      >
                        {normalized ? '' : i + 1}
                      </span>
                      {item.name}
                    </button>
                  </li>
                ))}
              </ul>
              {(normalized ? results : visible).length === 0 && (
                <p className="mt-2 text-sm text-muted">
                  {normalized ? 'Nenhuma estrutura com esse nome neste exame.' : 'Ative um sistema acima ou mude de corte.'}
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
