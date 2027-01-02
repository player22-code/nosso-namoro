-- Immutable public numbers. Keep authentication keys and contact data private.
create table nh_circulos.numbers(
 account uuid primary key references auth.users(id) on delete cascade,
 num bigint generated always as identity unique,
 period timestamptz, hits integer not null default 0
);
create table nh_circulos.direct_invites(
 id uuid primary key default gen_random_uuid(),
 room uuid not null references nh_circulos.rooms(id) on delete cascade,
 sender uuid not null, recipient uuid not null references auth.users(id) on delete cascade,
 foreign key(room,sender) references nh_circulos.people(room,uid) on delete cascade,
 expires timestamptz not null default now()+interval '48 hours',
 unique(room,recipient)
);
create index direct_inbox on nh_circulos.direct_invites(recipient);
alter table nh_circulos.numbers enable row level security;
alter table nh_circulos.direct_invites enable row level security;
revoke all on nh_circulos.numbers,nh_circulos.direct_invites from public,anon,authenticated;
create function nh_circulos.assign_number() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into nh_circulos.numbers(account) values(new.id);
 return new;
end $$;
revoke all on function nh_circulos.assign_number() from public,anon,authenticated;
create trigger nh_number after insert on auth.users for each row execute function nh_circulos.assign_number();
insert into nh_circulos.numbers(account) select id from auth.users order by created_at,id;

create function public.nh_uid(op text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); target uuid; r uuid:=(p->>'room')::uuid; code text; nm text;
 lookup_num text:=p->>'number'; k uuid; n int; res jsonb; req uuid;
begin
 if u is null or p is null or octet_length(p::text)>2500 then raise exception 'Entre na sua conta.';end if;
 if auth.jwt()->>'session_id' is not null and not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u) then raise exception 'Sessão encerrada.';end if;
 if exists(select from auth.mfa_factors where user_id=u and status='verified' and factor_type='totp') and coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'Confirme o segundo fator.';end if;
 if op='me' then
  return jsonb_build_object('number',(select num::text from nh_circulos.numbers where account=u),
   'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'title',g.title,'sender',m.nick,'number',a.num::text) order by i.expires desc)
    from nh_circulos.direct_invites i join nh_circulos.rooms g on g.id=i.room
    join nh_circulos.people m on m.room=i.room and m.uid=i.sender join nh_circulos.numbers a on a.account=i.sender
    where i.recipient=u and i.expires>now() and m.role in ('admin','owner') and not exists(select from nh_circulos.people where room=i.room and uid=u)),'[]'),
   'requests',coalesce((select jsonb_object_agg(c.id::text,a.num::text) from public.connection_requests c join nh_circulos.numbers a on a.account=case when c.sender_id=u then c.receiver_id else c.sender_id end where u in(c.sender_id,c.receiver_id) and c.status='pending'),'{}'));
 end if;
 if op in ('accept','decline','cancel') then
  req:=(p->>'id')::uuid;
  if op='cancel' then
   delete from nh_circulos.direct_invites i using nh_circulos.people m where i.id=req and m.room=i.room and m.uid=u and m.role in ('owner','admin');
   if not found then raise exception 'Convite indisponível.';end if;
   return '{}';
  end if;
  select room into r from nh_circulos.direct_invites where id=req and recipient=u;
  perform 1 from nh_circulos.rooms where id=r for update;
  delete from nh_circulos.direct_invites where id=req and recipient=u and expires>now() returning sender into target;
  if not found then raise exception 'Convite indisponível ou vencido.';end if;
  if op='decline' then return '{}';end if;
  if not exists(select from nh_circulos.people where room=r and uid=target and role in ('admin','owner')) then raise exception 'Convite sem autorização.';end if;
  insert into nh_circulos.invites(room) values(r) returning token into k;
  return public.nh_circulos('join',jsonb_build_object('token',k,'nick',p->>'nick'));
 end if;
 if op in ('invite','sent') then
  perform 1 from nh_circulos.rooms where id=r for update;
  if not exists(select from nh_circulos.people where room=r and uid=u and role in ('admin','owner')) then raise exception 'Apenas administradores podem convidar.';end if;
  delete from nh_circulos.direct_invites i where i.room=r and (i.expires<=now() or exists(select from nh_circulos.people where room=r and uid=i.recipient) or not exists(select from nh_circulos.people where room=r and uid=i.sender and role in ('admin','owner')));
  if op='sent' then return coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'number',a.num::text)) from nh_circulos.direct_invites i join nh_circulos.numbers a on a.account=i.recipient where i.room=r),'[]');end if;
 end if;
 if op in ('search','invite','couple') then
  if lookup_num is null or lookup_num!~'^[1-9][0-9]{0,17}$' then raise exception 'Digite um ID numérico válido.';end if;
  update nh_circulos.numbers set hits=case when period>now()-interval '1 minute' then hits+1 else 1 end,
   period=case when period>now()-interval '1 minute' then period else now() end where account=u returning hits into n;
  if n>20 then return jsonb_build_object('error','Aguarde um minuto antes de buscar novamente.');end if;
  select a.account,b.username,b.connection_code into target,nm,code from nh_circulos.numbers a join public.profiles b on b.id=a.account where a.num=lookup_num::bigint;
  if target is null then return jsonb_build_object('error','Pessoa não encontrada. Confira o ID.');end if;
  if op='search' then return jsonb_build_object('name',nm,'number',lookup_num,'self',target=u);end if;
  if target=u then raise exception 'Este é o seu próprio ID.';end if;
  if op='couple' then perform public.enviar_solicitacao(code);return '{}';end if;
  if exists(select from nh_circulos.people where room=r and uid=target) then raise exception 'Essa pessoa já está no grupo.';end if;
  if (select count(*) from nh_circulos.direct_invites where room=r)>=40 then raise exception 'Limite de convites pendentes.';end if;
  insert into nh_circulos.direct_invites(room,sender,recipient) values(r,u,target) on conflict do nothing;
  if not found then raise exception 'Já existe um convite pendente.';end if;
  return '{}';
 end if;
 raise exception 'Opção inválida.';
end $$;
revoke all on function public.nh_uid(text,jsonb) from public,anon;
grant execute on function public.nh_uid(text,jsonb) to authenticated;
