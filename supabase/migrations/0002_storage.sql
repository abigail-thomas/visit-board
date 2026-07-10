-- Public bucket for place photos. Public read (so <img> public URLs work);
-- writes restricted to authenticated users.

insert into storage.buckets (id, name, public)
values ('place-photos', 'place-photos', true)
on conflict (id) do nothing;

create policy "public read place photos"
  on storage.objects for select
  using (bucket_id = 'place-photos');

create policy "authenticated upload place photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'place-photos');

create policy "owner updates place photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'place-photos' and owner = auth.uid());

create policy "owner deletes place photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'place-photos' and owner = auth.uid());
