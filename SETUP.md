# Cytadel setup

## Database (Supabase SQL Editor, run each file ONCE, in this order)
1. supabase/schema.sql
2. supabase/migration-single-account.sql
3. supabase/migration-profile-fields.sql
4. supabase/migration-stage2.sql   (verification, private contacts, reviews, enquiries, admin tools)
5. supabase/migration-stage3.sql   (personal/professional mode switch, certificate verification)
6. supabase/migration-stage4.sql   (live homepage feed)
7. supabase/migration-stage5.sql   (social feed posts, likes, comments)
8. supabase/migration-stage6.sql   (optional post location field)
10. supabase/migration-stage8-messages.sql   (direct messages, blocks, private chat photos, visible post authors)
9. supabase/migration-stage7-jobs.sql   (Jobs marketplace: jobs, applications, private CV storage)

## Site
- js/config.js: your Supabase URL and anon key (keep your existing file when updating).
- Authentication > URL Configuration: Site URL = your live address; add the same address + /** to Redirect URLs.
- Make yourself admin after registering (SQL Editor):
  update profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL');

## Before real users
- Turn "Confirm email" back ON (Authentication > Sign In / Providers > Email).
- Replace hello@cytadel.example and the phone number in index.html, js/app.js (terms and privacy pages).
- Have a Nigerian lawyer review the Terms and Privacy text in js/app.js.
- Backups: Supabase > Database > Backups. Check what your plan includes, and export your data regularly.

## Optional email notifications (enquiry received, reply received)
1. Create a Resend account (resend.com) and an API key. A verified sending domain is needed to email other people.
2. Supabase > Edge Functions > create function "notify-enquiry", paste supabase/functions/notify-enquiry/index.ts.
3. Edge Functions > Secrets: RESEND_API_KEY, FROM_EMAIL (for example "Cytadel <hello@yourdomain>"), SITE_URL.
4. Database > Webhooks > create webhook on table "enquiries", events Insert and Update, type Edge Function, pick notify-enquiry.

## Accounts and verification
One account type. Anyone can hire; from the dashboard anyone can add a professional profile.
Verification: documents go to a private bucket and are opened only by admins (Admin panel > Verification requests).
Automatic NIN checking needs a paid identity-verification provider and a server function. It is not included.

## Cytadel AI and video posts (stage 9)
1. Run supabase/migration-stage9-ai-video.sql once in the Supabase SQL Editor.
2. Get a Gemini API key from Google AI Studio (aistudio.google.com).
3. Vercel > your project > Settings > Environment Variables, add: GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY (same values as js/config.js). Optional: GEMINI_MODEL (a model name shown in AI Studio), AI_DAILY_LIMIT (default 40 questions per user per day).
4. Redeploy (push any change, or Deployments > Redeploy). Environment variables only apply to new deployments.
The key stays on the server in api/ai.js and is never sent to the browser.


## Stage 10 (reposts and original-quality photos)
Run supabase/migration-stage10-repost-quality.sql once in the Supabase SQL Editor. Reposts work without it (they copy the post), but the SQL makes them proper reposts and allows full-size photos.

## Stage 11 (follow, saved posts, member profiles, messages repair)
Run supabase/migration-stage11-profiles-follow-messages.sql once in the Supabase SQL Editor.

## Stage 12 (applicants)
Run supabase/migration-stage12-applicants.sql once (needs stage 11 first).

## Stage 13 (job photos and old job posts)
Run supabase/migration-stage13-job-photos.sql once.
