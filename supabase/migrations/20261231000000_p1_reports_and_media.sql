-- P1: adiciona a chave 'reports' em user_data e cria o bucket privado 'flashcard-media' no Storage.
-- Precisa ser aplicada depois de 20261230000000_add_mock_exams_user_data.sql.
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
      'mock_exams',
      'reports'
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
      'mock_exams',
      'reports'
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

-- Bucket privado para imagens de flashcards e Image Occlusion (limite de 5 MB por arquivo).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'flashcard-media',
  'flashcard-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cada usuário autenticado só acessa os arquivos dentro da própria pasta (<user_id>/<media_id>).
drop policy if exists "flashcard_media_select_own" on storage.objects;
create policy "flashcard_media_select_own"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'flashcard-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "flashcard_media_insert_own" on storage.objects;
create policy "flashcard_media_insert_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'flashcard-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "flashcard_media_update_own" on storage.objects;
create policy "flashcard_media_update_own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'flashcard-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'flashcard-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "flashcard_media_delete_own" on storage.objects;
create policy "flashcard_media_delete_own"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'flashcard-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
