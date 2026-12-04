# Cytadel setup (about 15 minutes, free)

1. Create a free project at supabase.com.
2. SQL Editor > New query > paste all of supabase/schema.sql > Run. (Creates tables, security rules and the photo bucket.)
3. Project Settings > API: copy the Project URL and the anon public key into js/config.js.
4. Authentication > URL Configuration: set Site URL to your GitHub Pages address (for example https://yourname.github.io/cytadel/).
5. Upload this whole folder to your GitHub repo. Settings > Pages > Deploy from branch > main > root.
6. Make yourself admin: register on the site, then in Supabase SQL Editor run:
   update profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL');
7. Optional: Authentication > SMTP Settings, to send confirmation emails from your own address (the free default has a low email limit).

Notes
- Professionals sign in with "Log in as a professional", clients with "Log in as a client". Admin can use either.
- Phone verification, ID/document verification, payments and live chat are not included yet. Documents must go in a private bucket when added.
- Contact details in the footer (index.html) are placeholders. Replace them.
