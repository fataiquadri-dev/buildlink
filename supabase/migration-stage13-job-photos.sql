-- Cytadel stage 13. Run ONCE in Supabase SQL Editor (safe to run again).
-- 1) Photos on jobs
alter table jobs add column if not exists images text[] not null default '{}';
alter table jobs add column if not exists from_post uuid;
create unique index if not exists jobs_from_post_idx on jobs(from_post) where from_post is not null;
-- 2) Move old "Job", "Labour request", "Graduate opportunity" and "Apprenticeship" posts into Jobs
--    so everyone applies with the full application form. (The old posts stay in the database, hidden.)
alter table jobs disable trigger protect_job;
insert into jobs(employer,title,company,description,employment_type,state,city,contact,apply_via,status,images,from_post,created_at)
select p.owner, p.title, coalesce(nullif(pr.full_name,''),'Employer'), coalesce(nullif(p.description,''),p.title),
 case p.kind when 'Labour request' then 'Temporary' when 'Graduate opportunity' then 'Graduate trainee' when 'Apprenticeship' then 'Apprenticeship' else 'Contract' end,
 p.state, p.city, p.contact, 'cytadel', 'open', coalesce(p.images,'{}'), p.id, p.created_at
from posts p join profiles pr on pr.id=p.owner
where p.kind in ('Job','Labour request','Graduate opportunity','Apprenticeship')
 and not exists (select 1 from jobs j where j.from_post=p.id);
alter table jobs enable trigger protect_job;
