import { Sparkles, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { NOT_CONFIGURED, studyAiProviderStatus } from '../lib/ai';

export function StudyAI() {
  return (
    <div>
      <ModuleHeader
        eyebrow="Raciocínio & IA"
        title="Estudo com IA"
        description="Espaço reservado para uma futura integração de IA no MedBasic Hub."
      />

      <div className="card max-w-2xl space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-line text-muted">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">Em breve</h2>
              <p className="text-xs text-muted">
                Módulo de geração assistida ainda não configurado
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {studyAiProviderStatus === NOT_CONFIGURED
              ? 'Provider: não configurado'
              : studyAiProviderStatus}
          </span>
        </div>

        <div className="rounded-lg border border-line bg-paper p-4">
          <div className="eyebrow mb-2">Contrato planejado</div>
          <p className="text-sm leading-relaxed text-ink">
            texto/slides → rascunhos revisáveis de flashcards e MCQs, sempre com fonte/citação
            obrigatória → enviar para Flashcards/QBank
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="chip">Texto / slides</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="chip">Rascunhos revisáveis + citação</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="chip">Flashcards / QBank</span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <p>
            Nenhuma geração automática, chamada de API ou chave de acesso está ativa nesta versão.
            O adaptador tipado em <code className="rounded bg-subtle px-1 py-0.5 font-mono text-ink">src/lib/ai.ts</code>{' '}
            define a interface para uma futura integração, mantendo a regra de revisão humana e
            fonte obrigatória.
          </p>
        </div>
      </div>
    </div>
  );
}
