# Sargam Studio — mobile-first singing app starter

This is an original karaoke/social-singing app starter inspired by common singing-app workflows. It does not copy StarMaker's source code, branding, proprietary assets, or commercial song catalogue.

## Included in this build

- Mobile-first home, discover, singing and profile screens
- Searchable starter/demo song catalogue (not commercial tracks)
- Browser microphone recording, playback and local audio download
- Email/password signup, sign-in, password reset, phone OTP signup/sign-in UI wired to Supabase Auth
- Session persistence and sign-out
- Supabase SQL for profiles, recordings, Row Level Security, signup profile creation and private recording storage policies
- PWA manifest and service worker for supported browsers

## Run a local preview

1. Unzip the project.
2. Serve the folder on localhost (microphone and service worker require localhost or HTTPS):
   `python -m http.server 8000`
3. Open `http://localhost:8000` in Chrome and allow microphone access when you press Record.

## Connect secure accounts (owner action required)

1. Create a Supabase project on its free tier (free-tier limits and availability can change).
2. In Supabase SQL Editor, run `supabase-schema.sql`.
3. In Supabase Storage, create a **private** bucket named `recordings`.
4. The `config.js` file is already filled with this Sargam Studio project URL and its public publishable key:

   ```js
   ```

5. Never add a `service_role` or secret key to `config.js`, frontend code, or a public repository.
6. Test signup, email confirmation, sign-in, sign-out and data access with two separate test accounts before inviting users.

The app deliberately does not send credentials anywhere until Supabase is configured. A public anon key is designed for browser use; security depends on Auth settings, RLS policies, storage policies, HTTPS and testing.

## Free hosting

Deploy the project folder to a static host such as Cloudflare Pages, Netlify or Vercel using its free tier, subject to provider limits/terms. This provides a provider subdomain (for example `your-project.pages.dev`), not a purchased custom domain. Do not publish real user data until the backend is configured and tested.

## Not yet implemented

Licensed karaoke catalogue and timed lyrics, pitch correction, studio-grade effects, video recording, duet synchronization, follows, feed, likes/comments, chat, live rooms, competitions, push notifications, reporting/blocking, admin moderation and account/data deletion workflow. These need further development, testing and (for music) appropriate rights/licences.

## Privacy notes

- Passwords are handled by Supabase Auth; this app has no password table.
- Profile rows contain public-facing fields only. Do not add private contact details to `profiles`.
- Recording metadata is private by default. Storage bucket is private and user-folder policies restrict access.
- This starter is not a security certification. Review and penetration-test policies before production use.


## Authentication status (v0.4)

- Email + password: implemented in the frontend; email confirmation and password reset depend on Supabase Auth email settings.
- Phone OTP: implemented in the frontend; hosted Supabase must have Phone provider enabled and an SMS provider configured before real OTP delivery works. For development, Supabase supports test phone numbers with fixed OTPs.
- The phone flow expects E.164 format (India example: +91XXXXXXXXXX).
- This build has not yet been deployed to a public hosting URL or fully end-to-end tested with a real email/SMS provider.


## Deployment status (v0.5)

- Supabase project URL and public publishable key are configured in `config.js`.
- The static web app is packaged for GitHub + a free static host (for example Cloudflare Pages or Vercel free tier, subject to current limits).
- It is not yet deployed to a public URL. A connected GitHub account/repository and an owner-authorized deploy step are still required.
- Do not commit any Supabase secret/service-role key.
