import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ADMIN_DEFAULT_ERROR,
  AdminApiError,
  formatAdminCount,
  formatAdminDate,
  formatAdminDateTime,
  getAdminPagination,
  parseAdminOverview,
  parseAdminUsersPage,
  toAdminApiError,
} from '../src/lib/admin.ts';

const overviewPayload = {
  total_users: 128,
  new_users_7d: 4,
  new_users_30d: 17,
  login_users_7d: 9,
  login_users_30d: 42,
  total_attempts: 1350,
  generated_at: '2026-12-29T15:00:00+00:00',
};

const usersPayload = {
  total: 128,
  limit: 25,
  offset: 0,
  users: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'aluno@exemplo.com',
      created_at: '2026-12-01T10:00:00+00:00',
      last_sign_in_at: '2026-12-29T12:30:00+00:00',
      attempts_count: 87,
      plan: 'Gratuito',
    },
    {
      id: '00000000-0000-0000-0000-000000000002',
      email: null,
      created_at: '2026-12-02T10:00:00+00:00',
      last_sign_in_at: null,
      attempts_count: 0,
      plan: 'Gratuito',
    },
  ],
};

test('visão geral: converte o JSON do RPC para o modelo da interface', () => {
  assert.deepEqual(parseAdminOverview(overviewPayload), {
    totalUsers: 128,
    newUsers7d: 4,
    newUsers30d: 17,
    loginUsers7d: 9,
    loginUsers30d: 42,
    totalAttempts: 1350,
    generatedAt: '2026-12-29T15:00:00+00:00',
  });
});

test('visão geral: rejeita respostas incompletas ou com tipos inválidos', () => {
  assert.throws(() => parseAdminOverview(null), AdminApiError);
  assert.throws(() => parseAdminOverview([]), AdminApiError);
  assert.throws(() => parseAdminOverview({ ...overviewPayload, total_users: '128' }), AdminApiError);
  assert.throws(() => parseAdminOverview({ ...overviewPayload, new_users_7d: -1 }), AdminApiError);
  assert.throws(() => parseAdminOverview({ ...overviewPayload, total_attempts: 1.5 }), AdminApiError);
  assert.throws(
    () => parseAdminOverview({ ...overviewPayload, generated_at: 'não é data' }),
    AdminApiError
  );
  const withoutTotal: Record<string, unknown> = { ...overviewPayload };
  delete withoutTotal.total_users;
  assert.throws(() => parseAdminOverview(withoutTotal), AdminApiError);
});

test('usuários: converte a página, preserva e-mail/login nulos e lista vazia', () => {
  assert.deepEqual(parseAdminUsersPage(usersPayload), {
    total: 128,
    limit: 25,
    offset: 0,
    users: [
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'aluno@exemplo.com',
        createdAt: '2026-12-01T10:00:00+00:00',
        lastSignInAt: '2026-12-29T12:30:00+00:00',
        attemptsCount: 87,
        plan: 'Gratuito',
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        email: null,
        createdAt: '2026-12-02T10:00:00+00:00',
        lastSignInAt: null,
        attemptsCount: 0,
        plan: 'Gratuito',
      },
    ],
  });

  assert.deepEqual(
    parseAdminUsersPage({ total: 0, limit: 25, offset: 0, users: [] }),
    { total: 0, limit: 25, offset: 0, users: [] }
  );
  assert.equal(
    parseAdminUsersPage({ ...usersPayload, users: [{ ...usersPayload.users[0], email: '   ' }] })
      .users[0].email,
    null
  );
});

test('usuários: rejeita páginas e contas malformadas', () => {
  assert.throws(() => parseAdminUsersPage({ ...usersPayload, limit: 0 }), AdminApiError);
  assert.throws(() => parseAdminUsersPage({ ...usersPayload, users: {} }), AdminApiError);
  assert.throws(
    () => parseAdminUsersPage({ ...usersPayload, total: -3 }),
    AdminApiError
  );
  const [validUser] = usersPayload.users;
  assert.throws(
    () => parseAdminUsersPage({ ...usersPayload, users: [{ ...validUser, id: '' }] }),
    AdminApiError
  );
  assert.throws(
    () => parseAdminUsersPage({ ...usersPayload, users: [{ ...validUser, email: 42 }] }),
    AdminApiError
  );
  assert.throws(
    () => parseAdminUsersPage({ ...usersPayload, users: [{ ...validUser, plan: '' }] }),
    AdminApiError
  );
  assert.throws(
    () => parseAdminUsersPage({ ...usersPayload, users: [{ ...validUser, created_at: 'x' }] }),
    AdminApiError
  );
  assert.throws(
    () =>
      parseAdminUsersPage({
        ...usersPayload,
        users: [{ ...validUser, last_sign_in_at: 123 }],
      }),
    AdminApiError
  );
  assert.throws(
    () =>
      parseAdminUsersPage({
        ...usersPayload,
        users: [{ ...validUser, attempts_count: -1 }],
      }),
    AdminApiError
  );
});

test('erros: identifica acesso restrito (42501) e traduz falha de conexão', () => {
  const forbidden = toAdminApiError({
    code: '42501',
    message: 'Acesso restrito a administradores.',
  });
  assert.equal(forbidden.forbidden, true);
  assert.equal(forbidden.code, '42501');

  const byMessage = new AdminApiError('Acesso restrito a administradores.');
  assert.equal(byMessage.forbidden, true);

  const generic = toAdminApiError({ code: 'PGRST202', message: 'Could not find the function' });
  assert.equal(generic.forbidden, false);
  assert.equal(generic.code, 'PGRST202');

  const offline = toAdminApiError(new TypeError('Failed to fetch'));
  assert.match(offline.message, /conectar ao servidor/);
  assert.equal(offline.forbidden, false);

  assert.equal(toAdminApiError('   ').message, ADMIN_DEFAULT_ERROR);
  assert.equal(toAdminApiError(new AdminApiError('já tipado')).message, 'já tipado');
});

test('paginação: calcula intervalo, página e botões', () => {
  assert.deepEqual(getAdminPagination(0, 0, 25), {
    page: 1,
    pageCount: 1,
    firstItem: 0,
    lastItem: 0,
    hasPrevious: false,
    hasNext: false,
  });
  assert.deepEqual(getAdminPagination(25, 0, 25), {
    page: 1,
    pageCount: 1,
    firstItem: 1,
    lastItem: 25,
    hasPrevious: false,
    hasNext: false,
  });
  assert.deepEqual(getAdminPagination(26, 25, 25), {
    page: 2,
    pageCount: 2,
    firstItem: 26,
    lastItem: 26,
    hasPrevious: true,
    hasNext: false,
  });
  assert.deepEqual(getAdminPagination(120, 25, 25), {
    page: 2,
    pageCount: 5,
    firstItem: 26,
    lastItem: 50,
    hasPrevious: true,
    hasNext: true,
  });
  assert.deepEqual(getAdminPagination(120, 100, 25), {
    page: 5,
    pageCount: 5,
    firstItem: 101,
    lastItem: 120,
    hasPrevious: true,
    hasNext: false,
  });
});

test('formatação: números em pt-BR, datas locais e estados vazios', () => {
  assert.equal(formatAdminCount(1234567), new Intl.NumberFormat('pt-BR').format(1234567));
  assert.equal(formatAdminCount(Number.NaN), '—');

  assert.equal(formatAdminDate('2026-12-29T12:00:00'), '29/12/2026');
  assert.equal(formatAdminDate(null), '—');
  assert.equal(formatAdminDate('inválida', 'Nunca'), 'Nunca');
  assert.match(formatAdminDateTime('2026-12-29T12:00:00'), /^29\/12\/2026/);
  assert.equal(formatAdminDateTime(null, 'Nunca'), 'Nunca');
  assert.equal(formatAdminDateTime('inválida'), '—');
});

test('migração administrativa: RLS, sem escrita pelo cliente e RPCs protegidas', () => {
  const sql = readFileSync(
    new URL('../supabase/migrations/20261229000000_create_admin_panel.sql', import.meta.url),
    'utf8'
  );

  assert.match(sql, /create table if not exists public\.app_admins/i);
  assert.match(sql, /references auth\.users \(id\) on delete cascade/i);
  assert.match(sql, /alter table public\.app_admins enable row level security/i);
  assert.match(
    sql,
    /revoke all on table public\.app_admins from public, anon, authenticated/i
  );
  assert.doesNotMatch(
    sql,
    /grant\s+(insert|update|delete|all)[^;]*\bon\s+(table\s+)?public\.app_admins/i
  );
  assert.doesNotMatch(sql, /\b(insert\s+into|update|delete\s+from)\s+public\.app_admins/i);

  assert.equal(
    (sql.match(/language\s+(sql|plpgsql)\s+stable\s+security definer/gi) ?? []).length,
    3
  );
  assert.equal((sql.match(/if not public\.is_admin\(\) then/gi) ?? []).length, 2);
  assert.match(sql, /revoke all on function public\.is_admin\(\) from public, anon/i);
  assert.match(sql, /grant execute on function public\.is_admin\(\) to authenticated/i);
  assert.match(sql, /revoke all on function public\.admin_overview\(\) from public, anon/i);
  assert.match(
    sql,
    /grant execute on function public\.admin_overview\(\) to authenticated/i
  );
  assert.match(
    sql,
    /revoke all on function public\.admin_list_users\(text, integer, integer\) from public, anon/i
  );
  assert.match(
    sql,
    /grant execute on function public\.admin_list_users\(text, integer, integer\) to authenticated/i
  );
  assert.match(sql, /set search_path = ''/gi);
  assert.match(sql, /notify pgrst, 'reload schema'/i);
});
