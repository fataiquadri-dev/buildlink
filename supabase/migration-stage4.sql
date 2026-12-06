-- Cytadel stage 4. Run ONCE in Supabase SQL Editor, after migration-stage3.sql.
-- Turns on realtime updates for the posts table, so the homepage feed updates live.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='posts') then
    alter publication supabase_realtime add table posts;
  end if;
end $$;
