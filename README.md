# Sargam Studio

Sargam Studio is an original, mobile-first singing and social-music app prototype. It is inspired by common karaoke-app workflows and does not use StarMaker's branding, source code, proprietary assets, or commercial song catalogue.

## Open the online app

GitHub Pages: https://sargamstudio.github.io/Sargam-studio/

The GitHub Pages deployment workflow completed successfully on 11 December 2026. The repository's deployment action reports success; open the link above in Chrome to test the site.

## Current prototype features

- First-launch language selection, with Hindi and several Indian languages available in the interface.
- Moment-style home, song discovery/search, Party, Sing, Message and profile navigation.
- Demo song catalogue; these are placeholders, not licensed karaoke tracks.
- Browser microphone recording, playback and local audio download (microphone access requires HTTPS and user permission).
- Supabase email/password authentication UI, session handling and account screens.
- Supabase-backed singer discovery, follow relationships and Moment posts/interactions where the database schema and policies are installed.
- Private one-to-one messages with recipient/sender-only Row Level Security and live message updates.
- Account deletion through a JWT-verified Supabase Edge Function; it removes owned Storage objects before deleting the Auth user.
- Admin moderation screen for approved admins/moderators to review reports, dismiss them, or remove a reported Moment. Actions are audited.
- Private cloud recording upload/playback flow, subject to the Supabase Storage bucket and policies being configured.
- Capacitor Android wrapper and an Android APK build workflow.
- PWA manifest/service-worker files for supported browsers. The product is intended to be used online; offline functionality is not a project requirement.

### Party live audio

- Party room membership and private Realtime Broadcast/Presence channels are protected by Row Level Security.
- Live audio uses browser WebRTC with STUN by default. Some mobile/carrier networks require a TURN relay; configure `turnServers` in `config.js` with your TURN provider's ICE server details for reliable cross-network audio. Do not publish long-lived TURN credentials in a public repository; use short-lived credentials from a backend for production.
- The website can create/join rooms and show presence, but real two-device audio must be tested on separate networks before calling the live room production-ready.

### Coin recharge and payment safety

- Recharge buttons now open Razorpay Checkout through the JWT-protected `sargam-recharge` Edge Function.
- The server verifies the Razorpay signature and confirms the captured payment amount before calling the restricted, idempotent wallet-credit function. Browser users cannot directly write wallet balances.
- To enable real payments, add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as Supabase Edge Function secrets for this project. Never put the secret in `config.js`, GitHub, or chat. Until those merchant API keys are configured, the recharge endpoint intentionally returns a clear disabled message and does not charge anyone.
- A live payment has not been tested because merchant credentials and account activation are not available in this workspace.

## Android APK

The repository includes .github/workflows/android-apk.yml. It builds a debug APK and uploads it as a GitHub Actions artifact when manually run or when the configured app files change. A successful website deployment does not itself mean that a new APK has been built. Debug APKs are for testing, not Play Store release.

## Supabase setup and safety

The frontend uses the Supabase project URL and browser-safe publishable key in config.js. Never put a Supabase secret or service-role key in frontend code or a public repository.

Before real users or recordings are invited:
1. Confirm the SQL schema and migrations have been applied.
2. Confirm the private recordings Storage bucket and owner-scoped policies exist.
3. Configure the Auth site URL and redirect URLs to the deployed GitHub Pages URL.
4. Test signup, email confirmation, password reset, sign-in, sign-out, and data access with separate test accounts.
5. Verify Row Level Security for every table and storage object.

Phone OTP requires the Supabase Phone provider and an SMS provider to be configured. Social login requires provider credentials. Neither should be described as production-ready until tested end to end.

## Not yet production-complete

The current prototype is not a full StarMaker replacement. A licensed karaoke catalogue and timed lyrics, production-grade pitch correction/audio effects, synchronized duet/video recording, reliable live rooms, chat and notifications, a production admin workflow for user suspension/appeals, account deletion verification, payment gateway and coin-recharge fulfillment still require further implementation, testing, and/or third-party services. Music must be properly licensed before public distribution.

## Local preview

Serve the repository root over localhost (for example, python -m http.server 8000) and open http://localhost:8000. Allow microphone access when recording.

## Account deletion and admin access

- Signed-in users can open the account menu and choose **Delete Account**. They must type the exact confirmation phrase before the server-side function removes their cloud Storage files and deletes their Auth account. Device-only recordings in that browser are not removed.
- The `sargam-account-admin` Edge Function is deployed with JWT verification enabled. Never put the service-role key in the website.
- The Admin Moderation panel is visible only to users with a row in `public.user_roles`. To assign the first admin, sign in to Supabase SQL Editor as the project owner and run the following after replacing the email with the owner's Sargam Studio login email:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where lower(email) = lower('OWNER_LOGIN_EMAIL')
on conflict (user_id) do update set role = excluded.role;
```

- Admin/moderator roles are intentionally not assignable from the public app. The panel supports viewing reports, marking them reviewed, dismissing them, and deleting reported Moment posts. More advanced user suspension and appeal workflows are not yet implemented.
