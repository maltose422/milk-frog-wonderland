-- Run this once in Supabase SQL Editor.
create table public.discoveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 24),
  description text check (char_length(description) <= 80),
  image_url text not null,
  storage_path text not null,
  approved boolean not null default true,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.discoveries enable row level security;
create policy "Public can view discoveries" on public.discoveries for select using (approved = true);
create policy "Anyone can submit discoveries" on public.discoveries for insert to anon with check (approved = true and user_id is null);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('discoveries', 'discoveries', true, 5242880, array['image/jpeg','image/png','image/webp']);

create policy "Anyone can upload discovery images" on storage.objects for insert to anon
with check (bucket_id = 'discoveries' and (storage.foldername(name))[1] = 'public');
create policy "Public can view discovery images" on storage.objects for select using (bucket_id = 'discoveries');
