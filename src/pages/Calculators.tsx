import { useState } from 'react';
import { ModuleHeader } from '../components/ModuleHeader';
import {
  calcAnionGap,
  calcCalcioCorrigido,
  calcCockcroftGault,
  calcIMC,
  calcOsmolaridade,
  calcPAM,
  calcSuperficieCorporal,
  parseDecimal,
  type CalcResult,
} from '../lib/calculators';

function ResultBox({ result, formula }: { result: CalcResult; formula: string }) {
  const tone =
    result.level === 'critico'
      ? 'border-danger/40 bg-danger-soft text-danger'
      : result.level === 'alerta'
        ? 'border-warn/40 bg-warn-soft text-warn'
        : 'border-line bg-paper text-ink';

  return (
    <div className={`mt-4 rounded-md border px-4 py-3 ${tone}`} role="status" aria-live="polite">
      <div className="flex items-baseline gap-1.5">
        <span className="font-serif text-2xl leading-none font-semibold tabular-nums">
          {result.value}
        </span>
        {result.unit && <span className="text-sm font-medium opacity-80">{result.unit}</span>}
      </div>
      <p className="mt-1.5 text-sm font-medium">{result.interpretation}</p>
      <p className="mt-1.5 font-mono text-xs opacity-80">Fórmula: {formula}</p>
    </div>
  );
}

export function Calculators() {
  // IMC & BSA
  const [pesoImc, setPesoImc] = useState('70');
  const [alturaImc, setAlturaImc] = useState('175');

  // Cockcroft-Gault
  const [idadeCg, setIdadeCg] = useState('30');
  const [pesoCg, setPesoCg] = useState('70');
  const [crCg, setCrCg] = useState('0.9');
  const [sexoCg, setSexoCg] = useState<'M' | 'F'>('M');

  // Osmolaridade
  const [naOsm, setNaOsm] = useState('140');
  const [gliOsm, setGliOsm] = useState('90');
  const [ureiaOsm, setUreiaOsm] = useState('30');

  // Ânion Gap
  const [naAg, setNaAg] = useState('140');
  const [clAg, setClAg] = useState('104');
  const [hco3Ag, setHco3Ag] = useState('24');

  // Cálcio corrigido
  const [caCorr, setCaCorr] = useState('9.2');
  const [albCorr, setAlbCorr] = useState('4.0');

  // PAM
  const [pasPam, setPasPam] = useState('120');
  const [padPam, setPadPam] = useState('80');

  const pesoImcNum = parseDecimal(pesoImc);
  const alturaImcNum = parseDecimal(alturaImc);

  return (
    <div>
      <ModuleHeader
        eyebrow="Visualização & fórmulas"
        title="Calculadoras & Fórmulas"
        description="Cálculos essenciais do ciclo básico sempre com fórmula, unidades e aviso educacional (inspirado em OpenMedCalc e Medimetry)."
      />

      <div className="alert alert-warn mb-6">
        Uso estritamente educacional para estudo de fisiologia, bioquímica e farmacologia. Sempre
        confira diretrizes e valores antes de qualquer conduta clínica real.
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* IMC & BSA */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">IMC e Superfície Corporal</h2>
          <p className="mt-0.5 text-xs text-muted">Índice de massa corporal e fórmula de Mosteller.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <label className="block">
              <span className="label">Peso (kg)</span>
              <input
                type="text"
                inputMode="decimal"
                value={pesoImc}
                onChange={(e) => setPesoImc(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Altura (cm)</span>
              <input
                type="text"
                inputMode="decimal"
                value={alturaImc}
                onChange={(e) => setAlturaImc(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <ResultBox result={calcIMC(pesoImcNum, alturaImcNum)} formula="IMC = peso(kg) / altura(m)²" />
          <ResultBox
            result={calcSuperficieCorporal(pesoImcNum, alturaImcNum)}
            formula="SC = √[(peso × altura_cm) / 3600]"
          />
        </section>

        {/* Cockcroft-Gault */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">Clearance de Creatinina</h2>
          <p className="mt-0.5 text-xs text-muted">Estimativa por Cockcroft-Gault.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <label className="block">
              <span className="label">Idade (anos)</span>
              <input
                type="text"
                inputMode="decimal"
                value={idadeCg}
                onChange={(e) => setIdadeCg(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Peso (kg)</span>
              <input
                type="text"
                inputMode="decimal"
                value={pesoCg}
                onChange={(e) => setPesoCg(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Creatinina (mg/dL)</span>
              <input
                type="text"
                inputMode="decimal"
                value={crCg}
                onChange={(e) => setCrCg(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Sexo biológico</span>
              <select
                value={sexoCg}
                onChange={(e) => setSexoCg(e.target.value as 'M' | 'F')}
                className="field"
              >
                <option value="M">Masculino (× 1,0)</option>
                <option value="F">Feminino (× 0,85)</option>
              </select>
            </label>
          </div>
          <ResultBox
            result={calcCockcroftGault(
              parseDecimal(idadeCg),
              parseDecimal(pesoCg),
              parseDecimal(crCg),
              sexoCg
            )}
            formula="[(140 - idade) × peso] / (72 × Cr) [× 0,85 se F]"
          />
        </section>

        {/* Osmolaridade */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">Osmolaridade Plasmática</h2>
          <p className="mt-0.5 text-xs text-muted">Osmolaridade calculada a partir de sódio, glicose e ureia.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="label">Na⁺ (mEq/L)</span>
              <input
                type="text"
                inputMode="decimal"
                value={naOsm}
                onChange={(e) => setNaOsm(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Glicose (mg/dL)</span>
              <input
                type="text"
                inputMode="decimal"
                value={gliOsm}
                onChange={(e) => setGliOsm(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Ureia (mg/dL)</span>
              <input
                type="text"
                inputMode="decimal"
                value={ureiaOsm}
                onChange={(e) => setUreiaOsm(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <ResultBox
            result={calcOsmolaridade(
              parseDecimal(naOsm),
              parseDecimal(gliOsm),
              parseDecimal(ureiaOsm)
            )}
            formula="2 × Na + (Glicose / 18) + (Ureia / 6)"
          />
        </section>

        {/* Anion Gap */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">Ânion Gap</h2>
          <p className="mt-0.5 text-xs text-muted">Cálculo sem potássio (K⁺).</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="label">Na⁺ (mEq/L)</span>
              <input
                type="text"
                inputMode="decimal"
                value={naAg}
                onChange={(e) => setNaAg(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Cl⁻ (mEq/L)</span>
              <input
                type="text"
                inputMode="decimal"
                value={clAg}
                onChange={(e) => setClAg(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">HCO₃⁻ (mEq/L)</span>
              <input
                type="text"
                inputMode="decimal"
                value={hco3Ag}
                onChange={(e) => setHco3Ag(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <ResultBox
            result={calcAnionGap(parseDecimal(naAg), parseDecimal(clAg), parseDecimal(hco3Ag))}
            formula="Na⁺ - (Cl⁻ + HCO₃⁻)"
          />
        </section>

        {/* Cálcio corrigido */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">Cálcio Sérico Corrigido</h2>
          <p className="mt-0.5 text-xs text-muted">Correção pela albumina sérica.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <label className="block">
              <span className="label">Ca²⁺ total (mg/dL)</span>
              <input
                type="text"
                inputMode="decimal"
                value={caCorr}
                onChange={(e) => setCaCorr(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Albumina (g/dL)</span>
              <input
                type="text"
                inputMode="decimal"
                value={albCorr}
                onChange={(e) => setAlbCorr(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <ResultBox
            result={calcCalcioCorrigido(parseDecimal(caCorr), parseDecimal(albCorr))}
            formula="Ca_total + 0,8 × (4,0 - albumina)"
          />
        </section>

        {/* PAM */}
        <section className="card p-5 sm:p-6">
          <h2 className="subsection-title">Pressão Arterial Média</h2>
          <p className="mt-0.5 text-xs text-muted">PAM a partir da pressão sistólica e diastólica.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <label className="block">
              <span className="label">PAS — Sistólica (mmHg)</span>
              <input
                type="text"
                inputMode="decimal"
                value={pasPam}
                onChange={(e) => setPasPam(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">PAD — Diastólica (mmHg)</span>
              <input
                type="text"
                inputMode="decimal"
                value={padPam}
                onChange={(e) => setPadPam(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <ResultBox
            result={calcPAM(parseDecimal(pasPam), parseDecimal(padPam))}
            formula="(PAS + 2 × PAD) / 3"
          />
        </section>
      </div>
    </div>
  );
}
