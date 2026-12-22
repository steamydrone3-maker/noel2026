-- ===== Livres et membres =====
create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Notre Histoire',
  invite_code text unique not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.book_members (
  book_id uuid references public.books(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now(),
  primary key (book_id, user_id)
);

-- ===== Réponses =====
-- slot = 'shared' pour une réponse commune, sinon l'uuid de l'auteur (texte)
create table public.entries (
  book_id uuid references public.books(id) on delete cascade,
  page_id text not null,
  slot text not null,
  data jsonb not null default '{}'::jsonb,
  sealed boolean not null default false,   -- pages "Pour toi" : validées
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (book_id, page_id, slot)
);

-- ===== Fonctions utilitaires =====
create or replace function public.is_member(b uuid)
returns boolean language sql security definer stable as $$
  select exists (select 1 from public.book_members
                 where book_id = b and user_id = auth.uid());
$$;

create or replace function public.create_book(p_name text)
returns uuid language plpgsql security definer as $$
declare b uuid; code text;
begin
  if exists (select 1 from public.book_members where user_id = auth.uid()) then
    raise exception 'Tu as déjà un livre';
  end if;
  code := 'MIEL-' || upper(substr(md5(random()::text), 1, 4));
  insert into public.books(invite_code, created_by) values (code, auth.uid()) returning id into b;
  insert into public.book_members(book_id, user_id, display_name) values (b, auth.uid(), p_name);
  return b;
end $$;

create or replace function public.join_book(p_code text, p_name text)
returns uuid language plpgsql security definer as $$
declare b uuid; n int;
begin
  select id into b from public.books where invite_code = upper(trim(p_code));
  if b is null then raise exception 'Code introuvable'; end if;
  select count(*) into n from public.book_members where book_id = b;
  if n >= 2 then raise exception 'Ce livre a déjà deux auteurs'; end if;
  insert into public.book_members(book_id, user_id, display_name)
  values (b, auth.uid(), p_name) on conflict do nothing;
  return b;
end $$;

-- ===== Sécurité (RLS) =====
alter table public.books enable row level security;
alter table public.book_members enable row level security;
alter table public.entries enable row level security;

create policy "voir son livre" on public.books for select using (public.is_member(id));
create policy "voir les membres" on public.book_members for select using (public.is_member(book_id));
create policy "lire les réponses" on public.entries for select using (public.is_member(book_id));
create policy "écrire réponses" on public.entries for insert
  with check (public.is_member(book_id) and (slot = 'shared' or slot = auth.uid()::text));
create policy "modifier réponses" on public.entries for update
  using (public.is_member(book_id) and (slot = 'shared' or slot = auth.uid()::text));

-- ===== Temps réel =====
alter publication supabase_realtime add table public.entries;

-- ===== Photos (bucket privé "photos", chemin = {book_id}/{fichier}) =====
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
on conflict do nothing;

create policy "photos lecture" on storage.objects for select
  using (bucket_id = 'photos' and public.is_member((storage.foldername(name))[1]::uuid));
create policy "photos ajout" on storage.objects for insert
  with check (bucket_id = 'photos' and public.is_member((storage.foldername(name))[1]::uuid));
create policy "photos suppression" on storage.objects for delete
  using (bucket_id = 'photos' and public.is_member((storage.foldername(name))[1]::uuid));
