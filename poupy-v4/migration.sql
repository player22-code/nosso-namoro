-- Additive Poupy Home upgrade. Existing nh_pet_progress rows remain untouched.
create schema if not exists nh_poupy4_private;
revoke all on schema nh_poupy4_private from public, anon;
grant usage on schema nh_poupy4_private to authenticated;
create table if not exists public.nh_poupy4 (
  scope text primary key, story_id uuid, owner_id uuid,
  state jsonb not null, revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  check ((owner_id is null and story_id is not null) or (owner_id is not null and story_id is null))
);
alter table public.nh_poupy4 enable row level security;
revoke all on public.nh_poupy4 from public, anon, authenticated;
grant select on public.nh_poupy4 to authenticated;
create policy nh_poupy4_member_read on public.nh_poupy4 for select to authenticated
using (owner_id = (select auth.uid()) or (owner_id is null and exists
 (select 1 from public.story_members m where m.story_id=nh_poupy4.story_id and m.user_id=(select auth.uid()))));
create index if not exists nh_poupy4_story_idx on public.nh_poupy4(story_id);
create table if not exists nh_poupy4_private.receipts (
 scope text not null references public.nh_poupy4(scope) on delete cascade,
 actor uuid not null, nonce uuid not null, created_at timestamptz not null default now(),
 primary key(scope, actor, nonce)
);
alter table nh_poupy4_private.receipts enable row level security;
revoke all on nh_poupy4_private.receipts from public, anon, authenticated;
create or replace function nh_poupy4_private.num(s jsonb,k text,d numeric default 0)
returns numeric language sql immutable set search_path='' as $$
 select case when jsonb_typeof(s->k)='number' then (s->>k)::numeric else d end
$$;
create or replace function nh_poupy4_private.clamp(v numeric)
returns numeric language sql immutable set search_path='' as $$ select least(100,greatest(0,v)) $$;
create or replace function nh_poupy4_private.apply(p_story uuid,p_solo boolean,p_action text,p_value text,p_nonce uuid,p_extra jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid := auth.uid();
 k text; r public.nh_poupy4%rowtype; s jsonb; old jsonb; n numeric; h numeric; t bigint;
 daykey text; weekkey text; actor text; label text; msg text := ''; reward integer := 0; exp integer := 0;
 price integer; count_item integer; item_kind text; item_room text; xp numeric; lv integer; a jsonb; ticket jsonb;
 score integer; elapsed numeric; x numeric; y numeric; pending boolean := false;
begin
 if u is null or p_solo is null or p_action is null or p_nonce is null then raise exception 'Sessão inválida'; end if;
 if not p_solo and (p_story is null or not exists(select 1 from public.story_members where story_id=p_story and user_id=u)) then raise exception 'Sem acesso a esta história'; end if;
 k := case when p_solo then 'solo:'||u::text else 'story:'||p_story::text end;
 actor := u::text;
 t := floor(extract(epoch from clock_timestamp())*1000)::bigint;
 daykey := to_char(clock_timestamp() at time zone 'America/Sao_Paulo','YYYY-MM-DD');
 weekkey := to_char(clock_timestamp() at time zone 'America/Sao_Paulo','IYYY-IW');
 select * into r from public.nh_poupy4 where scope=k for update;
 if not found then
   -- Prefer the most advanced saved individual pet, without mutating either original.
   select state into old from public.nh_pet_progress q
   where ((p_solo and q.user_id=u and (p_story is null or q.story_id=p_story))
       or (not p_solo and q.story_id=p_story and exists(select 1 from public.story_members m where m.story_id=p_story and m.user_id=q.user_id)))
   order by nh_poupy4_private.num(q.state,'level',1) desc, nh_poupy4_private.num(q.state,'xp') desc, q.updated_at desc limit 1;
   old:=coalesce(old,'{}'::jsonb);
   s:=jsonb_build_object('name',coalesce(nullif(left(old->>'name',24),''),'Poupy'),
     'hunger',nh_poupy4_private.clamp(nh_poupy4_private.num(old,'hunger',85)),
     'clean',nh_poupy4_private.clamp(nh_poupy4_private.num(old,'clean',85)),
     'happy',nh_poupy4_private.clamp(nh_poupy4_private.num(old,'happy',85)),
     'energy',nh_poupy4_private.clamp(nh_poupy4_private.num(old,'energy',85)),
     'level',least(10000,greatest(1,floor(nh_poupy4_private.num(old,'level',1)))),'xp',least(200000,greatest(0,floor(nh_poupy4_private.num(old,'xp')))),
     'coins',least(1000000,greatest(40,floor(nh_poupy4_private.num(old,'stars',15))+25)),
     'outfit',case when old->>'outfit' in ('bow','cap','glasses','crown','tie') then old->>'outfit' else 'none' end,
     'owned',jsonb_build_array('bow','cap','glasses','crown','tie','bed','table','bath','sofa','plant'),
     'inventory',jsonb_build_object('apple',3,'soup',2,'vitamin',1),
     'decor','{}'::jsonb,'sleeping',false,'sick',false,'time',t,'last',0,'day',daykey,'week',weekkey,
     'daily',0,'weekly',0,'claimed',false,'weeklyClaimed',false,'giftDay','','careTotal',0,'gamesTotal',0,
     'bonds','{}'::jsonb,'activity','[]'::jsonb,'best','{}'::jsonb,'tickets','{}'::jsonb,'coop','{}'::jsonb);
   insert into public.nh_poupy4(scope,story_id,owner_id,state)
   values(k,case when p_solo then null else p_story end,case when p_solo then u else null end,s)
   on conflict(scope) do nothing;
   select * into r from public.nh_poupy4 where scope=k for update;
 end if;
 s:=r.state;
 if p_action<>'sync' and exists(select 1 from nh_poupy4_private.receipts where scope=k and receipts.actor=u and nonce=p_nonce) then
   return to_jsonb(r)||jsonb_build_object('message','Ação já confirmada');
 end if;
 h:=greatest(0,least(72,(t-nh_poupy4_private.num(s,'time',t))/3600000));
 if h>=0.0166667 or p_action<>'sync' then
   s:=s||jsonb_build_object('hunger',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'hunger')-h*4),
    'clean',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'clean')-h*2.5),
    'happy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'happy')-h*2),
    'energy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'energy')+h*(case when s->>'sleeping'='true' then 30 else -3 end)),
    'time',t); pending:=true;
 end if;
 if nh_poupy4_private.num(s,'energy')>=100 or nh_poupy4_private.num(s,'hunger')<10 then s:=s||'{"sleeping":false}'::jsonb; end if;
 if nh_poupy4_private.num(s,'hunger')<10 or nh_poupy4_private.num(s,'clean')<10 then s:=s||'{"sick":true}'::jsonb; end if;
 if s->>'day'<>daykey then s:=s||jsonb_build_object('day',daykey,'daily',0,'claimed',false,'coop','{}'::jsonb); pending:=true; end if;
 if s->>'week'<>weekkey then s:=s||jsonb_build_object('week',weekkey,'weekly',0,'weeklyClaimed',false); pending:=true; end if;
 if p_action='sync' then
   if pending then update public.nh_poupy4 set state=s,revision=revision+1,updated_at=clock_timestamp() where scope=k returning * into r; end if;
   return to_jsonb(r);
 end if;
 if p_action in ('pet','bath','feed','toy','garden','medicine','coop') and t-nh_poupy4_private.num(s,'last')<2000 then raise exception 'Espere um instante antes de cuidar novamente'; end if;
 if p_action in ('pet','bath','feed','toy','garden','coop') and s->>'sleeping'='true' then raise exception 'Acorde o Poupy primeiro'; end if;
 case p_action
 when 'pet' then
   if nh_poupy4_private.num(s,'happy')>=99 then raise exception 'O Poupy já está muito feliz'; end if;
   s:=s||jsonb_build_object('happy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'happy')+10)); exp:=4; msg:='Carinho';
 when 'bath' then
   if nh_poupy4_private.num(s,'clean')>=99 then raise exception 'O Poupy já está limpinho'; end if;
   s:=s||jsonb_build_object('clean',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'clean')+30)); exp:=5; msg:='Banho';
 when 'feed','medicine' then
   if p_action='medicine' and s->>'sick'<>'true' then raise exception 'Não precisa de medicamento agora'; end if;
   if p_action='feed' and nh_poupy4_private.num(s,'hunger')>=99 then raise exception 'O Poupy já está satisfeito'; end if;
   if p_action='medicine' then p_value:='vitamin'; end if;
   n:=case p_value when 'apple' then 18 when 'soup' then 28 when 'cake' then 20 when 'fish' then 35 when 'salad' then 25 when 'vitamin' then 0 else null end;
   if n is null or (p_action='feed' and p_value='vitamin') then raise exception 'Comida inválida'; end if;
   count_item:=nh_poupy4_private.num(s->'inventory',p_value)::int;
   if count_item<1 then raise exception 'Compre este item na loja'; end if;
   s:=jsonb_set(s,array['inventory',p_value],to_jsonb(count_item-1));
   if p_action='medicine' then
     if nh_poupy4_private.num(s,'hunger')<15 or nh_poupy4_private.num(s,'clean')<15 then raise exception 'Alimente e dê banho antes do tratamento'; end if;
     s:=s||'{"sick":false}'::jsonb; exp:=5; msg:='Tratamento';
   else
     s:=s||jsonb_build_object('hunger',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'hunger')+n),'happy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'happy')+4)); exp:=5; msg:='Refeição';
   end if;
 when 'sleep' then
   s:=s||jsonb_build_object('sleeping',not (s->>'sleeping'='true')); msg:=case when s->>'sleeping'='true' then 'Colocou para dormir' else 'Acordou o pet' end;
 when 'toy','garden' then
   if nh_poupy4_private.num(s,'energy')<8 or nh_poupy4_private.num(s,'happy')>=99 then raise exception 'O Poupy precisa descansar ou já está feliz'; end if;
   s:=s||jsonb_build_object('energy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'energy')-5),'happy',nh_poupy4_private.clamp(nh_poupy4_private.num(s,'happy')+14));exp:=5;msg:=case when p_action='toy' then 'Brincadeira' else 'Cuidou do jardim' end;
 when 'buy' then
   select v.cost,v.kind,v.room into price,item_kind,item_room from (values
    ('apple',3,'food',''),('soup',5,'food',''),('cake',6,'food',''),('fish',7,'food',''),('salad',5,'food',''),('vitamin',8,'food',''),
    ('scarf',16,'outfit',''),('flower',16,'outfit',''),('star',25,'outfit',''),
    ('lamp',15,'decor','bedroom'),('rug',18,'decor','living'),('ball',12,'decor','living'),('teddy',18,'decor','bedroom'),('flowers',14,'decor','garden'),('fountain',30,'decor','garden'),('chair',18,'decor','kitchen'),('duck',12,'decor','bathroom')
   ) v(id,cost,kind,room) where v.id=p_value;
   if price is null then raise exception 'Item desconhecido'; end if;
   if item_kind<>'food' and (s->'owned')?p_value then raise exception 'Você já possui este item'; end if;
   if nh_poupy4_private.num(s,'coins')<price then raise exception 'Moedas insuficientes'; end if;
   s:=jsonb_set(s,'{coins}',to_jsonb(nh_poupy4_private.num(s,'coins')-price));
   if item_kind='food' then s:=jsonb_set(s,array['inventory',p_value],to_jsonb(nh_poupy4_private.num(s->'inventory',p_value)+1),true);
   else s:=jsonb_set(s,'{owned}',(s->'owned')||to_jsonb(p_value)); end if;
   msg:='Comprou um item';
 when 'equip' then
   if p_value is null or (p_value<>'none' and (not (s->'owned')?p_value or p_value not in ('bow','cap','glasses','crown','tie','scarf','flower','star'))) then raise exception 'Acessório indisponível'; end if;
   s:=jsonb_set(s,'{outfit}',to_jsonb(p_value)); msg:='Trocou o acessório';
 when 'place' then
   if p_value is null or not (s->'owned')?p_value or p_value not in ('bed','table','bath','sofa','plant','lamp','rug','ball','teddy','flowers','fountain','chair','duck') then raise exception 'Móvel indisponível'; end if;
   x:=nh_poupy4_private.num(p_extra,'x',50); y:=nh_poupy4_private.num(p_extra,'y',70);
   if x<10 or x>90 or y<43 or y>90 then raise exception 'Escolha uma posição dentro do cômodo'; end if;
   s:=jsonb_set(s,array['decor',p_value],jsonb_build_object('x',x,'y',y),true); msg:='Decorou a casa';
 when 'rename' then
   if p_value is null or length(btrim(p_value)) not between 1 and 24 then raise exception 'Escolha um nome de até 24 caracteres'; end if;
   s:=jsonb_set(s,'{name}',to_jsonb(btrim(p_value)));msg:='Alterou o nome';
 when 'daily' then
   if s->>'giftDay'=daykey then raise exception 'Presente diário já recebido'; end if;
   s:=s||jsonb_build_object('giftDay',daykey);reward:=12;msg:='Recebeu o presente diário';
 when 'claim' then
   if p_value='daily' and nh_poupy4_private.num(s,'daily')>=5 and s->>'claimed'='false' then s:=s||'{"claimed":true}'::jsonb;reward:=15;exp:=10;
   elsif p_value='weekly' and nh_poupy4_private.num(s,'weekly')>=25 and s->>'weeklyClaimed'='false' then s:=s||'{"weeklyClaimed":true}'::jsonb;reward:=40;exp:=25;
   else raise exception 'Missão ainda não disponível'; end if;msg:='Missão concluída';
 when 'gift' then
   if p_solo then raise exception 'Presentes cooperativos são do modo casal'; end if;
   if nh_poupy4_private.num(s,'coins')<5 then raise exception 'Moedas insuficientes'; end if;
   s:=jsonb_set(s,'{coins}',to_jsonb(nh_poupy4_private.num(s,'coins')-5));
   s:=jsonb_set(s,'{inventory,apple}',to_jsonb(nh_poupy4_private.num(s->'inventory','apple')+2),true);msg:='Deixou um presente para vocês';
 when 'coop' then
   if p_solo then raise exception 'Desafio disponível no modo casal'; end if;
   a:=coalesce(s->'coop','{}'::jsonb);
   if nh_poupy4_private.num(a,actor)>=5 then raise exception 'Você já contribuiu cinco vezes hoje'; end if;
   a:=jsonb_set(a,array[actor],to_jsonb(nh_poupy4_private.num(a,actor)+1),true);
   s:=jsonb_set(s,'{coop}',a);
   if (select count(*) from jsonb_each(a) v where (v.value)::numeric>=5)>=2 and (select count(*) from jsonb_each(a) v where (v.value)::numeric>=5 and v.key<>actor)>=1 and nh_poupy4_private.num(a,actor)=5 then reward:=20;exp:=12;msg:='Desafio do casal concluído'; else msg:='Contribuiu para o desafio do casal'; end if;
 when 'start_game' then
   if p_value is null or p_value not in ('hearts','memory','sequence','race','fishing','garden','cook','platform','rhythm') then raise exception 'Jogo inválido'; end if;
   if nh_poupy4_private.num(s,'energy')<8 or s->>'sleeping'='true' then raise exception 'O Poupy precisa descansar'; end if;
   ticket:=s->'tickets'->actor;
   if ticket is not null and t-nh_poupy4_private.num(ticket,'time')<12000 then raise exception 'Aguarde antes de iniciar outro jogo'; end if;
   s:=jsonb_set(s,array['tickets',actor],jsonb_build_object('game',p_value,'time',t,'id',p_nonce),true);
   s:=jsonb_set(s,'{energy}',to_jsonb(nh_poupy4_private.clamp(nh_poupy4_private.num(s,'energy')-8)));msg:='Iniciou um jogo';
 when 'finish_game' then
   ticket:=s->'tickets'->actor;
   if ticket is null or ticket->>'id' is distinct from p_value then raise exception 'Partida expirada'; end if;
   elapsed:=(t-nh_poupy4_private.num(ticket,'time'))/1000;
   if elapsed<6 or elapsed>600 then raise exception 'Tempo da partida inválido'; end if;
   score:=floor(greatest(0,least(30,nh_poupy4_private.num(p_extra,'score'))))::int;
   s:=jsonb_set(s,'{tickets}',(s->'tickets')-actor);
   s:=jsonb_set(s,array['best',ticket->>'game'],to_jsonb(greatest(score,nh_poupy4_private.num(s->'best',ticket->>'game'))),true);
   s:=jsonb_set(s,'{gamesTotal}',to_jsonb(nh_poupy4_private.num(s,'gamesTotal')+1));
   if score>0 then reward:=least(10,ceil(score/3.0)::int);exp:=least(10,score); s:=jsonb_set(s,'{happy}',to_jsonb(nh_poupy4_private.clamp(nh_poupy4_private.num(s,'happy')+8))); end if;
   msg:='Concluiu um jogo';
 else raise exception 'Ação desconhecida';
 end case;
 if p_action in ('pet','bath','feed','toy','garden','medicine','coop') then
   s:=s||jsonb_build_object('last',t,'daily',nh_poupy4_private.num(s,'daily')+1,'weekly',nh_poupy4_private.num(s,'weekly')+1,'careTotal',nh_poupy4_private.num(s,'careTotal')+1);
   s:=jsonb_set(s,array['bonds',actor],to_jsonb(nh_poupy4_private.num(s->'bonds',actor)+1),true);
 end if;
 lv:=least(10000,nh_poupy4_private.num(s,'level',1)::int);xp:=nh_poupy4_private.num(s,'xp')+exp;
 while lv<10000 and xp>=lv*20 loop xp:=xp-lv*20;lv:=lv+1;reward:=reward+5;end loop;
 s:=s||jsonb_build_object('level',lv,'xp',xp,'coins',least(1000000,nh_poupy4_private.num(s,'coins')+reward));
 select coalesce(left(username,24),'Alguém') into label from public.profiles where id=u;
 if p_action<>'start_game' then
   a:=jsonb_build_array(jsonb_build_object('actor',actor,'name',coalesce(label,'Parceiro'),'text',msg,'time',t))||(s->'activity');
   select coalesce(jsonb_agg(v.value order by v.ord),'[]'::jsonb) into a from jsonb_array_elements(a) with ordinality v(value,ord) where v.ord<=25;
   s:=jsonb_set(s,'{activity}',a);
 end if;
 insert into nh_poupy4_private.receipts(scope,actor,nonce) values(k,u,p_nonce);
 update public.nh_poupy4 set state=s,revision=revision+1,updated_at=clock_timestamp() where scope=k returning * into r;
 return to_jsonb(r)||jsonb_build_object('message',msg||case when reward>0 then ' · +'||reward||' moedas' else '' end);
end;
$$;
revoke all on all functions in schema nh_poupy4_private from public,anon,authenticated;
grant execute on function nh_poupy4_private.apply(uuid,boolean,text,text,uuid,jsonb) to authenticated;
create or replace function public.nh_poupy4_action(p_story uuid,p_solo boolean,p_action text,p_value text,p_nonce uuid,p_extra jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select nh_poupy4_private.apply(p_story,p_solo,p_action,p_value,p_nonce,p_extra)
$$;
revoke all on function public.nh_poupy4_action(uuid,boolean,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.nh_poupy4_action(uuid,boolean,text,text,uuid,jsonb) to authenticated;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='nh_poupy4') then
 alter publication supabase_realtime add table public.nh_poupy4;
 end if;
end $$;
