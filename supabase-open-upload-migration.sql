-- Run this if you already ran the earlier authenticated-upload setup.
alter table public.discoveries alter column user_id drop not null;
alter table public.discoveries alter column approved set default true;

drop policy if exists "Public can view approved discoveries" on public.discoveries;
drop policy if exists "Members can submit discoveries" on public.discoveries;
drop policy if exists "Members can upload discovery images" on storage.objects;

create policy "Public can view discoveries" on public.discoveries for select using (approved = true);
create policy "Anyone can submit discoveries" on public.discoveries for insert to anon
with check (approved = true and user_id is null);
create policy "Anyone can upload discovery images" on storage.objects for insert to anon
with check (bucket_id = 'discoveries' and (storage.foldername(name))[1] = 'public');
