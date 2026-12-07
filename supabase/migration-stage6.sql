-- Cytadel stage 6. Run ONCE in Supabase SQL Editor, after migration-stage5.sql.
alter table social_posts add column if not exists location text;
