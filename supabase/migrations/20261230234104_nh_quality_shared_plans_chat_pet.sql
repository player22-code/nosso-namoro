-- Additive UX schema, scoped to current members of each story.
create table if not exists public.nh_shared_plans (
 id uuid primary key default gen_random_uuid(),
 story_id uuid not null references public.stories(id) on delete cascade,
 created_by uuid not null default auth.uid(),
 kind text not null check(kind in ('event','goal','diary','capsule')),
 title text not null check(char_length(title) between 1 and 120),
 body text not null default '' check(char_length(body)<=4000),
 due_on date, done boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists nh_shared_plans_story_created_idx on public.nh_shared_plans(story_id,created_at desc);
alter table public.nh_shared_plans enable row level security;
revoke all on public.nh_shared_plans from anon,authenticated;
grant select,insert,update,delete on public.nh_shared_plans to authenticated;
create policy nh_plans_read on public.nh_shared_plans for select to authenticated using (exists(select 1 from public.story_members sm where sm.story_id=nh_shared_plans.story_id and sm.user_id=(select auth.uid())));
create policy nh_plans_insert on public.nh_shared_plans for insert to authenticated with check (created_by=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_shared_plans.story_id and sm.user_id=(select auth.uid())));
create policy nh_plans_update on public.nh_shared_plans for update to authenticated using (exists(select 1 from public.story_members sm where sm.story_id=nh_shared_plans.story_id and sm.user_id=(select auth.uid()))) with check (exists(select 1 from public.story_members sm where sm.story_id=nh_shared_plans.story_id and sm.user_id=(select auth.uid())));
revoke update on public.nh_shared_plans from authenticated;
grant update(done,title,body,due_on) on public.nh_shared_plans to authenticated;
create policy nh_plans_delete on public.nh_shared_plans for delete to authenticated using (created_by=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_shared_plans.story_id and sm.user_id=(select auth.uid())));
create table if not exists public.nh_pet_progress (
 story_id uuid not null references public.stories(id) on delete cascade,
 user_id uuid not null default auth.uid(),
 state jsonb not null check(jsonb_typeof(state)='object' and octet_length(state::text)<16000),
 updated_at timestamptz not null default now(),
 primary key(story_id,user_id)
);
alter table public.nh_pet_progress enable row level security;
revoke all on public.nh_pet_progress from anon,authenticated;
grant select,insert,update on public.nh_pet_progress to authenticated;
create policy nh_pet_read on public.nh_pet_progress for select to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_pet_progress.story_id and sm.user_id=(select auth.uid())));
create policy nh_pet_insert on public.nh_pet_progress for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_pet_progress.story_id and sm.user_id=(select auth.uid())));
create policy nh_pet_update on public.nh_pet_progress for update to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_pet_progress.story_id and sm.user_id=(select auth.uid()))) with check(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_pet_progress.story_id and sm.user_id=(select auth.uid())));
create table if not exists public.nh_chat_activity (
 story_id uuid not null references public.stories(id) on delete cascade,
 user_id uuid not null default auth.uid(),
 read_at timestamptz,
 typing_at timestamptz,
 primary key(story_id,user_id)
);
alter table public.nh_chat_activity enable row level security;
revoke all on public.nh_chat_activity from anon,authenticated;
grant select,insert,update on public.nh_chat_activity to authenticated;
create policy nh_activity_read on public.nh_chat_activity for select to authenticated using(exists(select 1 from public.story_members sm where sm.story_id=nh_chat_activity.story_id and sm.user_id=(select auth.uid())));
create policy nh_activity_insert on public.nh_chat_activity for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_chat_activity.story_id and sm.user_id=(select auth.uid())));
create policy nh_activity_update on public.nh_chat_activity for update to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_chat_activity.story_id and sm.user_id=(select auth.uid()))) with check(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_chat_activity.story_id and sm.user_id=(select auth.uid())));
create unique index if not exists nh_chat_story_message_idx on public.chat_messages(story_id,id);
alter table public.chat_messages add column if not exists reply_to uuid;
alter table public.chat_messages add constraint nh_chat_reply_same_story foreign key(story_id,reply_to) references public.chat_messages(story_id,id);
create table if not exists public.nh_chat_reactions (
 story_id uuid not null,
 message_id uuid not null,
 user_id uuid not null default auth.uid(),
 emoji text not null check(emoji in ('❤️','😂','🥰','👍','😮','😢')),
 primary key(message_id,user_id),
 foreign key(story_id,message_id) references public.chat_messages(story_id,id) on delete cascade
);
create index if not exists nh_chat_reactions_story_idx on public.nh_chat_reactions(story_id);
alter table public.nh_chat_reactions enable row level security;
revoke all on public.nh_chat_reactions from anon,authenticated;
grant select,insert,update,delete on public.nh_chat_reactions to authenticated;
create policy nh_reaction_read on public.nh_chat_reactions for select to authenticated using(exists(select 1 from public.story_members sm where sm.story_id=nh_chat_reactions.story_id and sm.user_id=(select auth.uid())));
create policy nh_reaction_write on public.nh_chat_reactions for all to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_chat_reactions.story_id and sm.user_id=(select auth.uid()))) with check(user_id=(select auth.uid()) and exists(select 1 from public.story_members sm where sm.story_id=nh_chat_reactions.story_id and sm.user_id=(select auth.uid())));
alter publication supabase_realtime add table public.nh_shared_plans, public.nh_chat_activity, public.nh_chat_reactions;
create index if not exists nh_chat_story_cursor_idx on public.chat_messages(story_id,created_at desc,id desc);
create index if not exists nh_story_photos_story_created_idx on public.story_photos(story_id,created_at);

