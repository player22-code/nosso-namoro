-- Single small private profile photo per account. No change to connection codes,
-- existing profile data, chat messages, or original memories.
begin;
create table public.nh_profile_photos (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  photo_b64 text,
  constraint nh_profile_photo_jpeg check (
    photo_b64 is null or (
      octet_length(photo_b64) between 8 and 96000
      and length(photo_b64) % 4 = 0
      and photo_b64 ~ '^/9j/[A-Za-z0-9+/]+={0,2}$'
    )
  )
);
alter table public.nh_profile_photos enable row level security;
revoke all on public.nh_profile_photos from public, anon, authenticated;
grant select, insert, update on public.nh_profile_photos to authenticated;
-- The existing minhas_historias() authenticates via auth.uid() and returns only
-- the requesting user's established partners, not pending connection requests.
create policy nh_profile_photos_read on public.nh_profile_photos
  for select to authenticated using (
    user_id = (select auth.uid())
    or user_id in (select parceiro_id from public.minhas_historias())
  );
create policy nh_profile_photos_insert on public.nh_profile_photos
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy nh_profile_photos_update on public.nh_profile_photos
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
alter publication supabase_realtime add table public.nh_profile_photos;
commit;
