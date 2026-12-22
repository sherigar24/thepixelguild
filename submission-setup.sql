-- The Pixel Guild visitor photograph submissions.
-- Run once in Supabase SQL Editor. Does not modify public.features.
create table if not exists public.photo_submissions (
 id uuid primary key default gen_random_uuid(),
 photographer_name text not null,
 email text not null,
 instagram text,
 country text,
 category text not null,
 photo_title text not null,
 story text,
 image_path text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 admin_notes text,
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz
);
alter table public.photo_submissions enable row level security;
grant usage on schema public to anon, authenticated;
grant insert on public.photo_submissions to anon;
grant select,update,delete on public.photo_submissions to authenticated;
drop policy if exists "Visitors can submit photographs" on public.photo_submissions;
create policy "Visitors can submit photographs" on public.photo_submissions for insert to anon with check(status='pending' and admin_notes is null and reviewed_at is null);
drop policy if exists "Admins can view submissions" on public.photo_submissions;
create policy "Admins can view submissions" on public.photo_submissions for select to authenticated using(true);
drop policy if exists "Admins can update submissions" on public.photo_submissions;
create policy "Admins can update submissions" on public.photo_submissions for update to authenticated using(true) with check(true);
drop policy if exists "Admins can delete submissions" on public.photo_submissions;
create policy "Admins can delete submissions" on public.photo_submissions for delete to authenticated using(true);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('photo-submissions','photo-submissions',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Visitors can upload photo submissions" on storage.objects;
create policy "Visitors can upload photo submissions" on storage.objects for insert to anon with check(bucket_id='photo-submissions');
drop policy if exists "Admins can view submitted photographs" on storage.objects;
create policy "Admins can view submitted photographs" on storage.objects for select to authenticated using(bucket_id='photo-submissions');
