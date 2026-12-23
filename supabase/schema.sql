-- =====================================================================
-- supabase/schema.sql  –  Notre Histoire
-- Version relançable : tu peux l'exécuter plusieurs fois sans erreur.
--
-- ÉTAPE 1 – VS Code
--   Ouvre supabase/schema.sql, Ctrl+A, colle tout ce fichier, Ctrl+S.
--
-- ÉTAPE 2 – Supabase (OBLIGATOIRE, le push ne modifie pas la base)
--   supabase.com > ton projet > SQL Editor > New query
--   Colle tout ce fichier > Run  →  "Success. No rows returned"
--
-- ÉTAPE 3 – Push (PowerShell)
--   cd C:\Users\angue\notre-histoire
--   git add supabase/schema.sql
--   git commit -m "Schema Supabase relançable et sécurisé"
--   git push
--
--   Si le push est refusé ("rejected" / "fetch first"), ne force rien :
--   colle-moi le message.
-- =====================================================================


-- ===== Livres et membres =====
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Notre Histoire',
  invite_code text unique not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.book_members (
  book_id uuid references public.books(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now(),
  primary key (book_id, user_id)
);

-- ===== Réponses =====
-- slot = 'shared' pour une réponse commune, sinon l'uuid de l'auteur (texte)
create table if not exists public.entries (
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
-- "set search_path = public" : recommandé par Supabase pour les fonctions
-- security definer (évite qu'on détourne une table par son nom).

create or replace function public.is_member(b uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.book_members
    where book_id = b and user_id = auth.uid()
  );
$$;

create or replace function public.create_book(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  b uuid;
  code text;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise';
  end if;

  if exists (select 1 from public.book_members where user_id = auth.uid()) then
    raise exception 'Tu as déjà un livre';
  end if;

  -- Génère un code unique (réessaie en cas de doublon)
  loop
    code := 'MIEL-' || upper(substr(md5(random()::text), 1, 4));
    exit when not exists (select 1 from public.books where invite_code = code);
  end loop;

  insert into public.books(invite_code, created_by)
  values (code, auth.uid())
  returning id into b;

  insert into public.book_members(book_id, user_id, display_name)
  values (b, auth.uid(), trim(p_name));

  return b;
end
$$;

create or replace function public.join_book(p_code text, p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  b uuid;
  n int;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise';
  end if;

  select id into b from public.books where invite_code = upper(trim(p_code));
  if b is null then
    raise exception 'Code introuvable';
  end if;

  -- Déjà membre de ce livre : on renvoie simplement le livre
  if exists (select 1 from public.book_members where book_id = b and user_id = auth.uid()) then
    return b;
  end if;

  -- Déjà membre d'un AUTRE livre
  if exists (select 1 from public.book_members where user_id = auth.uid()) then
    raise exception 'Tu as déjà un livre';
  end if;

  select count(*) into n from public.book_members where book_id = b;
  if n >= 2 then
    raise exception 'Ce livre a déjà deux auteurs';
  end if;

  insert into public.book_members(book_id, user_id, display_name)
  values (b, auth.uid(), trim(p_name))
  on conflict do nothing;

  return b;
end
$$;

-- Seuls les utilisateurs connectés peuvent créer ou rejoindre un livre
revoke execute on function public.create_book(text) from anon, public;
revoke execute on function public.join_book(text, text) from anon, public;
grant execute on function public.create_book(text) to authenticated;
grant execute on function public.join_book(text, text) to authenticated;
grant execute on function public.is_member(uuid) to authenticated;

-- Droits sur les tables : sans eux, "permission denied for table ..."
-- (les règles RLS ci-dessous limitent ensuite chacun à son propre livre)
grant select on table public.books to authenticated;
grant select on table public.book_members to authenticated;
grant select, insert, update on table public.entries to authenticated;


-- ===== Sécurité (RLS) =====
alter table public.books enable row level security;
alter table public.book_members enable row level security;
alter table public.entries enable row level security;

drop policy if exists "voir son livre" on public.books;
create policy "voir son livre" on public.books
  for select to authenticated
  using (public.is_member(id));

drop policy if exists "voir les membres" on public.book_members;
create policy "voir les membres" on public.book_members
  for select to authenticated
  using (public.is_member(book_id));

drop policy if exists "lire les réponses" on public.entries;
create policy "lire les réponses" on public.entries
  for select to authenticated
  using (public.is_member(book_id));

drop policy if exists "écrire réponses" on public.entries;
create policy "écrire réponses" on public.entries
  for insert to authenticated
  with check (
    public.is_member(book_id)
    and (slot = 'shared' or slot = auth.uid()::text)
  );

drop policy if exists "modifier réponses" on public.entries;
create policy "modifier réponses" on public.entries
  for update to authenticated
  using (
    public.is_member(book_id)
    and (slot = 'shared' or slot = auth.uid()::text)
  )
  with check (
    public.is_member(book_id)
    and (slot = 'shared' or slot = auth.uid()::text)
  );


-- ===== Temps réel =====
-- N'ajoute la table que si elle n'est pas déjà dans la publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'entries'
  ) then
    alter publication supabase_realtime add table public.entries;
  end if;
end
$$;


-- ===== Photos (bucket privé "photos", chemin = {book_id}/{fichier}) =====
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "photos lecture" on storage.objects;
create policy "photos lecture" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and public.is_member((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "photos ajout" on storage.objects;
create policy "photos ajout" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and public.is_member((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "photos suppression" on storage.objects;
create policy "photos suppression" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and public.is_member((storage.foldername(name))[1]::uuid)
  );


-- ===== Nettoyage des tests (facultatif) =====
-- Les migrations todos_test / todos_anon_read ont créé une table de test
-- lisible sans connexion. Si tu es sûr qu'elle ne sert à rien,
-- retire les deux tirets devant la ligne suivante avant de lancer :
-- drop table if exists public.todos cascade;


-- ===== Rafraîchir le cache de Supabase =====
-- C'est cette ligne qui fait disparaître l'erreur "schema cache".
notify pgrst, 'reload schema';


-- ===== Vérification (à lancer dans une requête séparée si besoin) =====
-- select proname, pg_get_function_arguments(oid)
-- from pg_proc
-- where proname in ('create_book', 'join_book', 'is_member');