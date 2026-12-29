import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ListChecks,
  LockKeyhole,
  LogIn,
  RefreshCw,
  Receipt,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import {
  ADMIN_USERS_PAGE_SIZE,
  formatAdminCount,
  formatAdminDate,
  formatAdminDateTime,
  getAdminPagination,
  toAdminApiError,
  type AdminApiError,
  type AdminOverview,
  type AdminUser,
  type AdminUsersPage,
} from '../lib/admin';
import { fetchAdminOverview, fetchAdminUsers } from '../lib/adminApi';

function SkeletonBar({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded bg-subtle motion-safe:animate-pulse ${className}`}
    />
  );
}

function OverviewSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Carregando visão geral…</span>
      <div
        aria-hidden="true"
        className="card grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-surface p-4 sm:p-5">
            <SkeletonBar className="h-3 w-2/3" />
            <SkeletonBar className="mt-3 h-8 w-1/3" />
            <SkeletonBar className="mt-3 h-3 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mt-5">
      <span className="sr-only">Carregando usuários…</span>
      <div aria-hidden="true" className="divide-y divide-line border-y border-line">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 py-3.5">
            <SkeletonBar className="h-4 min-w-0 flex-1" />
            <SkeletonBar className="hidden h-4 w-24 sm:block" />
            <SkeletonBar className="hidden h-4 w-28 md:block" />
            <SkeletonBar className="h-4 w-10 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="alert alert-danger flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed break-words">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="btn-secondary shrink-0 self-start border-danger/30 sm:self-auto"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}

function PlanBadge({ plan }: { plan: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-paper px-2 py-0.5 text-xs font-medium whitespace-nowrap text-muted">
      {plan}
    </span>
  );
}

function EmptyEmail() {
  return <span className="font-normal text-muted italic">Sem e-mail</span>;
}

function UsersTable({ users }: { users: AdminUser[] }) {
  return (
    <div className="mt-5 hidden overflow-x-auto md:block">
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <caption className="sr-only">
          Contas cadastradas: e-mail, data de cadastro, último login, questões respondidas e plano.
        </caption>
        <colgroup>
          <col className="w-[32%]" />
          <col className="w-[14%]" />
          <col className="w-[24%]" />
          <col className="w-[16%]" />
          <col className="w-[14%]" />
        </colgroup>
        <thead>
          <tr className="border-y border-line text-xs text-muted">
            <th scope="col" className="py-2.5 pr-3 font-medium">
              E-mail
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Cadastro
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Último login
            </th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">
              Questões respondidas
            </th>
            <th scope="col" className="py-2.5 pl-3 text-right font-medium">
              Plano
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((user) => (
            <tr key={user.id}>
              <th scope="row" className="py-3 pr-3 font-normal">
                <span
                  className="block truncate font-medium text-ink"
                  title={user.email ?? 'Sem e-mail'}
                >
                  {user.email ?? <EmptyEmail />}
                </span>
              </th>
              <td className="px-3 py-3 whitespace-nowrap text-muted tabular-nums">
                {formatAdminDate(user.createdAt)}
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-muted tabular-nums">
                {formatAdminDateTime(user.lastSignInAt, 'Nunca')}
              </td>
              <td className="px-3 py-3 text-right text-ink tabular-nums">
                {formatAdminCount(user.attemptsCount)}
              </td>
              <td className="py-3 pl-3 text-right">
                <PlanBadge plan={user.plan} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UsersMobileList({ users }: { users: AdminUser[] }) {
  return (
    <ul className="mt-5 divide-y divide-line border-y border-line md:hidden">
      {users.map((user) => (
        <li key={user.id} className="py-4">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 font-medium break-all text-ink">
              {user.email ?? <EmptyEmail />}
            </p>
            <PlanBadge plan={user.plan} />
          </div>
          <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <dt className="text-muted">Cadastro</dt>
              <dd className="mt-0.5 text-ink tabular-nums">
                {formatAdminDate(user.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Último login</dt>
              <dd className="mt-0.5 text-ink tabular-nums">
                {formatAdminDateTime(user.lastSignInAt, 'Nunca')}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted">Questões respondidas</dt>
              <dd className="mt-0.5 text-ink tabular-nums">
                {formatAdminCount(user.attemptsCount)}
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function UsersPagination({
  page,
  onPageChange,
}: {
  page: AdminUsersPage;
  onPageChange: (offset: number) => void;
}) {
  const pagination = getAdminPagination(page.total, page.offset, page.limit);
  if (page.total === 0) return null;

  return (
    <nav
      aria-label="Paginação de usuários"
      className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-muted tabular-nums">
        Mostrando {formatAdminCount(pagination.firstItem)}–{formatAdminCount(pagination.lastItem)}{' '}
        de {formatAdminCount(page.total)}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, page.offset - page.limit))}
          disabled={!pagination.hasPrevious}
          className="btn-secondary min-h-8 px-2.5 py-1 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Anterior
        </button>
        <span className="px-1 text-xs text-muted tabular-nums">
          Página {pagination.page} de {pagination.pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page.offset + page.limit)}
          disabled={!pagination.hasNext}
          className="btn-secondary min-h-8 px-2.5 py-1 text-xs"
        >
          Próxima
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function Admin() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<AdminApiError | null>(null);
  const [overviewReloadKey, setOverviewReloadKey] = useState(0);

  const [usersPage, setUsersPage] = useState<AdminUsersPage | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<AdminApiError | null>(null);
  const [usersReloadKey, setUsersReloadKey] = useState(0);

  const [query, setQuery] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [offset, setOffset] = useState(0);

  const usersSectionRef = useRef<HTMLElement>(null);
  const usersHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((error: unknown) => {
        if (active) setOverviewError(toAdminApiError(error));
      })
      .finally(() => {
        if (active) setOverviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [overviewReloadKey]);

  useEffect(() => {
    let active = true;
    fetchAdminUsers({ search: query, limit: ADMIN_USERS_PAGE_SIZE, offset })
      .then((data) => {
        if (active) setUsersPage(data);
      })
      .catch((error: unknown) => {
        if (active) setUsersError(toAdminApiError(error));
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, offset, usersReloadKey]);

  const busy = overviewLoading || usersLoading;

  const reloadOverview = () => {
    setOverviewLoading(true);
    setOverviewError(null);
    setOverviewReloadKey((value) => value + 1);
  };

  const startUsersLoad = (nextQuery: string, nextOffset: number) => {
    setUsersLoading(true);
    setUsersError(null);
    setQuery(nextQuery);
    setOffset(nextOffset);
    setUsersReloadKey((value) => value + 1);
  };

  const handleRefresh = () => {
    if (busy) return;
    reloadOverview();
    startUsersLoad(query, offset);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = searchDraft.trim().slice(0, 200);
    setSearchDraft(next);
    startUsersLoad(next, 0);
  };

  const handleClearSearch = () => {
    setSearchDraft('');
    if (query === '') return;
    startUsersLoad('', 0);
  };

  const handlePageChange = (nextOffset: number) => {
    if (nextOffset < 0) return;
    startUsersLoad(query, nextOffset);
    usersSectionRef.current?.scrollIntoView({ block: 'start' });
    usersHeadingRef.current?.focus({ preventScroll: true });
  };

  const forbidden = Boolean(overviewError?.forbidden || usersError?.forbidden);

  if (forbidden) {
    return (
      <div>
        <ModuleHeader
          eyebrow="Administração"
          title="Painel administrativo"
          description="Área restrita a administradores do MedBasic Hub."
        />
        <section className="card max-w-2xl p-6 sm:p-8" aria-labelledby="admin-restricted-heading">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted"
            aria-hidden="true"
          >
            <LockKeyhole className="h-5 w-5" />
          </span>
          <h2
            id="admin-restricted-heading"
            className="mt-3 font-serif text-xl font-semibold text-ink"
          >
            Acesso restrito
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Esta área é exclusiva para administradores. O acesso é definido apenas no banco de
            dados da plataforma.
          </p>
        </section>
      </div>
    );
  }

  const overviewCards = overview
    ? [
        {
          label: 'Usuários ativos',
          value: formatAdminCount(overview.totalUsers),
          hint: 'Contas cadastradas na plataforma',
          icon: Users,
        },
        {
          label: 'Novos (30 dias)',
          value: formatAdminCount(overview.newUsers30d),
          hint: `Últimos 7 dias: ${formatAdminCount(overview.newUsers7d)}`,
          icon: UserPlus,
        },
        {
          label: 'Logins (30 dias)',
          value: formatAdminCount(overview.loginUsers30d),
          hint: `Últimos 7 dias: ${formatAdminCount(overview.loginUsers7d)}`,
          icon: LogIn,
        },
        {
          label: 'Questões respondidas',
          value: formatAdminCount(overview.totalAttempts),
          hint: 'Tentativas registradas no QBank',
          icon: ListChecks,
        },
      ]
    : [];

  let usersSubtitle = 'Contas cadastradas na plataforma.';
  if (usersLoading) {
    usersSubtitle = 'Carregando contas cadastradas…';
  } else if (usersError) {
    usersSubtitle = 'Não foi possível carregar a lista de usuários.';
  } else if (usersPage) {
    if (usersPage.total === 0) {
      usersSubtitle = query
        ? `Nenhuma conta encontrada para “${query}”.`
        : 'Nenhuma conta cadastrada ainda.';
    } else {
      const count = formatAdminCount(usersPage.total);
      if (query) {
        usersSubtitle = `${count} ${usersPage.total === 1 ? 'conta encontrada' : 'contas encontradas'} para “${query}”.`;
      } else {
        usersSubtitle = `${count} ${usersPage.total === 1 ? 'conta cadastrada' : 'contas cadastradas'}.`;
      }
    }
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Administração · acesso restrito"
        title="Painel administrativo"
        description="Visão somente leitura das contas cadastradas, da atividade de estudo e da receita da plataforma."
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={busy}
            className="btn-secondary"
          >
            <RefreshCw
              className={`h-4 w-4 ${busy ? 'motion-safe:animate-spin' : ''}`}
              aria-hidden="true"
            />
            {busy ? 'Atualizando…' : 'Atualizar'}
          </button>
        }
      />

      <section aria-labelledby="admin-overview-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div>
            <h2 id="admin-overview-heading" className="section-title">
              Visão geral
            </h2>
            <p className="mt-1 text-sm text-muted">
              Usuários ativos = todas as contas cadastradas na plataforma.
            </p>
          </div>
          {overview && (
            <p className="text-xs text-muted">
              {overviewLoading
                ? 'Atualizando…'
                : `Atualizado em ${formatAdminDateTime(overview.generatedAt)}`}
            </p>
          )}
        </div>

        {overviewError ? (
          <LoadError
            title="Não foi possível carregar a visão geral"
            message={overviewError.message}
            onRetry={reloadOverview}
          />
        ) : overview ? (
          <>
            <div
              aria-busy={overviewLoading}
              className="card grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4"
            >
              {overviewCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="bg-surface p-4 sm:p-5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{card.label}</span>
                    </div>
                    <div className="stat-value mt-2">{card.value}</div>
                    <div className="mt-1.5 text-xs leading-relaxed text-muted">{card.hint}</div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Usuários ativos considera todas as contas cadastradas. Novos = contas criadas no
              período. Logins = contas com último acesso registrado no período. Questões
              respondidas = tentativas salvas no QBank de todas as contas. Não há rastreamento
              contínuo de uso.
            </p>
          </>
        ) : (
          <OverviewSkeleton />
        )}
      </section>

      <section aria-labelledby="admin-revenue-heading" className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line text-muted"
              aria-hidden="true"
            >
              <Receipt className="h-5 w-5" />
            </span>
            <div>
              <h2 id="admin-revenue-heading" className="subsection-title">
                Receita
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                Assinaturas ainda não ativadas. Quando o plano pago entrar no ar, esta seção
                reúne MRR, assinantes ativos, novas assinaturas, cancelamentos e inadimplência.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-md border border-line bg-paper px-2 py-0.5 text-xs font-medium text-muted">
            Em breve
          </span>
        </div>
      </section>

      <section
        ref={usersSectionRef}
        aria-labelledby="admin-users-heading"
        aria-busy={usersLoading}
        className="card scroll-mt-20 p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h2
              id="admin-users-heading"
              ref={usersHeadingRef}
              tabIndex={-1}
              className="subsection-title outline-none"
            >
              Usuários
            </h2>
            <p className="mt-1 text-sm break-words text-muted" aria-live="polite">
              {usersSubtitle}
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="flex w-full items-center gap-2 lg:max-w-md"
          >
            <div className="relative min-w-0 flex-1">
              <label htmlFor="admin-user-search" className="sr-only">
                Buscar usuário por e-mail
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="admin-user-search"
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Buscar por e-mail"
                maxLength={200}
                autoComplete="off"
                className="field pl-9"
              />
            </div>
            <button type="submit" className="btn-secondary shrink-0">
              Buscar
            </button>
            {(query || searchDraft) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="btn-ghost min-h-9 shrink-0 px-2.5"
                aria-label="Limpar busca"
                title="Limpar busca"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </form>
        </div>

        {usersError ? (
          <div className="mt-5">
            <LoadError
              title="Não foi possível carregar os usuários"
              message={usersError.message}
              onRetry={() => startUsersLoad(query, offset)}
            />
          </div>
        ) : usersLoading || !usersPage ? (
          <UsersSkeleton />
        ) : usersPage.users.length === 0 ? (
          <div className="empty mt-5">
            <span className="empty-icon" aria-hidden="true">
              {query ? <Search className="h-5 w-5" /> : <Users className="h-5 w-5" />}
            </span>
            <h3 className="font-serif text-lg font-semibold text-ink">
              {query ? 'Nenhuma conta encontrada' : 'Nenhuma conta cadastrada ainda'}
            </h3>
            <p className="max-w-md text-sm leading-relaxed break-words text-muted">
              {query
                ? `Nenhum e-mail cadastrado contém “${query}”.`
                : 'Quando alguém criar uma conta no MedBasic Hub, ela aparece nesta lista.'}
            </p>
            {query && (
              <button type="button" onClick={handleClearSearch} className="btn-secondary mt-3">
                Limpar busca
              </button>
            )}
          </div>
        ) : (
          <>
            <UsersTable users={usersPage.users} />
            <UsersMobileList users={usersPage.users} />
            <UsersPagination page={usersPage} onPageChange={handlePageChange} />
          </>
        )}
      </section>
    </div>
  );
}
