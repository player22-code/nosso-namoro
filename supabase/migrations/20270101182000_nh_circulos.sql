-- Private relations. Only the authenticated, membership-checked RPC is exposed.
create schema nh_circulos;
revoke all on schema nh_circulos from public,anon,authenticated;
create table nh_circulos.rooms(
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 2 and 48),
 theme text not null default 'rosa', cover text, pet text not null default 'Pipoca', care int not null default 0,
 movie jsonb, game jsonb, revision bigint not null default 1, created timestamptz default now()
);
create table nh_circulos.people(
 room uuid references nh_circulos.rooms on delete cascade, uid uuid references auth.users on delete cascade,
 nick text not null check(length(nick) between 1 and 32), role text not null default 'member',
 partner uuid, team uuid, pet text, decor text default 'rose', points int default 0, visits int default 0,
 pos_x int default 50,pos_y int default 50,avatar text,seen timestamptz, joined timestamptz default now(), cared timestamptz, spot jsonb, until_at timestamptz,
 call_id uuid, call_until timestamptz, video boolean,
 primary key(room,uid)
);
create index people_user on nh_circulos.people(uid);
create table nh_circulos.invites(token uuid primary key default gen_random_uuid(),room uuid references nh_circulos.rooms on delete cascade,expires timestamptz default now()+interval '48 hours');
create index invites_room on nh_circulos.invites(room);
create table nh_circulos.posts(
 id uuid primary key default gen_random_uuid(),room uuid not null references nh_circulos.rooms on delete cascade,
 author uuid not null, nick text not null, kind text not null, body text not null, extra jsonb not null default '{}',
 reactions jsonb not null default '{}', votes jsonb not null default '{}', created timestamptz default clock_timestamp()
);
create index posts_recent on nh_circulos.posts(room,kind,created desc);
create table nh_circulos.signals(id bigint generated always as identity primary key,room uuid references nh_circulos.rooms on delete cascade,
 src uuid not null,dst uuid not null,packet jsonb not null,created timestamptz default now());
create index signals_dst on nh_circulos.signals(room,dst,id);
create table nh_circulos.limits(uid uuid primary key references auth.users on delete cascade, start_time timestamptz, hits int);
alter table nh_circulos.limits enable row level security;
create table nh_circulos.play(room uuid references nh_circulos.rooms on delete cascade,secret text,spy uuid,answers jsonb default '{}',primary key(room));
alter table nh_circulos.rooms enable row level security;
alter table nh_circulos.people enable row level security;
alter table nh_circulos.posts enable row level security;
alter table nh_circulos.signals enable row level security;
alter table nh_circulos.invites enable row level security;
alter table nh_circulos.play enable row level security;
revoke all on all tables in schema nh_circulos from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('nh-circulos','nh-circulos',false,8388608,array['video/mp4','video/webm','image/jpeg','audio/webm','audio/mp4','audio/ogg']);
create function public.nh_circulo_arquivo(path text,writing boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select not exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified' and factor_type='totp' and coalesce(auth.jwt()->>'aal','')<>'aal2') and exists(select 1 from nh_circulos.people m where m.uid=auth.uid() and m.room::text=split_part(path,'/',1)
 and ( (not writing and (split_part(path,'/',2)=m.uid::text or
 exists(select from nh_circulos.posts h where h.room=m.room and h.extra->>'file'=path) or
 exists(select from nh_circulos.rooms g where g.id=m.room and (g.cover=path or g.game->>'drawing'=path)) or
 exists(select from nh_circulos.people v where v.room=m.room and v.avatar=path))) or (split_part(path,'/',2)=m.uid::text and split_part(path,'/',3)<>'')));
$$;
revoke all on function public.nh_circulo_arquivo(text,boolean) from public,anon;
grant execute on function public.nh_circulo_arquivo(text,boolean) to authenticated;
create policy nh_circulos_read on storage.objects for select to authenticated using(bucket_id='nh-circulos' and public.nh_circulo_arquivo(name,false));
create policy nh_circulos_upload on storage.objects for insert to authenticated with check(bucket_id='nh-circulos' and public.nh_circulo_arquivo(name,true));
create policy nh_circulos_delete on storage.objects for delete to authenticated using(bucket_id='nh-circulos' and public.nh_circulo_arquivo(name,true));

-- Only revision numbers are published. Message bodies and positions never enter this feed.
create table public.nh_circulos_rev(room uuid primary key references nh_circulos.rooms on delete cascade,rev bigint not null);
alter table public.nh_circulos_rev enable row level security;
revoke all on public.nh_circulos_rev from public,anon,authenticated;
grant select on public.nh_circulos_rev to authenticated;
create policy nh_revision_member on public.nh_circulos_rev for select to authenticated using(public.nh_circulo_arquivo(room::text||'/'||auth.uid()::text||'/rev',true));
alter publication supabase_realtime add table public.nh_circulos_rev;
create function nh_circulos.changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.nh_circulos_rev(room,rev)values(new.id,new.revision) on conflict(room)do update set rev=excluded.rev;
 return new;
end;$$;
create trigger changed after insert or update of revision on nh_circulos.rooms for each row execute function nh_circulos.changed();
create table nh_circulos.requests(uid uuid references auth.users on delete cascade,kind text,created timestamptz default now(),primary key(uid,kind));
alter table nh_circulos.requests enable row level security;
revoke all on nh_circulos.requests from public,anon,authenticated;

create function public.nh_circulos(op text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r uuid:=(p->>'room')::uuid; t uuid:=(p->>'target')::uuid;
 me nh_circulos.people; g nh_circulos.rooms; post nh_circulos.posts; play nh_circulos.play;
 a text:=btrim(coalesce(p->>'text','')); k text:=coalesce(p->>'kind',''); nick_in text:=left(btrim(coalesce(p->>'nick','')),32);
 x jsonb:='{}'; y jsonb; z uuid; n int; admin boolean; stamp timestamptz:=clock_timestamp(); f text:=p->>'file';
begin
 if u is null or p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>80000 then raise exception 'Sessão ou dados inválidos.';end if;
 if auth.jwt()->>'session_id' is not null and not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u) then raise exception 'Sessão encerrada.';end if;
 if exists(select from auth.mfa_factors where user_id=u and status='verified' and factor_type='totp') and coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'Confirme o segundo fator.';end if;
 if op='request' and k in ('delete','export','support') then
  insert into nh_circulos.requests(uid,kind)values(u,k) on conflict do nothing;return '{"ok":true}';
 elsif op='requests' then return coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'created',created)) from nh_circulos.requests where uid=u),'[]');
 elsif op='cancel_request' then delete from nh_circulos.requests where uid=u and kind=k;return '{}';end if;
 if op not in ('list','read','history','inbox','signal') then
  insert into nh_circulos.limits as l values(u,stamp,1) on conflict(uid) do update set
  hits=case when l.start_time<stamp-interval '1 minute' then 1 else l.hits+1 end,
  start_time=case when l.start_time<stamp-interval '1 minute' then stamp else l.start_time end returning hits into n;
  if n>120 then raise exception 'Muitas ações. Aguarde um minuto.';end if;
 end if;
 if op='list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'theme',b.theme,'cover',b.cover,'role',m.role,
   'count',(select count(*) from nh_circulos.people i where i.room=b.id),
   'last',(select left(case when h.kind='audio' then 'Áudio' when h.kind='photo' then 'Foto' else h.body end,65) from nh_circulos.posts h where h.room=b.id order by h.created desc limit 1),
   'next',(select min((h.extra->>'date')::timestamptz) from nh_circulos.posts h where h.room=b.id and h.kind='event' and (h.extra->>'date')::timestamptz>now())
   ) order by m.joined desc) from nh_circulos.people m join nh_circulos.rooms b on b.id=m.room where m.uid=u),'[]');
 end if;
 if op='create' then
  if length(a) not between 2 and 48 or nick_in='' then raise exception 'Informe o nome do círculo e seu apelido.';end if;
  if (select count(*) from nh_circulos.people where uid=u and role='owner')>=20 then raise exception 'Limite de círculos criados atingido.';end if;
  insert into nh_circulos.rooms(title)values(a)returning id into r;
  insert into nh_circulos.people(room,uid,nick,role,seen)values(r,u,nick_in,'owner',now());
  return jsonb_build_object('id',r);
 end if;
 if op in ('preview','join') then
  select room into r from nh_circulos.invites where token=(p->>'token')::uuid and expires>now();
  if r is null then raise exception 'Convite inválido, usado ou vencido.';end if;
  select * into g from nh_circulos.rooms where id=r for update;
  if not exists(select from nh_circulos.invites where token=(p->>'token')::uuid and room=r and expires>now()) then raise exception 'Convite inválido, usado ou vencido.';end if;
  if op='preview' then return jsonb_build_object('title',g.title);end if;
  if nick_in='' or (select count(*) from nh_circulos.people where room=r)>=40 then raise exception 'Apelido obrigatório. Limite de 40 pessoas.';end if;
  if exists(select from nh_circulos.people where room=r and uid=u) then raise exception 'Você já participa deste círculo.';end if;
  insert into nh_circulos.people(room,uid,nick,seen)values(r,u,nick_in,now());
  delete from nh_circulos.invites where token=(p->>'token')::uuid;
  update nh_circulos.rooms set revision=revision+1 where id=r;
  return jsonb_build_object('id',r);
 end if;
 if op in ('read','signal','inbox','history','move') then
  select * into g from nh_circulos.rooms where id=r;
 else
  select * into g from nh_circulos.rooms where id=r for update;
 end if;
 select * into me from nh_circulos.people where room=r and uid=u;
 if me.uid is null then raise exception 'Sem acesso a este círculo.';end if;
 admin:=me.role in ('owner','admin');
 if f is not null and (not public.nh_circulo_arquivo(f,true) or split_part(f,'/',1)<>r::text or not exists(select from storage.objects where bucket_id='nh-circulos' and name=f)) then raise exception 'Arquivo inválido.';end if;
 if op='read' then
  update nh_circulos.people set spot=null,until_at=null where room=r and until_at<=stamp;
  delete from nh_circulos.signals where room=r and created<stamp-interval '2 minutes';
  update nh_circulos.people set seen=stamp where room=r and uid=u and (seen is null or seen<stamp-interval '18 seconds');
  select jsonb_agg(jsonb_build_object('id',m.uid,'nick',m.nick,'role',m.role,'points',m.points,'visits',m.visits,'pet',m.pet,'decor',m.decor,
   'avatar',m.avatar,'x',m.pos_x,'y',m.pos_y,'online',m.seen>stamp-interval '55 seconds','spot',case when m.until_at>stamp then m.spot end,
   'call',case when m.call_until>stamp then m.call_id end,'video',m.video,
   'pair',case when (b.partner=m.uid or b.uid=u or m.uid=u) then b.uid end,
   'team',case when (d.team=m.uid or d.uid=u or m.uid=u) then d.uid end
  ) order by m.joined,m.uid) into y from nh_circulos.people m
  left join nh_circulos.people b on b.room=r and b.uid=m.partner
  left join nh_circulos.people d on d.room=r and d.uid=m.team where m.room=r;
  x:=jsonb_build_object('members',y,'now',stamp,'rev',g.revision);
  if (p->>'rev')::bigint=g.revision then return x;end if;
  select * into play from nh_circulos.play where room=r;
  return x||jsonb_build_object('group',to_jsonb(g),'posts',coalesce((select jsonb_agg(h order by h.created) from (
   select s.* from unnest(array['msg','audio','photo','video','event','poll','expense','song','visit']) as kinds(typ)
   cross join lateral (select * from nh_circulos.posts where room=r and kind=typ order by created desc limit 50) s)h),'[]'),
   'invites',case when admin then (select jsonb_agg(token) from nh_circulos.invites where room=r and expires>now())end,
   'secret',case when play.spy=u then 'Você é o infiltrado' when g.game->>'host'=u::text or g.game->>'kind'='Detetive' and play.spy<>u then play.secret end,
   'answered',coalesce(play.answers ? u::text,false),'players',coalesce((select count(*) from jsonb_object_keys(play.answers)),0));
 elsif op='history' then
  return coalesce((select jsonb_agg(h order by created) from (select * from nh_circulos.posts where room=r and kind=k and created<(p->>'before')::timestamptz order by created desc limit 50)h),'[]');
 elsif op='close' and me.role='owner' and not exists(select from nh_circulos.people where room=r and uid<>u) then
  delete from nh_circulos.rooms where id=r;return '{}';
 elsif op='invite' and admin then
  delete from nh_circulos.invites where room=r and expires<=now();
  if (select count(*) from nh_circulos.invites where room=r)>=40 then raise exception 'Revogue um convite antes de criar outro.';end if;
  insert into nh_circulos.invites(room)values(r)returning token into z;x:=jsonb_build_object('token',z);
 elsif op='revoke' and admin then delete from nh_circulos.invites where room=r and token=(p->>'token')::uuid;
 elsif op='settings' and admin then
  if length(a) not between 2 and 48 or coalesce(p->>'theme','') not in ('rosa','mar','uva','sol') then raise exception 'Revise o nome e o tema.';end if;
  update nh_circulos.rooms set title=a,theme=p->>'theme',pet=coalesce(nullif(left(btrim(p->>'pet'),22),''),pet),cover=coalesce(f,cover) where id=r;
 elsif op='profile' then
  if nick_in='' or coalesce(p->>'decor','') not in ('rose','sea','sun','lilac') then raise exception 'Revise seu perfil.';end if;
  update nh_circulos.people set nick=nick_in,avatar=coalesce(f,avatar),decor=p->>'decor',pet=nullif(left(btrim(p->>'pet'),22),'') where room=r and uid=u;
 elsif op='role' and me.role='owner' and t<>u and k in ('member','admin','owner') then
  update nh_circulos.people set role=k where room=r and uid=t;
  if not found then raise exception 'Participante ausente.';end if;
  if k='owner' then update nh_circulos.people set role='admin' where room=r and uid=u;end if;
 elsif op in ('leave','remove') then
  if op='leave' then t:=u;elsif not admin then raise exception 'Apenas administradores.';end if;
  if not exists(select from nh_circulos.people where room=r and uid=t and (role='member' or role='admin' and (me.role='owner' or t=u))) then raise exception 'Transfira a propriedade antes de sair ou verifique sua permissão.';end if;
  delete from nh_circulos.people where room=r and uid=t;
  update nh_circulos.people set partner=case when partner=t then null else partner end,team=case when team=t then null else team end where room=r and (partner=t or team=t);
  delete from nh_circulos.invites where room=r;
  delete from nh_circulos.signals where room=r;
  if g.game->>'host'=t::text then update nh_circulos.rooms set game=null where id=r;delete from nh_circulos.play where room=r;end if;
 elsif op in ('pair','team') then
  if t is not null and (t=u or not exists(select from nh_circulos.people where room=r and uid=t)) then raise exception 'Escolha outro participante.';end if;
  if op='pair' then update nh_circulos.people set partner=null where room=r and uid=me.partner and partner=u and t is distinct from me.partner;update nh_circulos.people set partner=t where room=r and uid=u;
  else update nh_circulos.people set team=null where room=r and uid=me.team and team=u and t is distinct from me.team;update nh_circulos.people set team=t where room=r and uid=u;end if;
 elsif op='spot' then
  if p ? 'lat' then
   if not coalesce((p->>'lat')::numeric between -90 and 90 and (p->>'lng')::numeric between -180 and 180,false) then raise exception 'Local inválido.';end if;
   x:=jsonb_build_object('lat',round((p->>'lat')::numeric,3),'lng',round((p->>'lng')::numeric,3),'end',stamp+interval '15 minutes');
  else x:=null;end if;
  update nh_circulos.people set spot=x,until_at=stamp+interval '15 minutes' where room=r and uid=u;
 elsif op='move' then
  update nh_circulos.people set pos_x=least(92,greatest(8,(p->>'x')::int)),pos_y=least(88,greatest(12,(p->>'y')::int)) where room=r and uid=u;
  return '{}';
 elsif op='care' then
  if me.cared>stamp-interval '1 minute' then raise exception 'Aguarde um minuto para cuidar de novo.';end if;
  update nh_circulos.rooms set care=care+1 where id=r;
  update nh_circulos.people set cared=stamp,points=points+1 where room=r and uid=u;
 elsif op='visit' then
  if t=u or not exists(select from nh_circulos.people where room=r and uid=t) then raise exception 'Casa indisponível.';end if;
  if exists(select from nh_circulos.posts where room=r and author=u and kind='visit' and extra->>'to'=t::text and created>stamp-interval '1 hour') then raise exception 'Você já visitou esta casa na última hora.';end if;
  update nh_circulos.people set visits=visits+1 where room=r and uid=t;
  insert into nh_circulos.posts(room,author,nick,kind,body,extra)values(r,u,me.nick,'visit',coalesce(me.pet,me.nick),jsonb_build_object('to',t));
 elsif op='post' then
  if k not in ('msg','audio','photo','video','event','song','expense','poll') or length(a)>1800 or (a='' and k not in ('audio','photo','video')) then raise exception 'Confira o conteúdo.';end if;
  if k in ('audio','photo','video') then
   if f is null then raise exception 'Envie um arquivo.';end if;x:=jsonb_build_object('file',f);
  elsif k='event' then
   if nullif(p->>'date','') is null then raise exception 'Informe a data.';end if;
   x:=jsonb_build_object('date',(p->>'date')::timestamptz);
  elsif k='expense' then
   n:=(p->>'cents')::int;
   if n is null or n<1 or n>100000000 then raise exception 'Revise o valor.';end if;
   select jsonb_agg(uid order by uid) into y from nh_circulos.people where room=r and (p->'split') ? uid::text;
   if y is null or not (y ? u::text) then raise exception 'Inclua quem pagou.';end if;
   x:=jsonb_build_object('cents',n,'split',y);
  elsif k='poll' then
   select jsonb_agg(left(btrim(v),80)) into y from jsonb_array_elements_text(p->'options')foo(v) where btrim(v)<>'';
   if coalesce(jsonb_array_length(y),0) not between 2 and 8 then raise exception 'Use 2 a 8 opções.';end if;
   x:=jsonb_build_object('options',y);
  elsif k='song' then
   if coalesce(p->>'url','') !~ '^https://(open[.]spotify[.]com/track/|music[.]apple[.]com/|music[.]youtube[.]com/watch[?]v=)' then raise exception 'Link de música inválido.';end if;
   x:=jsonb_build_object('url',left(p->>'url',500));
  end if;
  if t is not null then
   if not exists(select from nh_circulos.posts where id=t and room=r and kind in ('msg','photo','audio','video')) then raise exception 'Mensagem indisponível.';end if;
   x:=x||jsonb_build_object('reply',t);
  end if;
  insert into nh_circulos.posts(room,author,nick,kind,body,extra)values(r,u,me.nick,k,a,x);
 elsif op in ('react','vote','delete') then
  select * into post from nh_circulos.posts where room=r and id=t;
  if not found then raise exception 'Publicação indisponível.';end if;
  if op='delete' and (admin or post.author=u) then
   delete from nh_circulos.posts where id=t;
  elsif op='react' and a in ('❤️','😂','👏','') then
   update nh_circulos.posts set reactions=case when a='' then reactions-u::text else reactions||jsonb_build_object(u::text,a)end where id=t;
  elsif op='vote' and ((post.kind='poll' and a ~ '^[0-7]$' and case when a ~ '^[0-7]$' then a::int else 99 end <jsonb_array_length(post.extra->'options')) or (post.kind in ('event','expense') and a in ('sim','não'))) then
   update nh_circulos.posts set votes=votes||jsonb_build_object(u::text,a) where id=t;
  else raise exception 'Ação não permitida.';end if;
 elsif op='movie' then
  if coalesce(p->>'video','') !~ '^[a-zA-Z0-9_-]{11}$' then raise exception 'Informe um vídeo válido.';end if;
  if g.movie is not null and g.movie->>'host'<>u::text and not admin and exists(select from nh_circulos.people where room=r and uid::text=g.movie->>'host' and seen>stamp-interval '55 seconds') then raise exception 'Só o anfitrião ou um administrador controla a sessão.';end if;
  update nh_circulos.rooms set movie=jsonb_build_object('video',p->>'video','host',u,'at',stamp,'playing',coalesce((p->>'playing')::boolean,false),'pos',least(86400,greatest(0,(p->>'pos')::numeric))) where id=r;
 elsif op='game' then
  if g.game->>'closed'='false' and (g.game->>'started')::timestamptz>stamp-interval '15 minutes' then raise exception 'Já existe uma rodada em andamento.';end if;
  if length(a) not between 1 and 350 or k not in ('Sintonia','Verdade ou desafio','Mais provável','Eu nunca','Desenho','Detetive','Quiz','Batalha','Karaokê','Stop','Mímica','Pets') then raise exception 'Rodada inválida.';end if;
  if k='Detetive' then
   if (select count(*) from nh_circulos.people where room=r and seen>stamp-interval '55 seconds')<3 then raise exception 'Reúna três pessoas online para jogar.';end if;
   select uid into z from nh_circulos.people where room=r and seen>stamp-interval '55 seconds' order by random() limit 1;
  end if;
  delete from nh_circulos.play where room=r;
  insert into nh_circulos.play(room,secret,spy)values(r,case when k='Detetive' then (array['Porto','Biblioteca','Estádio','Floresta','Cinema','Ilha','Aquário','Pizzaria'])[1+floor(random()*8)::int] else left(btrim(p->>'secret'),100)end,z);
  update nh_circulos.rooms set game=jsonb_build_object('id',gen_random_uuid(),'kind',k,'host',u,'text',a,'started',stamp,'closed',false) where id=r;
 elsif op in ('answer','draw','finish','award') then
  if g.game is null or (p->>'round') is distinct from g.game->>'id' then raise exception 'A rodada mudou.';end if;
  select * into play from nh_circulos.play where room=r;
  if op='award' then
   if g.game->>'closed'<>'true' or g.game ? 'winner' or not (play.answers ? t::text) or not (admin or g.game->>'host'=u::text) or t is null then raise exception 'Premiação indisponível.';end if;
   update nh_circulos.people set points=points+5 where room=r and (uid=t or uid::text=(g.game->'teams'->>t::text));
   update nh_circulos.rooms set game=game||jsonb_build_object('winner',t) where id=r;
  elsif g.game->>'closed'<>'false' then raise exception 'Rodada encerrada.';
  elsif op='answer' and length(a) between 1 and 220 and not (play.answers ? u::text) then
   update nh_circulos.play set answers=answers||jsonb_build_object(u::text,a) where room=r;
  elsif op='draw' and g.game->>'kind'='Desenho' and g.game->>'host'=u::text and f is not null then
   update nh_circulos.rooms set game=game||jsonb_build_object('drawing',f) where id=r;
  elsif op='finish' and (g.game->>'host'=u::text or admin or (g.game->>'started')::timestamptz<stamp-interval '15 minutes') then
   update nh_circulos.rooms set game=game||jsonb_build_object('teams',(select jsonb_object_agg(m.uid::text,b.uid) from nh_circulos.people m join nh_circulos.people b on b.room=r and m.team=b.uid and b.team=m.uid where m.room=r),'closed',true,'answers',play.answers,'solution',play.secret,'spy',play.spy) where id=r;
   update nh_circulos.people set team=null where room=r;
  else raise exception 'Ação não permitida nesta rodada.';end if;
 elsif op='call' then
  if (select count(*) from nh_circulos.people where room=r and call_until>stamp and uid<>u)>=4 then raise exception 'A sala já tem quatro participantes.';end if;
  z:=gen_random_uuid();
  update nh_circulos.people set call_id=z,call_until=stamp+interval '30 seconds',video=coalesce((p->>'video')::boolean,false) where room=r and uid=u;
  x:=jsonb_build_object('id',z);
 elsif op in ('exit','signal','inbox') then
  if me.call_id is null or (p->>'session') is distinct from me.call_id::text or me.call_until<=stamp then raise exception 'Sala de chamada expirada.';end if;
  if op='exit' then
   update nh_circulos.people set call_id=null,call_until=null,video=null where room=r and uid=u;
   delete from nh_circulos.signals where room=r and (src=me.call_id or dst=me.call_id);
  elsif op='signal' then
   if not exists(select from nh_circulos.people where room=r and call_id=t and call_until>stamp and uid<>u) then raise exception 'Pessoa desconectada.';end if;
   if (select count(*) from nh_circulos.signals where room=r and src=me.call_id and created>stamp-interval '1 minute')>240 then raise exception 'Limite de sinais atingido.';end if;
   insert into nh_circulos.signals(room,src,dst,packet) values(r,me.call_id,t,p->'packet');return '{}';
  else
   update nh_circulos.people set call_until=stamp+interval '30 seconds' where room=r and uid=u and call_id=me.call_id and call_until<stamp+interval '20 seconds';
   return jsonb_build_object('peers',coalesce((select jsonb_agg(jsonb_build_object('id',call_id,'nick',nick,'video',video)) from nh_circulos.people where room=r and uid<>u and call_until>stamp),'[]'),
   'packets',coalesce((select jsonb_agg(jsonb_build_object('id',id,'src',src,'data',packet) order by id) from nh_circulos.signals where room=r and dst=me.call_id and id>coalesce((p->>'after')::bigint,0) and created>stamp-interval '1 minute'),'[]'));
  end if;
 else raise exception 'Ação não permitida.';end if;
 update nh_circulos.rooms set revision=revision+1 where id=r;
 delete from nh_circulos.signals where room=r and created<stamp-interval '2 minutes';
 update nh_circulos.people set spot=null,until_at=null where room=r and spot is not null and until_at<=stamp;
 return coalesce(x,'{}');
end;
$$;
revoke all on function public.nh_circulos(text,jsonb) from public,anon;
grant execute on function public.nh_circulos(text,jsonb) to authenticated;
