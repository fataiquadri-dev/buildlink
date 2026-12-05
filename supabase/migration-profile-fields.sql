-- Run ONCE in Supabase SQL Editor (after migration-single-account.sql).
alter table profiles add column if not exists years_experience int check (years_experience between 0 and 70);
alter table profiles add column if not exists services text;
alter table profiles add column if not exists specialisations text;
alter table profiles add column if not exists qualifications text;
alter table profiles add column if not exists registration text;
alter table profiles add column if not exists areas text;
alter table profiles add column if not exists whatsapp text;
alter table profiles add column if not exists is_company boolean not null default false;
alter table profiles add column if not exists show_contact boolean not null default true;
alter table profiles add column if not exists availability text not null default 'available' check (availability in ('available','consultation','engaged','unavailable'));
alter table enquiries add column if not exists service_needed text;
alter table enquiries add column if not exists start_date date;
alter table enquiries add column if not exists budget text;
