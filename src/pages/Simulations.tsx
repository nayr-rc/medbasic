import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { ModuleHeader } from '../components/ModuleHeader';
import { simulatePk, type PkParams } from '../lib/pkpd';

const PRESETS: { label: string; params: PkParams; mtc: number; mec: number }[] = [
  {
    label: 'Antibiótico IV (8/8h)',
    params: { doseMg: 500, intervalHours: 8, halfLifeHours: 4, vdLiters: 25, bioavailability: 1, kaPerHour: 1.5, numDoses: 8, route: 'IV' },
    mtc: 32,
    mec: 6,
  },
  {
    label: 'Analgésico Oral (6/6h)',
    params: { doseMg: 500, intervalHours: 6, halfLifeHours: 3, vdLiters: 50, bioavailability: 0.85, kaPerHour: 1.8, numDoses: 8, route: 'Oral' },
    mtc: 20,
    mec: 5,
  },
  {
    label: 'Fármaco Meia-vida Longa (24/24h)',
    params: { doseMg: 100, intervalHours: 24, halfLifeHours: 18, vdLiters: 35, bioavailability: 0.9, kaPerHour: 1.2, numDoses: 6, route: 'Oral' },
    mtc: 10,
    mec: 2.5,
  },
];

export function Simulations() {
  const [params, setParams] = useState<PkParams>(PRESETS[0].params);
  const [mtc, setMtc] = useState(PRESETS[0].mtc); // Concentração tóxica mínima
  const [mec, setMec] = useState(PRESETS[0].mec); // Concentração efetiva mínima

  const summary = useMemo(() => simulatePk(params), [params]);

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setParams(p.params);
    setMtc(p.mtc);
    setMec(p.mec);
  };

  return (
    <div>
      <ModuleHeader
        eyebrow="Visualização & fórmulas"
        title="Simulador PK/PD Interativo"
        description="Modelo monocompartimental de concentração plasmática × tempo (inspirado em stanpumpR e gPKPDviz)."
      />

      <div className="alert alert-warn mb-6">
        Fins educacionais · não substitui julgamento clínico; revise sempre fontes e diretrizes.
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted">Presets:</span>
        {PRESETS.map((p) => (
          <button
            type="button"
            key={p.label}
            onClick={() => applyPreset(p)}
            className="chip"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <section className="card space-y-5 p-5 lg:col-span-4">
          <div>
            <h2 className="subsection-title">Parâmetros</h2>
            <p className="mt-0.5 text-xs text-muted">Ajuste as variáveis e observe a curva.</p>
          </div>

          <div className="segmented flex w-full">
            {(['IV', 'Oral'] as const).map((route) => (
              <button
                type="button"
                key={route}
                onClick={() => setParams((p) => ({ ...p, route }))}
                aria-pressed={params.route === route}
                className={`segment flex-1 justify-center ${
                  params.route === route ? 'segment-active' : ''
                }`}
              >
                Via {route}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-muted">Dose</span>
              <span className="text-xs font-semibold text-ink tabular-nums">{params.doseMg} mg</span>
            </span>
            <input
              type="range"
              min={50}
              max={1500}
              step={25}
              value={params.doseMg}
              onChange={(e) => setParams((p) => ({ ...p, doseMg: Number(e.target.value) }))}
              className="w-full accent-accent-solid"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-muted">Intervalo entre doses</span>
              <span className="text-xs font-semibold text-ink tabular-nums">
                {params.intervalHours} h
              </span>
            </span>
            <input
              type="range"
              min={2}
              max={24}
              step={1}
              value={params.intervalHours}
              onChange={(e) => setParams((p) => ({ ...p, intervalHours: Number(e.target.value) }))}
              className="w-full accent-accent-solid"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-muted">Meia-vida (t½)</span>
              <span className="text-xs font-semibold text-ink tabular-nums">
                {params.halfLifeHours} h
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={24}
              step={0.5}
              value={params.halfLifeHours}
              onChange={(e) => setParams((p) => ({ ...p, halfLifeHours: Number(e.target.value) }))}
              className="w-full accent-accent-solid"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-muted">Volume de distribuição (Vd)</span>
              <span className="text-xs font-semibold text-ink tabular-nums">
                {params.vdLiters} L
              </span>
            </span>
            <input
              type="range"
              min={5}
              max={100}
              step={1}
              value={params.vdLiters}
              onChange={(e) => setParams((p) => ({ ...p, vdLiters: Number(e.target.value) }))}
              className="w-full accent-accent-solid"
            />
          </label>

          {params.route === 'Oral' && (
            <label className="block">
              <span className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted">Biodisponibilidade (F)</span>
                <span className="text-xs font-semibold text-ink tabular-nums">
                  {Math.round(params.bioavailability * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={params.bioavailability}
                onChange={(e) =>
                  setParams((p) => ({ ...p, bioavailability: Number(e.target.value) }))
                }
                className="w-full accent-accent-solid"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-muted">Número de doses</span>
              <span className="text-xs font-semibold text-ink tabular-nums">{params.numDoses}</span>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={params.numDoses}
              onChange={(e) => setParams((p) => ({ ...p, numDoses: Number(e.target.value) }))}
              className="w-full accent-accent-solid"
            />
          </label>
        </section>

        {/* Chart & metrics */}
        <div className="space-y-5 lg:col-span-8">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            <div className="bg-surface p-4">
              <div className="text-[11px] font-medium tracking-wide text-muted uppercase">
                Cmax (pico)
              </div>
              <div className="mt-1 font-serif text-xl font-semibold text-ink tabular-nums">
                {summary.cmax} <span className="font-sans text-xs font-normal text-muted">mg/L</span>
              </div>
            </div>
            <div className="bg-surface p-4">
              <div className="text-[11px] font-medium tracking-wide text-muted uppercase">
                Ctrough (pré-dose)
              </div>
              <div className="mt-1 font-serif text-xl font-semibold text-ink tabular-nums">
                {summary.ctrough}{' '}
                <span className="font-sans text-xs font-normal text-muted">mg/L</span>
              </div>
            </div>
            <div className="bg-surface p-4">
              <div className="text-[11px] font-medium tracking-wide text-muted uppercase">
                Steady state (~4,5 t½)
              </div>
              <div className="mt-1 font-serif text-xl font-semibold text-ink tabular-nums">
                {summary.steadyStateTimeH} <span className="font-sans text-xs font-normal text-muted">h</span>
              </div>
            </div>
            <div className="bg-surface p-4">
              <div className="text-[11px] font-medium tracking-wide text-muted uppercase">
                Constante Ke
              </div>
              <div className="mt-1 font-serif text-xl font-semibold text-ink tabular-nums">
                {summary.ke} <span className="font-sans text-xs font-normal text-muted">h⁻¹</span>
              </div>
            </div>
          </div>

          <section className="card p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-sm font-semibold text-ink">
                Concentração plasmática (mg/L) × tempo (h)
              </h2>
              <span className="text-xs text-muted">Linha vermelha: CMT · Linha verde: CME</span>
            </div>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.points} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#94a3b8' }} unit="h" />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1c1917',
                      border: '1px solid #44403c',
                      borderRadius: 8,
                      color: '#f5f5f4',
                      fontSize: 12,
                    }}
                    formatter={(v: unknown) => [`${v} mg/L`, 'Concentração']}
                    labelFormatter={(l) => `Tempo: ${l} h`}
                  />
                  <ReferenceLine
                    y={mtc}
                    stroke="#e11d48"
                    strokeDasharray="5 5"
                    label={{ value: 'CMT (tóxico)', fill: '#e11d48', fontSize: 11, position: 'insideTopRight' }}
                  />
                  <ReferenceLine
                    y={mec}
                    stroke="#10b981"
                    strokeDasharray="5 5"
                    label={{ value: 'CME (efetivo)', fill: '#10b981', fontSize: 11, position: 'insideBottomRight' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="concMgL"
                    stroke="#0d9488"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#pkGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
