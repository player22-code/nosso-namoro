-- Separate, short-lived signaling for screen sharing. No screen frames are stored.
create schema if not exists nh_screen;
revoke all on schema nh_screen from public, anon, authenticated;
create table if not exists nh_screen.sessions (
 id uuid primary key,
 call_id uuid not null references public.voz_chamadas(id) on delete cascade,
 owner_id uuid not null,
 source text not null check(source in ('web','android')),
 token_hash bytea,
 offer jsonb,
 answer jsonb,
 claimed_at timestamptz,
 created_at timestamptz not null default now(),
 lease_until timestamptz not null default now()+interval '2 minutes',
 closed_at timestamptz
);
alter table nh_screen.sessions enable row level security;
revoke all on nh_screen.sessions from public, anon, authenticated;
create index if not exists nh_screen_sessions_call_idx on nh_screen.sessions(call_id);
create index if not exists nh_screen_sessions_created_idx on nh_screen.sessions(created_at);
-- Only the scoped API uses these private helpers; never expose the table or token hashes.
create or replace function nh_screen.valid_sdp(p jsonb, kind text) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(p)='object' and p->>'type'=kind
   and length(p->>'sdp') between 20 and 150000 and (p->>'sdp') like 'v=0%',false)
$$;
create or replace function nh_screen.web(p_action text,p_call uuid,p_share uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); story uuid; session_row nh_screen.sessions%rowtype; src text; hash text;
begin
 if actor is null then raise exception 'Login necessário' using errcode='42501'; end if;
 select c.story_id into story from public.voz_chamadas c
 where c.id=p_call and c.status='ativa' and exists(select 1 from public.story_members m where m.story_id=c.story_id and m.user_id=actor);
 if story is null then
   if p_action='list' then return '[]'::jsonb; end if;
   raise exception 'Ligação indisponível' using errcode='42501';
 end if;
 if p_action='list' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'owner_id',s.owner_id,'source',s.source,'offer',s.offer,'answer',s.answer,'claimed',s.claimed_at is not null) order by s.created_at desc)
    from nh_screen.sessions s where s.call_id=p_call and s.closed_at is null and s.lease_until>now()
    and s.created_at>now()-interval '4 hours'
    and exists(select 1 from public.story_members m where m.story_id=story and m.user_id=s.owner_id)
    and (s.owner_id=actor or s.offer is not null)), '[]'::jsonb);
 end if;
 if p_action='create' then
   src:=p_data->>'source'; hash:=p_data->>'token_hash';
   if p_share is null or src is null or src not in ('web','android') or (src='android' and (hash is null or hash !~ '^[0-9a-f]{64}$')) then raise exception 'Compartilhamento inválido'; end if;
   -- Serialize new shares from both participants within the same call.
   perform 1 from public.voz_chamadas c where c.id=p_call for update;
   update nh_screen.sessions s set closed_at=now(),offer=null,answer=null,token_hash=null where s.call_id=p_call and s.owner_id=actor and s.closed_at is null;
   delete from nh_screen.sessions s where s.created_at<now()-interval '1 day';
   insert into nh_screen.sessions(id,call_id,owner_id,source,token_hash) values(p_share,p_call,actor,src,case when src='android' then decode(hash,'hex') else null end);
   return jsonb_build_object('id',p_share);
 end if;
 select * into session_row from nh_screen.sessions s where s.id=p_share and s.call_id=p_call and s.closed_at is null and s.lease_until>now() and s.created_at>now()-interval '4 hours' for update;
 if not found then raise exception 'Compartilhamento encerrado'; end if;
 if p_action='answer' then
   if session_row.owner_id=actor or session_row.offer is null or session_row.answer is not null or not nh_screen.valid_sdp(p_data,'answer') then raise exception 'Resposta inválida' using errcode='42501'; end if;
   update nh_screen.sessions set answer=p_data where id=p_share;
 elsif p_action='stop' and session_row.owner_id=actor then
   update nh_screen.sessions set closed_at=now(),offer=null,answer=null,token_hash=null where id=p_share;
 elsif session_row.owner_id=actor and session_row.source='web' and p_action in ('offer','renew') then
   if p_action='offer' then
     if session_row.offer is not null or not nh_screen.valid_sdp(p_data,'offer') then raise exception 'Oferta inválida'; end if;
     update nh_screen.sessions set offer=p_data,lease_until=now()+interval '60 seconds' where id=p_share;
   else update nh_screen.sessions set lease_until=now()+interval '60 seconds' where id=p_share;
   end if;
 else raise exception 'Ação não autorizada' using errcode='42501';
 end if;
 return jsonb_build_object('ok',true);
end $$;
create or replace function nh_screen.native(p_action text,p_share uuid,p_token text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare session_row nh_screen.sessions%rowtype;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return '{"active":false}'::jsonb; end if;
 -- Token is random 256-bit, stored only as SHA-256, and grants only one specific screen session.
 select s.* into session_row from nh_screen.sessions s join public.voz_chamadas c on c.id=s.call_id
 where s.id=p_share and s.source='android' and s.token_hash=extensions.digest(convert_to(p_token,'UTF8'),'sha256')
 and s.closed_at is null and s.lease_until>now() and s.created_at>now()-interval '4 hours' and c.status='ativa'
 and exists(select 1 from public.story_members m where m.story_id=c.story_id and m.user_id=s.owner_id)
 for update of s;
 if not found then return '{"active":false}'::jsonb; end if;
 if p_action='check' and session_row.claimed_at is null then return '{"active":true}'::jsonb;
 elsif p_action='claim' and session_row.claimed_at is null then
   update nh_screen.sessions set claimed_at=now(),lease_until=now()+interval '60 seconds' where id=p_share;
 elsif p_action='offer' and session_row.claimed_at is not null and session_row.offer is null and nh_screen.valid_sdp(p_data,'offer') then
   update nh_screen.sessions set offer=p_data,lease_until=now()+interval '60 seconds' where id=p_share;
 elsif p_action='poll' and session_row.claimed_at is not null then
   update nh_screen.sessions set lease_until=now()+interval '60 seconds' where id=p_share;
 elsif p_action='stop' then
   update nh_screen.sessions set closed_at=now(),offer=null,answer=null,token_hash=null where id=p_share;
   return '{"active":false}'::jsonb;
 else return '{"active":false}'::jsonb;
 end if;
 return jsonb_build_object('active',true,'answer',session_row.answer);
end $$;
-- Public wrappers are invoker functions; private functions have explicit authorization above.
create or replace function public.nh_screen_web(p_action text,p_call uuid,p_share uuid default null,p_data jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$ select nh_screen.web(p_action,p_call,p_share,p_data) $$;
create or replace function public.nh_screen_native(p_action text,p_share uuid,p_token text,p_data jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$ select nh_screen.native(p_action,p_share,p_token,p_data) $$;
revoke all on function nh_screen.valid_sdp(jsonb,text),nh_screen.web(text,uuid,uuid,jsonb),nh_screen.native(text,uuid,text,jsonb),
 public.nh_screen_web(text,uuid,uuid,jsonb),public.nh_screen_native(text,uuid,text,jsonb) from public,anon,authenticated;
grant usage on schema nh_screen to anon,authenticated;
grant execute on function nh_screen.web(text,uuid,uuid,jsonb), public.nh_screen_web(text,uuid,uuid,jsonb) to authenticated;
grant execute on function nh_screen.native(text,uuid,text,jsonb), public.nh_screen_native(text,uuid,text,jsonb) to anon;
create or replace function nh_screen.on_call_end() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status<>'ativa' and old.status='ativa' then
  update nh_screen.sessions set closed_at=now(),offer=null,answer=null,token_hash=null where call_id=new.id and closed_at is null;
 end if;
 return new;
end $$;
revoke all on function nh_screen.on_call_end() from public,anon,authenticated;
drop trigger if exists nh_screen_on_call_end on public.voz_chamadas;
create trigger nh_screen_on_call_end after update of status on public.voz_chamadas for each row execute function nh_screen.on_call_end();
