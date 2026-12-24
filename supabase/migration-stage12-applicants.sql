-- Cytadel stage 12. Run ONCE in Supabase SQL Editor (safe to run again).
-- Lets an employer open the profile of anyone who applied to their job.
drop policy if exists "profiles read" on profiles;
create policy "profiles read" on profiles for select using (
 (is_professional and not hidden) or id=auth.uid() or is_admin()
 or exists(select 1 from social_posts s where s.author=profiles.id)
 or exists(select 1 from post_comments c where c.author=profiles.id)
 or exists(select 1 from post_likes l where l.user_id=profiles.id)
 or exists(select 1 from follows f where f.follower=profiles.id or f.followee=profiles.id)
 or exists(select 1 from job_applications a join jobs j on j.id=a.job_id where a.applicant=profiles.id and j.employer=auth.uid())
 or exists(select 1 from conversations v where (v.user_a=auth.uid() and v.user_b=profiles.id) or (v.user_b=auth.uid() and v.user_a=profiles.id)));
-- Lets an employer read the CV profile that an applicant chose to submit
drop policy if exists "jsp employer read" on jobseeker_profiles;
create policy "jsp employer read" on jobseeker_profiles for select using (exists(select 1 from job_applications a join jobs j on j.id=a.job_id where a.applicant=jobseeker_profiles.id and j.employer=auth.uid()));
