import { useState, type FormEvent } from 'react';
import { Stethoscope } from 'lucide-react';
import { supabase } from '../lib/supabase';

type AuthView = 'login' | 'signup' | 'forgot' | 'recovery';

interface AuthPageProps {
  recovery?: boolean;
  initialView?: 'login' | 'signup';
  onPasswordUpdated?: () => void;
}

function redirectUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString();
}

export function AuthPage({ recovery = false, initialView = 'login', onPasswordUpdated }: AuthPageProps) {
  const [view, setView] = useState<AuthView>(recovery ? 'recovery' : initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const changeView = (next: AuthView) => {
    setView(next);
    setPassword('');
    setConfirmPassword('');
    setError('');
    setMessage('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (!supabase) throw new Error('O Supabase não está configurado.');

      if (view === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
      } else if (view === 'signup') {
        if (password.length < 8) throw new Error('A senha deve ter pelo menos 8 caracteres.');
        if (password !== confirmPassword) throw new Error('As senhas não coincidem.');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectUrl() },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage('Conta criada. Confira seu e-mail para confirmar o cadastro.');
        }
      } else if (view === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl(),
        });
        if (authError) throw authError;
        setMessage('Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.');
      } else {
        if (password.length < 8) throw new Error('A senha deve ter pelo menos 8 caracteres.');
        if (password !== confirmPassword) throw new Error('As senhas não coincidem.');
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
        setMessage('Senha atualizada. Você já pode continuar usando sua conta.');
        onPasswordUpdated?.();
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Não foi possível concluir a operação.'
      );
    } finally {
      setBusy(false);
    }
  };

  const title =
    view === 'signup'
      ? 'Criar sua conta'
      : view === 'forgot'
        ? 'Recuperar senha'
        : view === 'recovery'
          ? 'Definir nova senha'
          : 'Entrar no MedBasic';
  const submitLabel =
    view === 'signup'
      ? 'Criar conta'
      : view === 'forgot'
        ? 'Enviar link de recuperação'
        : view === 'recovery'
          ? 'Salvar nova senha'
          : 'Entrar';

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <section className="card w-full max-w-md p-6 sm:p-8">
        {!recovery && (
          <a
            href="#inicio"
            className="mb-5 inline-flex min-h-6 items-center text-sm text-muted hover:text-ink hover:underline"
          >
            Voltar para a página inicial
          </a>
        )}
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink text-paper">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-serif text-sm font-semibold text-ink">MedBasic Hub</p>
            <p className="text-xs text-muted">Ciclo Básico · BR</p>
          </div>
        </div>

        <h1 className="font-serif text-2xl leading-tight font-semibold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {view === 'signup'
            ? 'Crie uma conta para acessar seus estudos em diferentes dispositivos.'
            : view === 'forgot'
              ? 'Informe o e-mail da conta para receber um link de recuperação.'
              : view === 'recovery'
                ? 'Escolha uma senha nova para sua conta.'
                : 'Entre para sincronizar seus materiais e continuar seus estudos.'}
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {view !== 'recovery' && (
            <label className="block">
              <span className="label">E-mail</span>
              <input
                autoComplete="email"
                className="field"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
          )}

          {view !== 'forgot' && (
            <label className="block">
              <span className="label">{view === 'recovery' ? 'Nova senha' : 'Senha'}</span>
              <input
                autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                className="field"
                type="password"
                minLength={view === 'login' ? undefined : 8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
          )}

          {(view === 'signup' || view === 'recovery') && (
            <label className="block">
              <span className="label">Confirmar senha</span>
              <input
                autoComplete="new-password"
                className="field"
                type="password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
          )}

          {error && (
            <p role="alert" className="alert alert-danger">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="alert alert-ok">
              {message}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary min-h-11 w-full">
            {busy ? 'Aguarde…' : submitLabel}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm">
          {view === 'login' && (
            <>
              <button
                type="button"
                onClick={() => changeView('signup')}
                className="cursor-pointer font-medium text-accent hover:underline"
              >
                Criar conta
              </button>
              <button
                type="button"
                onClick={() => changeView('forgot')}
                className="cursor-pointer text-muted hover:text-ink hover:underline"
              >
                Esqueci minha senha
              </button>
            </>
          )}
          {view !== 'login' && view !== 'recovery' && (
            <button
              type="button"
              onClick={() => changeView('login')}
              className="cursor-pointer font-medium text-accent hover:underline"
            >
              Voltar para entrar
            </button>
          )}
        </div>

        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          Seus dados de estudo são privados à sua conta. O acesso é controlado por autenticação e
          políticas de segurança do banco.
        </p>
      </section>
    </main>
  );
}
