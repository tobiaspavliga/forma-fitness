-- ============================================================
-- FORMA – nastavenie projektu Supabase (spusti raz: Supabase → SQL Editor → New query → vlož → Run)
-- 1) úložisko profilových fotiek „avatars“ (verejne čitateľné, zapisovať môže len majiteľ do svojho priečinka)
-- 2) funkcia zmaz_ucet() – prihlásený používateľ si ňou zmaže vlastný účet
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
