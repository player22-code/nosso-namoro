-- Only change the inbox projection, keeping session, MFA and membership checks.
do $migration$
declare
 src text:=pg_get_functiondef('public.nh_circulos(text,jsonb)'::regprocedure);
 a int:=strpos(src,'if op=''list'' then');
 b int:=strpos(src,'if op=''create'' then');
begin
 if a=0 or b<=a or strpos(substr(src,a,b-a),'where m.uid=u')=0 then
  raise exception 'Unexpected inbox definition';
 end if;
 execute left(src,a-1)||$new$if op='list' then
  return coalesce((select jsonb_agg(jsonb_build_object(
   'id',b.id,'title',b.title,'theme',b.theme,'cover',b.cover,'role',m.role,
   'count',(select count(*) from nh_circulos.people i where i.room=b.id),
   'last',left(coalesce(nullif(h.body,''),case h.kind when 'audio' then 'Áudio' when 'photo' then 'Foto' when 'video' then 'Vídeo' end),65),
   'sender',case when h.author=u then 'Você' else h.nick end,'sent',h.created,
   'unread',(select count(*) from nh_circulos.posts j where j.room=b.id and j.author<>u
    and j.kind in ('msg','audio','photo','video') and j.created>coalesce((p->'seen'->>b.id::text)::timestamptz,m.joined)),
   'next',(select min((e.extra->>'date')::timestamptz) from nh_circulos.posts e where e.room=b.id and e.kind='event' and (e.extra->>'date')::timestamptz>now())
   ) order by coalesce(h.created,m.joined) desc)
   from nh_circulos.people m join nh_circulos.rooms b on b.id=m.room
   left join lateral (select * from nh_circulos.posts x1 where x1.room=b.id and x1.kind in ('msg','audio','photo','video') order by x1.created desc limit 1) h on true
   where m.uid=u),'[]');
 end if;
 $new$||substr(src,b);
end $migration$;
