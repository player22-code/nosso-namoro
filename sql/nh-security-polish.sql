-- Defense in depth. Existing RLS policies remain unchanged.
-- Only authenticated users can access private couple tables.
begin;
revoke all privileges on table public.chat_messages,public.chat_profiles,public.cinema_casal,
 public.connection_requests,public.mascote_casal,public.mensagens_chat_casal,
 public.perfis_chat_casal,public.profiles,public.story_photos,public.voz_chamadas,public.voz_sinais
 from anon;
-- Client updates only these public-facing fields, not IDs, owner or paths.
revoke update on public.profiles,public.story_photos from authenticated;
grant update(username) on public.profiles to authenticated;
grant update(memory_date) on public.story_photos to authenticated;
-- Membership helper is required by authenticated RLS policies but not signed-out visitors.
revoke execute on function public.cinema_sou_membro(uuid) from public,anon;
grant execute on function public.cinema_sou_membro(uuid) to authenticated;
-- Trigger procedures are invoked by database triggers, not the REST API.
revoke execute on function public.compat_manter_um(),public.limitar_conexoes(),
 public.quiz_limpar_tentativas(),public.quiz_manter_um() from public,anon,authenticated;
-- Trigger references only built-in now() and fully-qualified auth.uid().
alter function public.atualizar_mascote_juntos() set search_path='';
commit;
