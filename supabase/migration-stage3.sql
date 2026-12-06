-- Cytadel stage 3. Run ONCE in Supabase SQL Editor, after migration-stage2.sql.
alter table profiles add column if not exists current_mode text not null default 'personal' check (current_mode in ('personal','professional'));
update profiles set current_mode='professional' where is_professional;
alter table verification_requests drop constraint if exists verification_requests_kind_check;
alter table verification_requests add constraint verification_requests_kind_check check (kind in ('certificate','identity','professional','business','trade'));
alter table verification_requests add column if not exists seen boolean not null default false;
