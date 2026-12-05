# Cytadel setup

1. Supabase: SQL Editor > run supabase/schema.sql once, then supabase/migration-single-account.sql once.
2. js/config.js: paste your Supabase URL and anon key (keep your existing file when updating).
3. Authentication > URL Configuration: Site URL = your live address (Vercel). Add the same address with /** to Redirect URLs.
4. Make yourself admin (after registering), in SQL Editor:
   update profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL');

Accounts: one account type. Anyone can hire and buy; from the dashboard they can set up a professional profile (portfolio, enquiries, verification).
