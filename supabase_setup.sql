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
