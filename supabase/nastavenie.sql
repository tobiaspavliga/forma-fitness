-- ============================================================
-- NEXUS – nastavenie projektu Supabase (spusti raz: Supabase → SQL Editor → New query → vlož → Run)
-- 1) úložisko profilových fotiek „avatars“ (verejne čitateľné, zapisovať môže len majiteľ do svojho priečinka)
-- 2) funkcia zmaz_ucet() – prihlásený používateľ si ňou zmaže vlastný účet
-- 3) tabuľka pouzivatelia – všetci zaregistrovaní používatelia a VŠETKY ich údaje z appky
--    (tréningy, strava, voda, váha, suplementy, splity, nastavenia…) – stĺpec data
-- Skript sa dá spustiť aj opakovane.
-- ============================================================

-- 1) úložisko profiloviek: max. 2 MB, len obrázky
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- pravidlá: súbor avatars/<id používateľa>/… smie nahrať, zmeniť a zmazať len ten používateľ
drop policy if exists "avatars: citanie" on storage.objects;
drop policy if exists "avatars: nahratie vlastnej" on storage.objects;
drop policy if exists "avatars: zmena vlastnej" on storage.objects;
drop policy if exists "avatars: zmazanie vlastnej" on storage.objects;

create policy "avatars: citanie" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatars: nahratie vlastnej" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: zmena vlastnej" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: zmazanie vlastnej" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2) zmazanie vlastného účtu (beží s právami vlastníka databázy, ale zmaže LEN volajúceho – auth.uid())
create or replace function public.zmaz_ucet()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Nie si prihlásený';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.zmaz_ucet() from public, anon;
grant execute on function public.zmaz_ucet() to authenticated;

-- 3) POUŽÍVATELIA: jeden riadok = jeden účet (e-mail, Google, Facebook…)
--    data = celý stav appky (to isté, čo appka ukladá v telefóne) – posiela ho src/cloud.js po každej zmene
--    Zmazaním účtu (auth.users) sa riadok zmaže sám (on delete cascade).
create table if not exists public.pouzivatelia (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  prezyvka    text,
  meno        text,
  prihlasenie text,                       -- email | google | facebook
  data        jsonb,                      -- tréningy, strava, nastavenia… (null = ešte nič neuložil)
  vytvorene   timestamptz not null default now(),
  upravene    timestamptz not null default now()
);

-- pravidlá (RLS): každý vidí a mení LEN svoj riadok; cudzie údaje appka nikdy nedostane
alter table public.pouzivatelia enable row level security;
drop policy if exists "pouzivatelia: citanie vlastnych" on public.pouzivatelia;
drop policy if exists "pouzivatelia: zapis vlastnych" on public.pouzivatelia;
drop policy if exists "pouzivatelia: zmena vlastnych" on public.pouzivatelia;
create policy "pouzivatelia: citanie vlastnych" on public.pouzivatelia for select to authenticated using (id = auth.uid());
create policy "pouzivatelia: zapis vlastnych" on public.pouzivatelia for insert to authenticated with check (id = auth.uid());
create policy "pouzivatelia: zmena vlastnych" on public.pouzivatelia for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.pouzivatelia from anon;
grant select, insert, update on public.pouzivatelia to authenticated;

-- nový účet (registrácia e-mailom aj prvé prihlásenie cez Google/Facebook) → hneď riadok v tabuľke
create or replace function public.novy_pouzivatel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.pouzivatelia (id, email, meno, prezyvka, prihlasenie)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
          new.raw_user_meta_data ->> 'user',
          coalesce(new.raw_app_meta_data ->> 'provider', 'email'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists novy_pouzivatel on auth.users;
create trigger novy_pouzivatel after insert on auth.users
  for each row execute function public.novy_pouzivatel();

-- účty, ktoré vznikli ešte pred touto tabuľkou
insert into public.pouzivatelia (id, email, meno, prezyvka, prihlasenie, vytvorene)
select id, email, coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'), raw_user_meta_data ->> 'user',
       coalesce(raw_app_meta_data ->> 'provider', 'email'), created_at
from auth.users
on conflict (id) do nothing;

-- ============================================================
-- Údaje servera (Gym sociál: profily, príspevky, správy) – bezplatný Render nemá trvalý disk,
-- preto ich server (server/trvale.js) ukladá sem. Riadok = kľúč („social:users“, „social:dm“,
-- „social:p:<id príspevku>“) + JSON. Číta a zapisuje LEN server s tajným kľúčom (secret / service_role);
-- RLS je zapnuté bez pravidiel, takže appka s verejným kľúčom do tabuľky nevidí.
-- ============================================================
create table if not exists public.server_data (
  k   text primary key,
  v   jsonb not null,
  upd timestamptz not null default now()
);
alter table public.server_data enable row level security;
