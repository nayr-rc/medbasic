-- Adiciona a chave 'mock_exams' (simulados cronometrados) aos dados sincronizados do usuário.
-- Precisa ser aplicada depois de 20261227000000_create_user_data.sql.
-- Execute este arquivo uma vez no SQL Editor do Supabase.

alter table public.user_data
  drop constraint if exists user_data_key_check;

alter table public.user_data
  add constraint user_data_key_check check (
    key in (
      'subjects',
      'flashcards',
      'questions',
      'attempts',
      'notes',
      'note_folders',
      'exams',
      'pomodoro_logs',
      'agenda_items',
      'mock_exams'
    )
  );

create or replace function public.replace_my_user_data(payload jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if jsonb_typeof(payload) is distinct from 'object' then
    raise exception 'Payload must be a JSON object' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_object_keys(payload) as item(key)
    where item.key not in (
      'subjects',
      'flashcards',
      'questions',
      'attempts',
      'notes',
      'note_folders',
      'exams',
      'pomodoro_logs',
      'agenda_items',
      'mock_exams'
    )
  ) or exists (
    select 1
    from jsonb_each(payload) as item(key, value)
    where jsonb_typeof(item.value) is distinct from 'array'
  ) then
    raise exception 'Payload contains unsupported data' using errcode = '22023';
  end if;

  delete from public.user_data
  where user_id = auth.uid()
    and key not in (select item.key from jsonb_each(payload) as item(key, value));

  insert into public.user_data (user_id, key, value)
  select auth.uid(), item.key, item.value
  from jsonb_each(payload) as item(key, value)
  on conflict (user_id, key)
  do update set value = excluded.value;
end;
$$;

revoke all on function public.replace_my_user_data(jsonb) from public, anon;
grant execute on function public.replace_my_user_data(jsonb) to authenticated;
