-- Cytadel stage 9: Cytadel AI history + video posts. Run ONCE in Supabase SQL Editor, after migration-stage8-messages.sql.
create table if not exists ai_messages(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
 role text not null check (role in ('user','assistant')),
 kind text not null default 'chat' check (kind in ('chat','post')),
 content text not null, created_at timestamptz not null default now());
create index if not exists ai_messages_user_idx on ai_messages(user_id,created_at);
alter table ai_messages enable row level security;
create policy "ai own read" on ai_messages for select using (user_id=auth.uid());
create policy "ai own add" on ai_messages for insert to authenticated with check (user_id=auth.uid());
create policy "ai own del" on ai_messages for delete using (user_id=auth.uid());
alter table social_posts add column if not exists video text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('videos','videos',true,41943040,array['video/mp4','video/webm','video/quicktime']) on conflict (id) do nothing;
create policy "videos read" on storage.objects for select using (bucket_id='videos');
create policy "videos add" on storage.objects for insert to authenticated with check (bucket_id='videos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "videos del" on storage.objects for delete to authenticated using (bucket_id='videos' and (storage.foldername(name))[1]=auth.uid()::text);
