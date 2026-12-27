-- CineLista: contas, memórias, comentários e listas partilhadas.
-- Cola tudo no SQL Editor do Supabase e carrega em Run. Podes correr mais do que uma vez: não apaga dados.
-- Todas as tabelas começam por cinelista_, por isso pode viver num projeto com outros sites.

-- 1. O que cada pessoa guarda (watchlist, vistos, notas, memórias). Só a própria consegue ler ou mudar.
create table if not exists public.cinelista_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 4000000),
  version integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.cinelista_profiles enable row level security;

drop policy if exists cinelista_profiles_own on public.cinelista_profiles;
create policy cinelista_profiles_own on public.cinelista_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.cinelista_profiles from anon, authenticated;
grant select, insert, update, delete on public.cinelista_profiles to authenticated;

-- 2. Comentários públicos: toda a gente lê, só quem tem conta escreve, e cada um apaga os seus.
create table if not exists public.cinelista_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  movie_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  author text not null check (char_length(btrim(author)) between 1 and 40),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  rating integer check (rating between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists cinelista_comments_movie on public.cinelista_comments (movie_id, media_type, created_at desc);
alter table public.cinelista_comments enable row level security;

drop policy if exists cinelista_comments_read on public.cinelista_comments;
create policy cinelista_comments_read on public.cinelista_comments for select to anon, authenticated using (true);
drop policy if exists cinelista_comments_write on public.cinelista_comments;
create policy cinelista_comments_write on public.cinelista_comments for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists cinelista_comments_delete on public.cinelista_comments;
create policy cinelista_comments_delete on public.cinelista_comments for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.cinelista_comments from anon, authenticated;
grant select on public.cinelista_comments to anon;
grant select, insert, delete on public.cinelista_comments to authenticated;

-- 3. Listas partilhadas por link. Não dá para listar as listas dos outros: só abre quem tem o link.
create table if not exists public.cinelista_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  author text not null check (char_length(author) between 1 and 40),
  items jsonb not null check (jsonb_typeof(items) = 'array' and octet_length(items::text) < 600000),
  created_at timestamptz not null default now()
);
alter table public.cinelista_lists enable row level security;

drop policy if exists cinelista_lists_own on public.cinelista_lists;
create policy cinelista_lists_own on public.cinelista_lists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.cinelista_lists from anon, authenticated;
grant select, insert, delete on public.cinelista_lists to authenticated;

create or replace function public.cinelista_get_list(list_id uuid)
returns table (title text, author text, items jsonb)
language sql stable security definer set search_path = '' as
$$ select l.title, l.author, l.items from public.cinelista_lists l where l.id = list_id $$;
revoke all on function public.cinelista_get_list(uuid) from public;
grant execute on function public.cinelista_get_list(uuid) to anon, authenticated;

-- 4. "Eliminar conta": apaga a conta de quem chama e, em cascata, tudo o que é dela.
create or replace function public.cinelista_delete_account() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = (select auth.uid()) $$;
revoke all on function public.cinelista_delete_account() from public, anon;
grant execute on function public.cinelista_delete_account() to authenticated;
