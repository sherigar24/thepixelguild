-- Run this in Supabase Dashboard > SQL Editor.
create table if not exists public.features (
  id uuid primary key default gen_random_uuid(),
  title text,
  slug text unique,
  excerpt text,
  appreciation text,
  category text,
  photographer_name text,
  photographer_country text,
  photographer_bio text,
  photographer_website text,
  photographer_instagram text,
  image_path text,
  image_alt text,
  image_credit text,
  permission_note text,
  published_at timestamptz,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.features enable row level security;
drop policy if exists "Public can read published features" on public.features;
create policy "Public can read published features" on public.features for select to anon, authenticated using (is_published = true);
drop policy if exists "Authenticated admins can read all features" on public.features;
create policy "Authenticated admins can read all features" on public.features for select to authenticated using (true);
drop policy if exists "Authenticated admins can insert features" on public.features;
create policy "Authenticated admins can insert features" on public.features for insert to authenticated with check (true);
drop policy if exists "Authenticated admins can update features" on public.features;
create policy "Authenticated admins can update features" on public.features for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated admins can delete features" on public.features;
create policy "Authenticated admins can delete features" on public.features for delete to authenticated using (true);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('photography','photography',true,10485760,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public=true;
drop policy if exists "Public can view photography" on storage.objects;
create policy "Public can view photography" on storage.objects for select to anon,authenticated using (bucket_id='photography');
drop policy if exists "Authenticated admins can upload photography" on storage.objects;
create policy "Authenticated admins can upload photography" on storage.objects for insert to authenticated with check (bucket_id='photography');
drop policy if exists "Authenticated admins can update photography" on storage.objects;
create policy "Authenticated admins can update photography" on storage.objects for update to authenticated using (bucket_id='photography') with check (bucket_id='photography');
drop policy if exists "Authenticated admins can delete photography" on storage.objects;
create policy "Authenticated admins can delete photography" on storage.objects for delete to authenticated using (bucket_id='photography');
