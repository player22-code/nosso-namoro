-- Private, additive media support for Nossa História. No existing messages are changed.
begin;
alter table public.chat_messages
  add column if not exists media_kind text,
  add column if not exists media_path text,
  add column if not exists media_mime text,
  add column if not exists media_duration_ms integer,
  add column if not exists media_viewed_at timestamptz;

alter table public.chat_messages add constraint nh_chat_media_shape check ((
  (media_kind is null and media_path is null and media_mime is null and media_duration_ms is null and media_viewed_at is null)
  or (media_kind = 'audio' and photo_id is null
    and media_path = story_id::text || '/' || sender_id::text || '/' || id::text
    and media_mime in ('audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav')
    and media_duration_ms between 1 and 300000 and media_viewed_at is null)
  or (media_kind = 'image' and photo_id is null
    and media_path = story_id::text || '/' || sender_id::text || '/' || id::text
    and media_mime = 'image/jpeg' and media_duration_ms is null and media_viewed_at is null)
  or (media_kind = 'image_once' and photo_id is null
    and media_path is null and media_mime = 'image/jpeg' and media_duration_ms is null)
) is true);
create index if not exists nh_chat_media_path_idx on public.chat_messages(media_path) where media_path is not null;

-- Only the server's atomic one-time RPC may create or mark a one-time image.
alter policy chat_messages_insert on public.chat_messages to authenticated with check (
  sender_id = (select auth.uid()) and media_kind is distinct from 'image_once'
  and media_viewed_at is null and exists (
    select 1 from public.story_members sm
    where sm.story_id = chat_messages.story_id and sm.user_id = (select auth.uid())
  )
);
revoke update,delete,truncate,trigger on public.chat_messages from authenticated,anon;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('nh-chat-media','nh-chat-media',false,10485760,
  array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','image/jpeg'])
on conflict (id) do nothing;

create policy "nh_chat_media_upload_own" on storage.objects for insert to authenticated with check (
  bucket_id='nh-chat-media'
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$'
  and split_part(name,'/',2)=(select auth.uid())::text
  and exists (select 1 from public.story_members sm
    where sm.story_id::text=split_part(name,'/',1) and sm.user_id=(select auth.uid()))
);
create policy "nh_chat_media_read_member" on storage.objects for select to authenticated using (
  bucket_id='nh-chat-media' and (
    (split_part(name,'/',2)=(select auth.uid())::text and exists (
      select 1 from public.story_members sm where sm.story_id::text=split_part(name,'/',1) and sm.user_id=(select auth.uid())))
    or exists (select 1 from public.chat_messages m join public.story_members sm on sm.story_id=m.story_id
      where m.media_path=objects.name and m.media_kind in ('image','audio') and sm.user_id=(select auth.uid()))
  )
);
-- Allow cleanup of abandoned uploads only; never delete a sent message's media.
create policy "nh_chat_media_remove_unsent" on storage.objects for delete to authenticated using (
  bucket_id='nh-chat-media' and split_part(name,'/',2)=(select auth.uid())::text
  and exists (select 1 from public.story_members sm where sm.story_id::text=split_part(name,'/',1) and sm.user_id=(select auth.uid()))
  and not exists (select 1 from public.chat_messages m where m.media_path=objects.name)
);

-- One-time files are not stored in a bucket or a realtime-visible table.
-- A single atomic delete returns bytes to the authorized recipient exactly once.
create schema if not exists nh_chat_private;
revoke all on schema nh_chat_private from public,anon,authenticated;
grant usage on schema nh_chat_private to authenticated;
create table nh_chat_private.once_payloads (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  image_data bytea not null check (octet_length(image_data) between 3 and 1572864)
);
alter table nh_chat_private.once_payloads enable row level security;
revoke all on nh_chat_private.once_payloads from public,anon,authenticated;

create function nh_chat_private.send_once(p_story uuid,p_id uuid,p_image text,p_reply uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  bytes bytea;
  m public.chat_messages%rowtype;
begin
  if me is null or not exists (
    select 1 from public.story_members where story_id=p_story and user_id=me
  ) then raise exception 'Conversa indisponível' using errcode='42501'; end if;
  -- Idempotent retry: never restore a viewed image.
  select * into m from public.chat_messages where id=p_id;
  if found then
    if m.sender_id=me and m.story_id=p_story and m.media_kind='image_once' then return to_jsonb(m); end if;
    raise exception 'Mensagem indisponível' using errcode='42501';
  end if;
  if p_image is null or length(p_image)>2097152 then raise exception 'Imagem muito grande' using errcode='22023'; end if;
  bytes := decode(p_image,'base64');
  if octet_length(bytes) not between 3 and 1572864 or substring(bytes from 1 for 2)<>decode('ffd8','hex')
    then raise exception 'Imagem JPEG inválida' using errcode='22023'; end if;
  insert into public.chat_messages(id,story_id,sender_id,content,reply_to,media_kind,media_mime)
    values (p_id,p_story,me,'Foto de visualização única',p_reply,'image_once','image/jpeg')
    on conflict (id) do nothing returning * into m;
  if not found then
    select * into m from public.chat_messages where id=p_id;
    if m.sender_id=me and m.story_id=p_story and m.media_kind='image_once' then return to_jsonb(m); end if;
    raise exception 'Mensagem indisponível' using errcode='42501';
  end if;
  insert into nh_chat_private.once_payloads(message_id,image_data) values (p_id,bytes);
  return to_jsonb(m);
end $$;

create function nh_chat_private.open_once(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  bytes bytea;
  viewed timestamptz := clock_timestamp();
begin
  if me is null then return null; end if;
  delete from nh_chat_private.once_payloads payload
  using public.chat_messages m
  where payload.message_id=p_id and m.id=p_id
    and m.media_kind='image_once' and m.sender_id<>me and m.media_viewed_at is null
    and exists (select 1 from public.story_members sm where sm.story_id=m.story_id and sm.user_id=me)
  returning payload.image_data into bytes;
  if not found then return null; end if;
  update public.chat_messages set media_viewed_at=viewed where id=p_id;
  return jsonb_build_object('data',encode(bytes,'base64'),'mime','image/jpeg','opened_at',viewed);
end $$;

-- Only invoker wrappers are in the exposed API schema. Explicit authenticated
-- grants; privileged procedures validate auth.uid and conversation membership.
revoke all on function nh_chat_private.send_once(uuid,uuid,text,uuid), nh_chat_private.open_once(uuid) from public,anon,authenticated;
grant execute on function nh_chat_private.send_once(uuid,uuid,text,uuid), nh_chat_private.open_once(uuid) to authenticated;
create function public.nh_send_chat_once(p_story uuid,p_id uuid,p_image text,p_reply uuid default null)
returns jsonb language sql security invoker set search_path='' as $$select nh_chat_private.send_once(p_story,p_id,p_image,p_reply)$$;
create function public.nh_open_chat_once(p_id uuid)
returns jsonb language sql security invoker set search_path='' as $$select nh_chat_private.open_once(p_id)$$;
revoke all on function public.nh_send_chat_once(uuid,uuid,text,uuid),public.nh_open_chat_once(uuid) from public,anon,authenticated;
grant execute on function public.nh_send_chat_once(uuid,uuid,text,uuid),public.nh_open_chat_once(uuid) to authenticated;
commit;
