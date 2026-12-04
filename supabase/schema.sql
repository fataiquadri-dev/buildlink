-- Cytadel database. Run once in Supabase: SQL Editor > New query > paste > Run.
create table profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'client' check (role in ('client','professional')),
 full_name text not null default '',
 category_type text check (category_type in ('pro','trade','supplier','equipment','transport')),
 category text, state text, city text, phone text, bio text, avatar_url text,
 verified boolean not null default false, verify_requested boolean not null default false,
 promo boolean not null default false, hidden boolean not null default false,
 is_admin boolean not null default false, created_at timestamptz not null default now());
create table portfolio(
 id uuid primary key default gen_random_uuid(),
 profile_id uuid not null references profiles(id) on delete cascade,
 title text not null, description text, location text, year int,
 images text[] not null default '{}', created_at timestamptz not null default now());
create table enquiries(
 id uuid primary key default gen_random_uuid(),
 to_profile uuid not null references profiles(id) on delete cascade,
 from_user uuid not null default auth.uid() references profiles(id) on delete cascade,
 kind text, name text, contact text, project_location text, message text not null,
 created_at timestamptz not null default now());
create table reviews(
 id uuid primary key default gen_random_uuid(),
 profile_id uuid not null references profiles(id) on delete cascade,
 reviewer uuid not null default auth.uid() references profiles(id) on delete cascade,
 rating int not null check (rating between 1 and 5), comment text,
 created_at timestamptz not null default now(),
 unique(profile_id, reviewer), check (profile_id <> reviewer));
create table posts(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references profiles(id) on delete cascade,
 kind text, title text not null, state text, city text, budget text, description text, contact text,
 created_at timestamptz not null default now());

create function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select coalesce((select is_admin from profiles where id=auth.uid()),false) $$;

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb);
begin
 insert into profiles(id,role,full_name,category_type,category,state,city,phone)
 values(new.id, case when m->>'role'='professional' then 'professional' else 'client' end,
  coalesce(m->>'full_name',''), nullif(m->>'category_type',''), nullif(m->>'category',''), m->>'state', m->>'city', m->>'phone');
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Users cannot make themselves verified, featured or admin. Changes made in the SQL editor are allowed.
create function protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() then
  new.verified:=old.verified; new.promo:=old.promo; new.hidden:=old.hidden; new.is_admin:=old.is_admin; new.role:=old.role;
 end if; return new;
end $$;
create trigger protect before update on profiles for each row execute function protect_profile();

alter table profiles enable row level security; alter table portfolio enable row level security;
alter table enquiries enable row level security; alter table reviews enable row level security; alter table posts enable row level security;

create policy "profiles read" on profiles for select using ((role='professional' and not hidden) or id=auth.uid() or is_admin());
create policy "profiles update" on profiles for update using (id=auth.uid() or is_admin()) with check (id=auth.uid() or is_admin());
create policy "profiles delete" on profiles for delete using (is_admin());

create policy "portfolio read" on portfolio for select using (profile_id=auth.uid() or is_admin() or exists(select 1 from profiles p where p.id=profile_id and p.role='professional' and not p.hidden));
create policy "portfolio add" on portfolio for insert with check (profile_id=auth.uid() and exists(select 1 from profiles p where p.id=auth.uid() and p.role='professional'));
create policy "portfolio edit" on portfolio for update using (profile_id=auth.uid() or is_admin());
create policy "portfolio delete" on portfolio for delete using (profile_id=auth.uid() or is_admin());

create policy "enquiries add" on enquiries for insert to authenticated with check (from_user=auth.uid());
create policy "enquiries read" on enquiries for select using (to_profile=auth.uid() or from_user=auth.uid() or is_admin());

create policy "reviews read" on reviews for select using (true);
create policy "reviews add" on reviews for insert to authenticated with check (reviewer=auth.uid());
create policy "reviews delete" on reviews for delete using (reviewer=auth.uid() or is_admin());

create policy "posts read" on posts for select using (true);
create policy "posts add" on posts for insert to authenticated with check (owner=auth.uid());
create policy "posts delete" on posts for delete using (owner=auth.uid() or is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('media','media',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "media read" on storage.objects for select using (bucket_id='media');
create policy "media upload own" on storage.objects for insert to authenticated with check (bucket_id='media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "media delete own" on storage.objects for delete to authenticated using (bucket_id='media' and (storage.foldername(name))[1]=auth.uid()::text);
