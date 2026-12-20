-- Cytadel stage 11. Run ONCE in Supabase SQL Editor (safe to run again).
-- Follow system, saved posts, readable member profiles, and a message delivery repair.

-- 1) Follows
create table if not exists follows(
 follower uuid not null default auth.uid() references profiles(id) on delete cascade,
 followee uuid not null references profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(follower,followee), check (follower<>followee));
alter table follows enable row level security;
drop policy if exists "follows read" on follows; create policy "follows read" on follows for select using (true);
drop policy if exists "follows add" on follows; create policy "follows add" on follows for insert to authenticated with check (follower=auth.uid());
drop policy if exists "follows del" on follows; create policy "follows del" on follows for delete using (follower=auth.uid());
create index if not exists follows_followee_idx on follows(followee);

-- 2) Saved posts
create table if not exists post_saves(
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 post_id uuid not null references social_posts(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,post_id));
alter table post_saves enable row level security;
drop policy if exists "saves own" on post_saves; create policy "saves own" on post_saves for all using (user_id=auth.uid()) with check (user_id=auth.uid());

-- 3) Anyone you follow, who follows you, or who liked a post can be seen by name
drop policy if exists "profiles read" on profiles;
create policy "profiles read" on profiles for select using (
 (is_professional and not hidden) or id=auth.uid() or is_admin()
 or exists(select 1 from social_posts s where s.author=profiles.id)
 or exists(select 1 from post_comments c where c.author=profiles.id)
 or exists(select 1 from post_likes l where l.user_id=profiles.id)
 or exists(select 1 from follows f where f.follower=profiles.id or f.followee=profiles.id)
 or exists(select 1 from conversations v where (v.user_a=auth.uid() and v.user_b=profiles.id) or (v.user_b=auth.uid() and v.user_a=profiles.id)));

-- 4) Messages repair: make sure both people always see each conversation and new messages
drop policy if exists "conv read" on conversations;
create policy "conv read" on conversations for select using (auth.uid() in (user_a,user_b));
drop policy if exists "msg read" on messages;
create policy "msg read" on messages for select using (exists(select 1 from conversations c where c.id=conversation_id and auth.uid() in (c.user_a,c.user_b)));
drop policy if exists "msg add" on messages;
create policy "msg add" on messages for insert to authenticated with check (sender=auth.uid());
drop policy if exists "msg seen" on messages;
create policy "msg seen" on messages for update using (sender<>auth.uid() and exists(select 1 from conversations c where c.id=conversation_id and auth.uid() in (c.user_a,c.user_b)));
create or replace function touch_conversation() returns trigger language plpgsql security definer set search_path=public as $$
begin
 update conversations set last_message_at=new.created_at, last_text=coalesce(nullif(left(new.body,80),''),'Photo') where id=new.conversation_id;
 return new;
end $$;
drop trigger if exists touch_conversation on messages;
create trigger touch_conversation after insert on messages for each row execute function touch_conversation();
update conversations c set last_message_at=m.created_at, last_text=coalesce(nullif(left(m.body,80),''),'Photo')
 from (select distinct on (conversation_id) conversation_id, body, created_at from messages order by conversation_id, created_at desc) m
 where m.conversation_id=c.id;
do $$ begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
  alter publication supabase_realtime add table messages;
 end if;
end $$;
