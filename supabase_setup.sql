-- Japonés Juntos: perfiles sincronizados con Supabase
-- Ejecuta todo este archivo en Supabase > SQL Editor > New query.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  role text not null default 'student' check (role in ('teacher','student')),
  display text not null default '',
  bio text not null default '',
  avatar text not null default '',
  banner text not null default '',
  preferences jsonb not null default '{}'::jsonb,
  background_image text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Los usuarios autenticados pueden ver perfiles" on public.profiles;
create policy "Los usuarios autenticados pueden ver perfiles" on public.profiles
  for select to authenticated using (true);
drop policy if exists "Cada usuario modifica su perfil" on public.profiles;
create policy "Cada usuario modifica su perfil" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Impide que el navegador cambie username/role o cree/elimine filas directamente.
revoke all on public.profiles from anon;
revoke insert, delete, update on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (display, bio, avatar, banner, preferences, background_image, updated_at) on public.profiles to authenticated;

create or replace function public.create_jj_profile()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare uname text;
begin
  uname := lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  if uname not in ('arrow8b', 'iris_luna') then raise exception 'Usuario no autorizado'; end if;
  insert into public.profiles (id, username, role, display)
  values (new.id, uname, case when uname = 'arrow8b' then 'teacher' else 'student' end, uname);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_jj on auth.users;
create trigger on_auth_user_created_jj
after insert on auth.users for each row execute procedure public.create_jj_profile();


-- Palabras compartidas: se guardan en Supabase y aparecen en todos los dispositivos.
create table if not exists public.words (
  id bigint primary key,
  day date not null default current_date,
  ts timestamptz not null default now(),
  by_username text not null,
  title text not null default '',
  items jsonb not null default '[]'::jsonb,
  jp text not null default '',
  romaji text not null default '',
  meaning text not null default '',
  writing text not null default '',
  example text not null default '',
  forum boolean not null default true
);

alter table public.words enable row level security;
drop policy if exists "Usuarios autenticados pueden leer palabras" on public.words;
create policy "Usuarios autenticados pueden leer palabras" on public.words
  for select to authenticated using (true);
drop policy if exists "Solo docente puede añadir palabras" on public.words;
create policy "Solo docente puede añadir palabras" on public.words
  for insert to authenticated with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher')
  );
drop policy if exists "Solo docente puede editar palabras" on public.words;
create policy "Solo docente puede editar palabras" on public.words
  for update to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher')
  ) with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher')
  );
drop policy if exists "Solo docente puede borrar palabras" on public.words;
create policy "Solo docente puede borrar palabras" on public.words
  for delete to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher')
  );
revoke all on public.words from anon;
grant select, insert, update, delete on public.words to authenticated;

-- Progreso de aprendizaje privado por cuenta.
create table if not exists public.learned_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.learned_words enable row level security;
drop policy if exists "Cada usuario ve su propio progreso" on public.learned_words;
create policy "Cada usuario ve su propio progreso" on public.learned_words
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Cada usuario guarda su propio progreso" on public.learned_words;
create policy "Cada usuario guarda su propio progreso" on public.learned_words
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Cada usuario actualiza su propio progreso" on public.learned_words;
create policy "Cada usuario actualiza su propio progreso" on public.learned_words
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Cada usuario elimina su propio progreso" on public.learned_words;
create policy "Cada usuario elimina su propio progreso" on public.learned_words
  for delete to authenticated using (auth.uid() = user_id);
revoke all on public.learned_words from anon;
grant select, insert, update, delete on public.learned_words to authenticated;
