begin;
do $$
declare a uuid:=gen_random_uuid();b uuid:=gen_random_uuid(); r uuid; j jsonb;path text;
begin
 insert into auth.users(id)values(a),(b);
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 r:=(public.nh_circulos('create','{"text":"Teste de acesso","nick":"A"}')->>'id')::uuid;
 assert (select count(*) from public.nh_circulos_rev where room=r)=1;
 path:=r::text||'/'||a::text||'/foto';
 assert public.nh_circulo_arquivo(path,true);
 insert into storage.objects(bucket_id,name)values('nh-circulos',path);
 j:=jsonb_build_object('room',r,'kind','photo','file',path);
 perform public.nh_circulos('post',j);
 assert (select count(*) from storage.objects where bucket_id='nh-circulos' and name=path)=1;
 perform set_config('request.jwt.claim.sub',b::text,true);
 assert (select count(*) from public.nh_circulos_rev where room=r)=0;
 assert (select count(*) from storage.objects where bucket_id='nh-circulos' and name=path)=0;
 assert not public.nh_circulo_arquivo(path,true);
 begin perform public.nh_circulos('post',j);raise exception 'leak';exception when others then if sqlerrm not like 'Sem acesso%' then raise;end if;end;
 reset role;
end;$$;
select 'PASS' as files;
rollback;
