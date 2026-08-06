-- Corre isto no Supabase: Dashboard do teu projeto -> SQL Editor -> New query -> cola e corre

create table comments (
  id uuid primary key default gen_random_uuid(),
  movie_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  author text not null check (char_length(author) between 1 and 40),
  body text not null check (char_length(body) between 1 and 500),
  rating integer check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index comments_movie_idx on comments (movie_id, media_type);

-- Row Level Security: qualquer pessoa pode ler e escrever comentários (site público, sem login real no servidor)
alter table comments enable row level security;

create policy "Qualquer pessoa pode ler comentários"
  on comments for select
  using (true);

create policy "Qualquer pessoa pode publicar comentários"
  on comments for insert
  with check (true);

-- Listas partilháveis (botão "Partilhar esta lista" na watchlist)
create table shared_lists (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  author text not null,
  items jsonb not null,
  created_at timestamptz not null default now()
);

alter table shared_lists enable row level security;

create policy "Qualquer pessoa pode ler listas partilhadas"
  on shared_lists for select
  using (true);

create policy "Qualquer pessoa pode criar listas partilhadas"
  on shared_lists for insert
  with check (true);
