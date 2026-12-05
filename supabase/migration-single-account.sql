-- One account type (LinkedIn style). Run ONCE in Supabase: SQL Editor > New query > paste > Run.
alter table profiles add column if not exists is_professional boolean not null default false;
update profiles set is_professional = (role = 'professional');

drop policy if exists "profiles read" on profiles;
drop policy if exists "portfolio read" on portfolio;
drop policy if exists "portfolio add" on portfolio;
alter table profiles drop column role;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb);
begin
 insert into profiles(id,full_name,state,city,phone)
 values(new.id, coalesce(m->>'full_name',''), m->>'state', m->>'city', m->>'phone');
 return new;
end $$;

create or replace function protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() then
  new.verified:=old.verified; new.promo:=old.promo; new.hidden:=old.hidden; new.is_admin:=old.is_admin;
 end if; return new;
end $$;

create policy "profiles read" on profiles for select using ((is_professional and not hidden) or id=auth.uid() or is_admin());
create policy "portfolio read" on portfolio for select using (profile_id=auth.uid() or is_admin() or exists(select 1 from profiles p where p.id=profile_id and p.is_professional and not p.hidden));
create policy "portfolio add" on portfolio for insert with check (profile_id=auth.uid() and exists(select 1 from profiles p where p.id=auth.uid() and p.is_professional));
