import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { clearAllData } from '../lib/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Safety net for unexpected render errors; offers a local data reset. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  private handleResetData = () => {
    const confirmed = window.confirm(
      'Apagar todos os dados salvos neste navegador (flashcards, questões, notas, planner e tema) e recarregar? Esta ação não pode ser desfeita.'
    );
    if (!confirmed) return;
    clearAllData();
    window.location.reload();
  };

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6 text-ink">
        <div className="card w-full max-w-lg p-6 text-center sm:p-8">
          <span className="empty-icon mx-auto text-danger" aria-hidden="true">
            <TriangleAlert className="h-5 w-5" />
          </span>
          <h1 className="font-serif text-xl font-semibold text-ink">
            Algo deu errado ao abrir o MedBasic Hub
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Ocorreu um erro inesperado ao renderizar a aplicação. Seus dados continuam salvos no
            navegador; tente novamente ou, se o problema persistir, apague os dados salvos para
            recomeçar.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={this.handleRetry} className="btn-primary">
              Tentar novamente
            </button>
            <button type="button" onClick={this.handleResetData} className="btn-danger">
              Apagar dados e recomeçar
            </button>
          </div>
          <p className="mt-6 text-xs text-muted">
            Uso educacional · não substitui orientação profissional.
          </p>
        </div>
      </div>
    );
  }
}
