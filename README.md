# The Pixel Guild — HTML/CSS/JavaScript edition

This rebuild removes Laravel/PHP and uses static HTML, CSS and JavaScript with Supabase for authentication, PostgreSQL data and image storage. It is designed to upload to Hostinger shared hosting as static files.

## Included
- Public home, gallery, category filtering, feature detail, about and contact pages
- Larger original Pixel Guild logo and Admin Login button in the public header
- Admin login, dashboard, create/edit/delete feature, password change and password reset
- All photography form fields are optional; unpublished drafts stay private
- Public visitors can only read published features; admin actions require Supabase authentication
- Image upload is optional; image-less features use a placeholder

## 1. Create Supabase project
1. Create a project at https://supabase.com/.
2. In Project Settings → API, copy the Project URL and `anon` / publishable public key.
3. Open `assets/js/config.js` and replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_PUBLIC_KEY`
4. Never put the `service_role` secret key in browser code.

## 2. Create database and storage
1. In Supabase Dashboard, open SQL Editor.
2. Run all statements from `supabase-setup.sql`.
3. In Authentication → Users, create your admin user with your own email and a strong password.
4. In Authentication → URL Configuration, set the Site URL to your final website URL and add these Redirect URLs:
   - `https://YOUR-DOMAIN/admin/reset-password.html`
   - `http://localhost:5500/admin/reset-password.html` (local testing)
5. In Authentication settings, turn on email confirmations if you want verified admin email addresses. Configure SMTP for reliable password reset delivery.

**Security note:** The SQL policies treat any authenticated Supabase account as an admin. Do not enable public sign-up. Create admin users only from the Supabase dashboard. If you later need multiple roles, implement an explicit admin allow-list/role table before creating additional accounts. Enable MFA if available.

## 3. Test locally
The pages use JavaScript modules, so do not open them by double-clicking the HTML files. Use a local web server:
- VS Code: install Live Server, open this folder, right-click `index.html`, choose Open with Live Server.
- Or use Python if installed: open Command Prompt in this folder and run `python -m http.server 5500`; visit `http://localhost:5500`.

## 4. Upload to Hostinger
1. Back up your existing Laravel site and database first.
2. In Hostinger File Manager, open the domain's `public_html` folder.
3. Upload the contents of this ZIP's `the-pixel-guild-html` folder (not the enclosing folder) into `public_html`.
4. Make sure `index.html` is directly inside `public_html`.
5. Remove/rename old Laravel public entry files only after confirming the static site works and after taking a full backup. Do not upload `.env`, `vendor`, `storage`, or Laravel files.

## Important differences from Laravel
- Supabase is now the backend. Your existing MySQL database and Laravel records are not automatically imported.
- Export existing photography records and image files from Laravel if you have any, then import them into Supabase Storage/table.
- Contact page currently contains a placeholder; add your real public contact email before launch.
- The front end uses the Supabase JS CDN and Google Fonts, so these services require internet access.
- The public anonymous key is intended for browser use. Database and storage security depends on the included Row Level Security policies. Never expose a Supabase service-role key.
- Supabase Auth reset email requires a configured email provider/SMTP and correct redirect URLs.

## Data fields
All feature fields are nullable/optional except the database-generated ID and timestamps. Use permission/licence notes to record rights information before publishing third-party work.


## Visitor photograph submissions (added)

### Website files
- `contact.html` now includes the public Submit Your Photo form.
- `assets/js/photo-submission.js` validates JPG/PNG/WebP uploads (10 MB maximum), uploads to the private `photo-submissions` bucket and inserts a pending row.
- `admin/submissions.html` and `assets/js/submissions.js` provide an authenticated review queue. The dashboard links to it.
- Approval copies the private image to the public `photography` bucket and creates a published feature. Review permission/licence before approving.

### Supabase setup
1. Run `submission-setup.sql` in Supabase SQL Editor. It is safe to run again and does not alter `features`.
2. Check Storage: `photo-submissions` must remain **Private**.
3. Deploy the Edge Function in `supabase/functions/notify-photo-submission/` using Supabase CLI:
   - `supabase login`
   - `supabase link --project-ref ctjyzlnknrkxlypmsbcg`
   - `supabase secrets set RESEND_API_KEY=re_... RESEND_FROM="The Pixel Guild <verified-sender@your-domain>" NOTIFICATION_EMAIL=amritmishra202@gmail.com PHOTO_WEBHOOK_SECRET="a-long-random-secret"`
   - `supabase functions deploy notify-photo-submission --no-verify-jwt`
4. Configure a Database Webhook in Supabase Dashboard: Database → Webhooks → Create webhook. Table `public.photo_submissions`, event `INSERT`, type `Supabase Edge Function`, function `notify-photo-submission`. Add header `x-photo-webhook-secret` with the exact `PHOTO_WEBHOOK_SECRET` value. Save and test with a submission.
5. Resend account and verified sender domain are required. Email notifications will not send until the Edge Function is deployed, secrets are set and the Database Webhook is configured. Never put the Resend API key in browser JavaScript.

### Important security notes
- Visitor uploads are private and not publicly readable. Admins can generate short-lived signed URLs in the review page.
- Public visitors can insert only `pending` submissions; authenticated admins can review. The existing project currently treats any authenticated Supabase user as an admin, so keep public sign-ups disabled and only create trusted admin users.
- The public form includes a hidden honeypot and client-side file checks. For a public launch with significant traffic, add CAPTCHA/Turnstile and server-side rate limiting.
- The form's submit confirmation means the record and file were stored. Email alert delivery is a separate webhook configuration step.
