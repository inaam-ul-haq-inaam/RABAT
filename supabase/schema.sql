/**
 * RABAT HALL — Supabase schema
 * ----------------------------------------------------------------------------
 * Run ONCE in: Supabase Dashboard ▸ SQL Editor ▸ New query ▸ paste ▸ Run
 *
 * Contains:
 *   1. reviews        — live guest reviews (public submit → auto-approved)
 *   2. gallery_images — foundation for the future gallery admin panel
 *   3. storage bucket — where the admin panel will upload gallery images
 *   4. privileges     — table grants for anon / authenticated
 *   5. admin panel    — auto-approve + logged-in read/delete for /admin
 *
 * After running: Dashboard ▸ Settings ▸ API ▸ copy Project URL + anon key
 * into Vercel env vars (see supabase/README.md).
 */


-- ============================================================================
-- 1. REVIEWS
-- ============================================================================
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name       text not null check (char_length(btrim(name)) between 2 and 80),
  event      text not null default 'GUEST REVIEW',
  date       text not null default 'Recent',
  rating     int  not null default 5 check (rating between 1 and 5),
  message    text not null check (char_length(btrim(message)) between 10 and 1200),
  status     text not null default 'approved'
             check (status in ('pending', 'approved', 'rejected'))
);

create index if not exists reviews_status_created_idx
  on public.reviews (status, created_at desc);

alter table public.reviews enable row level security;

-- Everyone (anon key) sees ONLY approved reviews.
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews
  for select using (status = 'approved');

-- Anyone can submit, and new reviews are auto-approved (live at once).
-- There is no public UPDATE/DELETE policy, so a visitor can never touch
-- existing rows or hide a review. Deleting is done in the /admin panel
-- (logged-in) or in the Supabase dashboard.
drop policy if exists "reviews_public_insert" on public.reviews;
create policy "reviews_public_insert" on public.reviews
  for insert to anon with check (status = 'approved');


-- ============================================================================
-- 2. GALLERY IMAGES (foundation for the future admin panel)
--    Public reads published images; only a logged-in admin (Supabase Auth)
--    can insert/update/delete — enforced by RLS, no service key in the site.
-- ============================================================================
create table if not exists public.gallery_images (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  title        text,
  category     text not null default 'gallery',
  storage_path text not null,                 -- path inside the 'gallery' bucket
  display_order int not null default 0,
  is_published boolean not null default true
);

create index if not exists gallery_published_idx
  on public.gallery_images (is_published, display_order);

alter table public.gallery_images enable row level security;

drop policy if exists "gallery_public_read" on public.gallery_images;
create policy "gallery_public_read" on public.gallery_images
  for select using (is_published);

drop policy if exists "gallery_admin_all" on public.gallery_images;
create policy "gallery_admin_all" on public.gallery_images
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');


-- ============================================================================
-- 3. STORAGE — public bucket for gallery images (Phase 2 admin uploads)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

drop policy if exists "gallery_storage_public_read" on storage.objects;
create policy "gallery_storage_public_read" on storage.objects
  for select using (bucket_id = 'gallery');

drop policy if exists "gallery_storage_admin_insert" on storage.objects;
create policy "gallery_storage_admin_insert" on storage.objects
  for insert with check (bucket_id = 'gallery' and auth.role() = 'authenticated');

drop policy if exists "gallery_storage_admin_delete" on storage.objects;
create policy "gallery_storage_admin_delete" on storage.objects
  for delete using (bucket_id = 'gallery' and auth.role() = 'authenticated');


-- ============================================================================
-- 4. PRIVILEGES (required)
--    RLS policies alone are not enough: the anon / authenticated roles also
--    need table GRANTs, otherwise every request fails with
--    401 "permission denied for table reviews".
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- Visitors: read approved reviews (RLS filters) and add pending ones.
grant select, insert on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;

-- Visitors: read published gallery images; admin (logged in) can manage.
grant select on public.gallery_images to anon;
grant select, insert, update, delete on public.gallery_images to authenticated;


-- ============================================================================
-- 5. ADMIN PANEL (/admin) — auto-approve + logged-in read/delete
--    Run this part again on a project that was created before the panel.
-- ============================================================================
-- New reviews are live at once, so no manual approval step is needed.
alter table public.reviews alter column status set default 'approved';

drop policy if exists "reviews_public_insert" on public.reviews;
create policy "reviews_public_insert" on public.reviews
  for insert to anon with check (status = 'approved');

-- A logged-in admin (Supabase Auth user) reads every row and may delete.
-- RLS still blocks visitors: they stay on the read-approved policy above.
drop policy if exists "reviews_admin_all" on public.reviews;
create policy "reviews_admin_all" on public.reviews
  for all to authenticated using (true) with check (true);
