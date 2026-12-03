# BuildLink (front-end demo)

Static website. No build step. Open index.html, or publish on GitHub Pages:
Settings > Pages > Deploy from branch > main > / (root).

Files: index.html, css/style.css, js/data.js (sample listings), js/app.js (pages and logic).

Demo only: accounts, posts, enquiries and reviews are stored in the visitor's browser (localStorage), so nobody else sees them.
Admin demo login: admin@buildlink.ng / admin123 (change before real use; real admin needs a backend).
Replace the sample contact details in index.html. Sample listings and phone numbers are fictional.

Next step for a real launch: add a backend (for example Supabase or Firebase) for authentication, database, file uploads,
email notifications and secure document storage, then replace the localStorage calls in app.js.
