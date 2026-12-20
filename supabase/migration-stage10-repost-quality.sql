-- Cytadel stage 10. Run ONCE in Supabase SQL Editor (safe to run again).
-- 1) Reposts: lets users repost to their own feed
alter table social_posts add column if not exists repost_of uuid references social_posts(id) on delete set null;
create index if not exists social_posts_repost_idx on social_posts(repost_of);
create unique index if not exists social_posts_one_repost on social_posts(author,repost_of) where repost_of is not null;
-- 2) Original-quality photos: raise the photo size limit from 5 MB to 25 MB
update storage.buckets set file_size_limit=26214400 where id='media';
