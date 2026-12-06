-- Cytadel stage 5. Run ONCE in Supabase SQL Editor, after migration-stage4.sql.
create table if not exists social_posts(
 id uuid primary key default gen_random_uuid(),
 author uuid not null default auth.uid() references profiles(id) on delete cascade,
 text text not null, images text[] not null default '{}',
 created_at timestamptz not null default now());
alter table social_posts enable row level security;
create policy "sp read" on social_posts for select using (true);
create policy "sp add" on social_posts for insert to authenticated with check (author=auth.uid());
create policy "sp del" on social_posts for delete using (author=auth.uid() or is_admin());
create or replace function limit_sposts() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if (select count(*) from social_posts where author=new.author and created_at>now()-interval '1 hour')>=15 then raise exception 'Too many posts. Please try again later.'; end if;
 return new;
end $$;
drop trigger if exists limit_sposts on social_posts;
create trigger limit_sposts before insert on social_posts for each row execute function limit_sposts();

create table if not exists post_likes(
 post_id uuid not null references social_posts(id) on delete cascade,
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(post_id,user_id));
alter table post_likes enable row level security;
create policy "likes read" on post_likes for select using (true);
create policy "likes own" on post_likes for all using (user_id=auth.uid()) with check (user_id=auth.uid());

create table if not exists post_comments(
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references social_posts(id) on delete cascade,
 author uuid not null default auth.uid() references profiles(id) on delete cascade,
 text text not null, created_at timestamptz not null default now());
alter table post_comments enable row level security;
create policy "cmt read" on post_comments for select using (true);
create policy "cmt add" on post_comments for insert to authenticated with check (author=auth.uid());
create policy "cmt del" on post_comments for delete using (author=auth.uid() or is_admin());

alter table reports drop constraint if exists reports_target_type_check;
alter table reports add constraint reports_target_type_check check (target_type in ('review','profile','post','social_post'));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='social_posts') then
    alter publication supabase_realtime add table social_posts;
  end if;
end $$;
