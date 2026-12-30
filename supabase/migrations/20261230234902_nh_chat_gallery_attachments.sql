-- Reuse the existing private, quota-controlled gallery for chat attachments.
create unique index if not exists nh_story_photos_story_id_idx on public.story_photos(story_id,id);
alter table public.chat_messages add column if not exists photo_id uuid;
alter table public.chat_messages add constraint nh_chat_photo_same_story foreign key(story_id,photo_id) references public.story_photos(story_id,id) on delete set null (photo_id);

