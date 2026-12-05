-- Cytadel stage 2. Run ONCE in Supabase SQL Editor, after the two earlier migrations.
-- 1. Private contact details (phone/WhatsApp no longer public columns)
create table if not exists contacts(id uuid primary key references profiles(id) on delete cascade, phone text, whatsapp text);
alter table contacts enable row level security;
insert into contacts(id,phone,whatsapp) select id,phone,whatsapp from profiles on conflict do nothing;
alter table profiles drop column if exists phone; alter table profiles drop column if exists whatsapp;
create policy "contacts own" on contacts for all using (id=auth.uid() or is_admin()) with check (id=auth.uid() or is_admin());
create or replace function contact_of(pid uuid) returns table(phone text, whatsapp text) language sql security definer stable set search_path=public as $$
 select c.phone, c.whatsapp from contacts c join profiles p on p.id=c.id
 where c.id=pid and auth.uid() is not null and (c.id=auth.uid() or is_admin() or (p.is_professional and not p.hidden and p.show_contact)) $$;
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb);
begin
 insert into profiles(id,full_name,state,city) values(new.id, coalesce(m->>'full_name',''), m->>'state', m->>'city');
 insert into contacts(id,phone) values(new.id, m->>'phone');
 return new;
end $$;

-- 2. Badges, featured expiry, protection
alter table profiles add column if not exists badges text[] not null default '{}';
alter table profiles add column if not exists promo_until timestamptz;
create or replace function protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() then
  new.verified:=old.verified; new.promo:=old.promo; new.promo_until:=old.promo_until; new.hidden:=old.hidden; new.is_admin:=old.is_admin; new.badges:=old.badges;
 end if; return new;
end $$;

-- 3. Verification requests (documents live in a PRIVATE bucket)
create table if not exists verification_requests(
 id uuid primary key default gen_random_uuid(),
 profile_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 kind text not null check (kind in ('identity','professional','business','trade')),
 details text, docs text[] not null default '{}',
 status text not null default 'pending' check (status in ('pending','approved','rejected','more_info')),
 note text, created_at timestamptz not null default now(), reviewed_at timestamptz);
alter table verification_requests enable row level security;
create policy "vr read" on verification_requests for select using (profile_id=auth.uid() or is_admin());
create policy "vr add" on verification_requests for insert to authenticated with check (profile_id=auth.uid() and status='pending');
create policy "vr edit" on verification_requests for update using (profile_id=auth.uid() or is_admin());
create or replace function protect_vr() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() then
  new.profile_id:=old.profile_id; new.kind:=old.kind; new.note:=old.note; new.reviewed_at:=old.reviewed_at;
  new.status:=case when old.status='more_info' then 'pending' else old.status end;
 end if; return new;
end $$;
drop trigger if exists protect_vr on verification_requests;
create trigger protect_vr before update on verification_requests for each row execute function protect_vr();
create or replace function review_verification(rid uuid, decision text, msg text) returns void language plpgsql security definer set search_path=public as $$
declare r verification_requests;
begin
 if not is_admin() then raise exception 'Not allowed'; end if;
 if decision not in ('approved','rejected','more_info') then raise exception 'Bad decision'; end if;
 select * into r from verification_requests where id=rid;
 if not found then raise exception 'Request not found'; end if;
 update verification_requests set status=decision, note=msg, reviewed_at=now() where id=rid;
 if decision='approved' then
  update profiles set verified=true, badges=(select array(select distinct unnest(badges||r.kind::text))) where id=r.profile_id;
 end if;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('verification','verification',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict (id) do nothing;
create policy "vdocs add" on storage.objects for insert to authenticated with check (bucket_id='verification' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "vdocs read" on storage.objects for select to authenticated using (bucket_id='verification' and ((storage.foldername(name))[1]=auth.uid()::text or is_admin()));
create policy "vdocs delete" on storage.objects for delete to authenticated using (bucket_id='verification' and (storage.foldername(name))[1]=auth.uid()::text);

-- 4. Reviews: only people who sent an enquiry can review; owner replies; moderation
alter table reviews add column if not exists reply text;
alter table reviews add column if not exists reply_at timestamptz;
alter table reviews add column if not exists hidden boolean not null default false;
alter table reviews add column if not exists verified_client boolean not null default false;
drop policy if exists "reviews read" on reviews; drop policy if exists "reviews add" on reviews;
create policy "reviews read" on reviews for select using (not hidden or reviewer=auth.uid() or profile_id=auth.uid() or is_admin());
create policy "reviews add" on reviews for insert to authenticated with check (reviewer=auth.uid() and exists(select 1 from enquiries e where e.from_user=auth.uid() and e.to_profile=profile_id));
create policy "reviews reply" on reviews for update using (profile_id=auth.uid() or is_admin());
create or replace function protect_review() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='INSERT' then new.verified_client:=true; new.hidden:=false; new.reply:=null; new.reply_at:=null; return new; end if;
 if auth.uid() is not null and not is_admin() then
  new.profile_id:=old.profile_id; new.reviewer:=old.reviewer; new.rating:=old.rating; new.comment:=old.comment; new.hidden:=old.hidden; new.verified_client:=old.verified_client;
  if new.reply is distinct from old.reply then new.reply_at:=now(); else new.reply_at:=old.reply_at; end if;
 end if; return new;
end $$;
drop trigger if exists protect_review on reviews;
create trigger protect_review before insert or update on reviews for each row execute function protect_review();

-- 5. Enquiries: status, replies, attachments, spam limit
alter table enquiries add column if not exists status text not null default 'new' check (status in ('new','replied','closed'));
alter table enquiries add column if not exists reply text;
alter table enquiries add column if not exists reply_at timestamptz;
alter table enquiries add column if not exists attachments text[] not null default '{}';
create policy "enquiries manage" on enquiries for update using (to_profile=auth.uid() or is_admin());
create or replace function protect_enquiry() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='INSERT' then
  if (select count(*) from enquiries where from_user=new.from_user and created_at>now()-interval '1 hour')>=10 then raise exception 'Too many enquiries. Please try again later.'; end if;
  new.status:='new'; new.reply:=null; new.reply_at:=null; return new;
 end if;
 if auth.uid() is not null and not is_admin() then
  new.to_profile:=old.to_profile; new.from_user:=old.from_user; new.kind:=old.kind; new.name:=old.name; new.contact:=old.contact; new.project_location:=old.project_location;
  new.message:=old.message; new.service_needed:=old.service_needed; new.start_date:=old.start_date; new.budget:=old.budget; new.attachments:=old.attachments;
  if new.reply is distinct from old.reply then new.reply_at:=now(); else new.reply_at:=old.reply_at; end if;
 end if; return new;
end $$;
drop trigger if exists protect_enquiry on enquiries;
create trigger protect_enquiry before insert or update on enquiries for each row execute function protect_enquiry();

-- 6. Reports and complaints
create table if not exists reports(
 id uuid primary key default gen_random_uuid(),
 reporter uuid not null default auth.uid() references profiles(id) on delete cascade,
 target_type text not null check (target_type in ('review','profile','post')),
 target_id uuid not null, reason text not null,
 status text not null default 'open' check (status in ('open','resolved')),
 created_at timestamptz not null default now());
alter table reports enable row level security;
create policy "reports add" on reports for insert to authenticated with check (reporter=auth.uid());
create policy "reports read" on reports for select using (reporter=auth.uid() or is_admin());
create policy "reports admin" on reports for update using (is_admin());

-- 7. Category-specific listing fields (products, equipment, services, designs)
alter table portfolio add column if not exists price text;
alter table portfolio add column if not exists delivery text;
alter table portfolio add column if not exists terms text;
alter table portfolio add column if not exists item_status text;
alter table portfolio add column if not exists building_type text;
alter table portfolio add column if not exists style text;
alter table portfolio add column if not exists bedrooms int;
alter table portfolio add column if not exists size text;
create table if not exists favourites(
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 work_id uuid not null references portfolio(id) on delete cascade,
 primary key(user_id, work_id));
alter table favourites enable row level security;
create policy "fav own" on favourites for all using (user_id=auth.uid()) with check (user_id=auth.uid());

-- 8. Projects: photos, start date, responses
alter table posts add column if not exists images text[] not null default '{}';
alter table posts add column if not exists start_date date;
create table if not exists post_responses(
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references posts(id) on delete cascade,
 responder uuid not null default auth.uid() references profiles(id) on delete cascade,
 message text not null, contact text, created_at timestamptz not null default now());
alter table post_responses enable row level security;
create policy "resp add" on post_responses for insert to authenticated with check (responder=auth.uid());
create policy "resp read" on post_responses for select using (responder=auth.uid() or is_admin() or exists(select 1 from posts p where p.id=post_id and p.owner=auth.uid()));
create or replace function limit_posts() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if (select count(*) from posts where owner=new.owner and created_at>now()-interval '1 hour')>=5 then raise exception 'Too many posts. Please try again later.'; end if;
 return new;
end $$;
drop trigger if exists limit_posts on posts;
create trigger limit_posts before insert on posts for each row execute function limit_posts();

-- 9. Admin-managed categories, announcements, promotion records
create table if not exists categories(id uuid primary key default gen_random_uuid(), type text not null check (type in ('pro','trade','supplier','equipment','transport')), name text not null, unique(type,name));
alter table categories enable row level security;
create policy "cat read" on categories for select using (true);
create policy "cat admin" on categories for all using (is_admin()) with check (is_admin());
create table if not exists announcements(id uuid primary key default gen_random_uuid(), title text not null, body text, active boolean not null default true, created_at timestamptz not null default now());
alter table announcements enable row level security;
create policy "ann read" on announcements for select using (active or is_admin());
create policy "ann admin" on announcements for all using (is_admin()) with check (is_admin());
create table if not exists promotions(id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles(id) on delete cascade, days int not null, amount text, note text, starts_at timestamptz not null default now(), ends_at timestamptz not null, created_at timestamptz not null default now());
alter table promotions enable row level security;
create policy "promo admin" on promotions for all using (is_admin()) with check (is_admin());
