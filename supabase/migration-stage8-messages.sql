-- Cytadel stage 8: direct messages + visible post authors. Run ONCE in Supabase SQL Editor, after migration-stage7-jobs.sql.
create table if not exists conversations(
 id uuid primary key default gen_random_uuid(),
 user_a uuid not null references profiles(id) on delete cascade,
 user_b uuid not null references profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_message_at timestamptz not null default now(), last_text text,
 check (user_a<user_b), unique(user_a,user_b));
alter table conversations enable row level security;
create policy "conv read" on conversations for select using (auth.uid() in (user_a,user_b));

create table if not exists messages(
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references conversations(id) on delete cascade,
 sender uuid not null default auth.uid() references profiles(id) on delete cascade,
 body text, image text, created_at timestamptz not null default now(), read_at timestamptz);
create index if not exists messages_conv_idx on messages(conversation_id,created_at);
alter table messages enable row level security;
create policy "msg read" on messages for select using (exists(select 1 from conversations c where c.id=conversation_id and auth.uid() in (c.user_a,c.user_b)));
create policy "msg add" on messages for insert to authenticated with check (sender=auth.uid());
create policy "msg seen" on messages for update using (sender<>auth.uid() and exists(select 1 from conversations c where c.id=conversation_id and auth.uid() in (c.user_a,c.user_b)));

create table if not exists blocks(
 blocker uuid not null default auth.uid() references profiles(id) on delete cascade,
 blocked uuid not null references profiles(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(blocker,blocked));
alter table blocks enable row level security;
create policy "blocks own" on blocks for all using (blocker=auth.uid()) with check (blocker=auth.uid());

create table if not exists conversation_state(
 conversation_id uuid not null references conversations(id) on delete cascade,
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 cleared_at timestamptz, primary key(conversation_id,user_id));
alter table conversation_state enable row level security;
create policy "cstate own" on conversation_state for all using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function start_conversation(other uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare a uuid; b uuid; cid uuid; me uuid := auth.uid();
begin
 if me is null then raise exception 'Please log in'; end if;
 if other is null or other=me then raise exception 'Invalid recipient'; end if;
 if not exists(select 1 from profiles where id=other) then raise exception 'User not found'; end if;
 if exists(select 1 from blocks where (blocker=me and blocked=other) or (blocker=other and blocked=me)) then raise exception 'You cannot message this user'; end if;
 a:=least(me,other); b:=greatest(me,other);
 select id into cid from conversations where user_a=a and user_b=b;
 if cid is null then
  if (select count(*) from conversations where (user_a=me or user_b=me) and created_at>now()-interval '1 hour')>=20 then raise exception 'Too many new conversations. Try again later.'; end if;
  insert into conversations(user_a,user_b) values(a,b) returning id into cid;
 end if;
 return cid;
end $$;

create or replace function protect_message() returns trigger language plpgsql security definer set search_path=public as $$
declare c conversations; other uuid;
begin
 if tg_op='INSERT' then
  select * into c from conversations where id=new.conversation_id;
  if not found or auth.uid() not in (c.user_a,c.user_b) then raise exception 'Not allowed'; end if;
  other:=case when c.user_a=auth.uid() then c.user_b else c.user_a end;
  if exists(select 1 from blocks where (blocker=auth.uid() and blocked=other) or (blocker=other and blocked=auth.uid())) then raise exception 'Message could not be sent'; end if;
  if (select count(*) from messages where sender=auth.uid() and created_at>now()-interval '1 minute')>=20 then raise exception 'You are sending messages too fast'; end if;
  if coalesce(length(new.body),0)=0 and new.image is null then raise exception 'Empty message'; end if;
  if length(coalesce(new.body,''))>4000 then raise exception 'Message too long'; end if;
  new.sender:=auth.uid(); new.read_at:=null; return new;
 end if;
 if auth.uid() is not null then
  new.conversation_id:=old.conversation_id; new.sender:=old.sender; new.body:=old.body; new.image:=old.image; new.created_at:=old.created_at;
  if old.read_at is not null then new.read_at:=old.read_at; end if;
 end if;
 return new;
end $$;
drop trigger if exists protect_message on messages;
create trigger protect_message before insert or update on messages for each row execute function protect_message();

create or replace function touch_conversation() returns trigger language plpgsql security definer set search_path=public as $$
begin
 update conversations set last_message_at=new.created_at, last_text=coalesce(nullif(left(new.body,80),''),'Photo') where id=new.conversation_id;
 return new;
end $$;
drop trigger if exists touch_conversation on messages;
create trigger touch_conversation after insert on messages for each row execute function touch_conversation();

-- Private chat photos
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('chat','chat',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "chat add" on storage.objects for insert to authenticated with check (bucket_id='chat' and (storage.foldername(name))[2]=auth.uid()::text and exists(select 1 from conversations c where c.id::text=(storage.foldername(name))[1] and auth.uid() in (c.user_a,c.user_b)));
create policy "chat read" on storage.objects for select to authenticated using (bucket_id='chat' and exists(select 1 from conversations c where c.id::text=(storage.foldername(name))[1] and auth.uid() in (c.user_a,c.user_b)));

-- People who post, comment or chat can be seen by name (fixes empty feed authors)
drop policy if exists "profiles read" on profiles;
create policy "profiles read" on profiles for select using (
 (is_professional and not hidden) or id=auth.uid() or is_admin()
 or exists(select 1 from social_posts s where s.author=profiles.id)
 or exists(select 1 from post_comments c where c.author=profiles.id)
 or exists(select 1 from conversations v where (v.user_a=auth.uid() and v.user_b=profiles.id) or (v.user_b=auth.uid() and v.user_a=profiles.id)));

do $$ begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
  alter publication supabase_realtime add table messages;
 end if;
end $$;
