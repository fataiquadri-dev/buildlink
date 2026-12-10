-- Cytadel stage 7: Jobs marketplace. Run ONCE in Supabase SQL Editor, after migration-stage6.sql.
create table if not exists jobs(
 id uuid primary key default gen_random_uuid(),
 employer uuid not null default auth.uid() references profiles(id) on delete cascade,
 title text not null, company text not null, category text,
 description text not null, responsibilities text, qualifications text,
 experience_level text check (experience_level in ('Entry-level','Graduate','Experienced','Senior')),
 employment_type text not null check (employment_type in ('Full-time','Part-time','Contract','Temporary','Internship','Graduate trainee','Apprenticeship')),
 salary text, state text, city text,
 work_mode text not null default 'On-site' check (work_mode in ('On-site','Remote','Hybrid')),
 vacancies int not null default 1 check (vacancies>=1),
 deadline date, contact text,
 apply_via text not null default 'cytadel' check (apply_via in ('cytadel','contact')),
 status text not null default 'open' check (status in ('open','closed')),
 hidden boolean not null default false,
 created_at timestamptz not null default now());
alter table jobs enable row level security;
create policy "jobs read" on jobs for select using (not hidden or employer=auth.uid() or is_admin());
create policy "jobs add" on jobs for insert to authenticated with check (employer=auth.uid());
create policy "jobs edit" on jobs for update using (employer=auth.uid() or is_admin());
create policy "jobs del" on jobs for delete using (employer=auth.uid() or is_admin());
create or replace function protect_job() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='INSERT' then
  if (select count(*) from jobs where employer=new.employer and created_at>now()-interval '1 hour')>=5 then raise exception 'Too many job posts. Please try again later.'; end if;
  new.hidden:=false; return new;
 end if;
 if auth.uid() is not null and not is_admin() then new.hidden:=old.hidden; new.employer:=old.employer; end if;
 return new;
end $$;
drop trigger if exists protect_job on jobs;
create trigger protect_job before insert or update on jobs for each row execute function protect_job();

create table if not exists job_applications(
 id uuid primary key default gen_random_uuid(),
 job_id uuid not null references jobs(id) on delete cascade,
 applicant uuid not null default auth.uid() references profiles(id) on delete cascade,
 applicant_name text, applicant_contact text, cover_letter text, info text, portfolio_link text,
 cv_path text, extra_paths text[] not null default '{}',
 status text not null default 'Submitted' check (status in ('Submitted','Viewed','Shortlisted','Interview','Rejected','Hired')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(job_id,applicant));
alter table job_applications enable row level security;
create policy "apps read" on job_applications for select using (applicant=auth.uid() or is_admin() or exists(select 1 from jobs j where j.id=job_id and j.employer=auth.uid()));
create policy "apps add" on job_applications for insert to authenticated with check (applicant=auth.uid() and exists(select 1 from jobs j where j.id=job_id and j.status='open' and not j.hidden and j.employer<>auth.uid() and (j.deadline is null or j.deadline>=current_date)));
create policy "apps edit" on job_applications for update using (is_admin() or exists(select 1 from jobs j where j.id=job_id and j.employer=auth.uid()));
create or replace function protect_app() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='INSERT' then new.status:='Submitted'; return new; end if;
 if auth.uid() is not null and not is_admin() then
  new.job_id:=old.job_id; new.applicant:=old.applicant; new.applicant_name:=old.applicant_name; new.applicant_contact:=old.applicant_contact;
  new.cover_letter:=old.cover_letter; new.info:=old.info; new.portfolio_link:=old.portfolio_link; new.cv_path:=old.cv_path; new.extra_paths:=old.extra_paths;
 end if;
 new.updated_at:=now(); return new;
end $$;
drop trigger if exists protect_app on job_applications;
create trigger protect_app before insert or update on job_applications for each row execute function protect_app();

create table if not exists jobseeker_profiles(
 id uuid primary key references profiles(id) on delete cascade,
 headline text, qualifications text, experience text, skills text, portfolio_link text, cv_path text,
 updated_at timestamptz not null default now());
alter table jobseeker_profiles enable row level security;
create policy "jsp own" on jobseeker_profiles for all using (id=auth.uid() or is_admin()) with check (id=auth.uid());

create table if not exists saved_jobs(
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 job_id uuid not null references jobs(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,job_id));
alter table saved_jobs enable row level security;
create policy "saved own" on saved_jobs for all using (user_id=auth.uid()) with check (user_id=auth.uid());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('cvs','cvs',false,10485760,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "cvs add" on storage.objects for insert to authenticated with check (bucket_id='cvs' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "cvs read own" on storage.objects for select to authenticated using (bucket_id='cvs' and ((storage.foldername(name))[1]=auth.uid()::text or is_admin()));
create policy "cvs read employer" on storage.objects for select to authenticated using (bucket_id='cvs' and exists(select 1 from job_applications a join jobs j on j.id=a.job_id where j.employer=auth.uid() and (a.cv_path=name or name=any(a.extra_paths))));
create policy "cvs delete own" on storage.objects for delete to authenticated using (bucket_id='cvs' and (storage.foldername(name))[1]=auth.uid()::text);

alter table reports drop constraint if exists reports_target_type_check;
alter table reports add constraint reports_target_type_check check (target_type in ('review','profile','post','social_post','job'));
