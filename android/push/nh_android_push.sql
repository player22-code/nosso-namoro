create extension if not exists pg_net with schema extensions;
create schema if not exists nh_push_internal;
revoke all on schema nh_push_internal from public, anon, authenticated;
create table if not exists public.nh_push_devices(
 endpoint text primary key check (length(endpoint) <= 1000 and endpoint ~ '^https://fcm[.]googleapis[.]com/(fcm/send|wp)/[A-Za-z0-9_:.~%-]+$'),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}$'),
 auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}$'),
 registered_at timestamptz not null default now()
);
alter table public.nh_push_devices enable row level security;
revoke all on public.nh_push_devices from public, anon, authenticated;
grant select,insert,update,delete on public.nh_push_devices to authenticated;
grant select,delete on public.nh_push_devices to service_role;
create policy nh_push_own_select on public.nh_push_devices for select to authenticated using ((select auth.uid())=user_id);
create policy nh_push_own_insert on public.nh_push_devices for insert to authenticated with check ((select auth.uid())=user_id);
create policy nh_push_own_update on public.nh_push_devices for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy nh_push_own_delete on public.nh_push_devices for delete to authenticated using ((select auth.uid())=user_id);
create index if not exists nh_push_devices_user on public.nh_push_devices(user_id);
create or replace function public.nh_push_config() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_object_agg(name,decrypted_secret) from vault.decrypted_secrets where name in ('nh_push_vapid_public','nh_push_vapid_private','nh_push_webhook_secret')
$$;
revoke all on function public.nh_push_config() from public,anon,authenticated;
grant execute on function public.nh_push_config() to service_role;
create or replace function public.nh_push_targets(p_kind text,p_event uuid)
 returns table(endpoint text,p256dh text,auth_key text,story_id uuid,media_type text)
 language sql stable security definer set search_path='' as $$
 with event as (
 select m.story_id,m.sender_id as sender_id,'message'::text as media_type from public.chat_messages m where p_kind='message' and m.id=p_event and m.created_at>now()-interval '5 minutes'
 union all
 select c.story_id,c.caller_id,c.media_type from public.voz_chamadas c where p_kind='call' and c.id=p_event and c.status='tocando' and c.created_at>now()-interval '1 minute'
 )
 select d.endpoint,d.p256dh,d.auth_key,e.story_id,e.media_type from event e
 join public.story_members sm on sm.story_id=e.story_id and sm.user_id<>e.sender_id
 join public.nh_push_devices d on d.user_id=sm.user_id
 where exists(select 1 from public.story_members sender where sender.story_id=e.story_id and sender.user_id=e.sender_id)
 limit 100
$$;
revoke all on function public.nh_push_targets(text,uuid) from public,anon,authenticated;
grant execute on function public.nh_push_targets(text,uuid) to service_role;
create or replace function nh_push_internal.notify_event() returns trigger language plpgsql security definer set search_path='' as $$
declare secret text; event_kind text;
begin
 if tg_table_name='chat_messages' then event_kind:='message';
 elsif tg_table_name='voz_chamadas' then
  if new.status<>'tocando' then return new; end if;
  event_kind:='call';
 else return new;
 end if;
 select decrypted_secret into secret from vault.decrypted_secrets where name='nh_push_webhook_secret' limit 1;
 if secret is not null then
  perform net.http_post(url:='https://xttqhfaapgimaxfendzr.supabase.co/functions/v1/nh-push-delivery',
   headers:=jsonb_build_object('Content-Type','application/json','x-nh-push-hook',secret),
   body:=jsonb_build_object('kind',event_kind,'id',new.id),timeout_milliseconds:=10000);
 end if;
 return new;
 exception when others then return new;
end; $$;
revoke all on function nh_push_internal.notify_event() from public,anon,authenticated;
drop trigger if exists nh_push_message on public.chat_messages;
create trigger nh_push_message after insert on public.chat_messages for each row execute function nh_push_internal.notify_event();
drop trigger if exists nh_push_call on public.voz_chamadas;
create trigger nh_push_call after insert on public.voz_chamadas for each row execute function nh_push_internal.notify_event();