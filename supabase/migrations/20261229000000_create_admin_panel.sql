-- Painel administrativo somente leitura do MedBasic Hub.
--
-- Administradores são definidos exclusivamente por SQL/banco em public.app_admins.
-- O aplicativo não tem nenhuma rota, botão ou RPC capaz de promover alguém.
-- Execute este arquivo uma vez no SQL Editor do Supabase.

create table if not exists public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.app_admins is
  'Contas com acesso ao painel administrativo. Escrita apenas via SQL/service_role; o app lê somente por RPCs security definer.';

alter table public.app_admins enable row level security;

-- Sem acesso direto pelo navegador (nem leitura): tudo passa pelas funções abaixo.
-- service_role e o dono do banco (SQL Editor) continuam podendo escrever.
revoke all on table public.app_admins from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.app_admins
    where user_id = (select auth.uid())
  );
$$;

comment on function public.is_admin() is
  'Retorna true somente quando o usuário autenticado está em public.app_admins.';

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'total_users', (
      select count(*) from auth.users
    ),
    'new_users_7d', (
      select count(*) from auth.users
      where created_at >= now() - interval '7 days'
    ),
    'new_users_30d', (
      select count(*) from auth.users
      where created_at >= now() - interval '30 days'
    ),
    'login_users_7d', (
      select count(*) from auth.users
      where last_sign_in_at >= now() - interval '7 days'
    ),
    'login_users_30d', (
      select count(*) from auth.users
      where last_sign_in_at >= now() - interval '30 days'
    ),
    'total_attempts', (
      select coalesce(sum(jsonb_array_length(d.value)), 0)
      from public.user_data as d
      where d.key = 'attempts'
    ),
    'generated_at', now()
  );
end;
$$;

comment on function public.admin_overview() is
  'Resumo somente leitura para administradores: contas, novos cadastros, logins recentes e tentativas no QBank.';

revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

create or replace function public.admin_list_users(
  p_search text default '',
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := lower(left(btrim(coalesce(p_search, '')), 200));
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = '42501';
  end if;

  return (
    with filtered as (
      select
        u.id,
        u.email,
        u.created_at,
        u.last_sign_in_at,
        coalesce(jsonb_array_length(d.value), 0)::integer as attempts_count
      from auth.users as u
      left join public.user_data as d
        on d.user_id = u.id
       and d.key = 'attempts'
      where v_search = ''
         or strpos(lower(coalesce(u.email, '')), v_search) > 0
    ),
    total_count as (
      select count(*)::integer as total
      from filtered
    ),
    page as (
      select f.*
      from filtered as f
      order by f.created_at desc, f.id desc
      limit v_limit
      offset v_offset
    )
    select jsonb_build_object(
      'total', (select total from total_count),
      'limit', v_limit,
      'offset', v_offset,
      'users', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', p.id,
              'email', p.email,
              'created_at', p.created_at,
              'last_sign_in_at', p.last_sign_in_at,
              'attempts_count', p.attempts_count,
              'plan', 'Gratuito'
            )
            order by p.created_at desc, p.id desc
          )
          from page as p
        ),
        '[]'::jsonb
      )
    )
  );
end;
$$;

comment on function public.admin_list_users(text, integer, integer) is
  'Lista paginada de contas (e-mail, cadastro, último login, tentativas e plano) para administradores.';

revoke all on function public.admin_list_users(text, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;

-- Garante que o PostgREST enxergue as novas funções imediatamente.
notify pgrst, 'reload schema';
