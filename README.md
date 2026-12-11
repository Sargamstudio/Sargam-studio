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
- Supabase-backed singer discovery, follow relationships and Moment posts/interactions where the database schema and policies are installed.\n- Private one-to-one messages with recipient/sender-only Row Level Security and live message updates.
- Private cloud recording upload/playback flow, subject to the Supabase Storage bucket and policies being configured.
- Capacitor Android wrapper and an Android APK build workflow.
- PWA manifest/service-worker files for supported browsers. The product is intended to be used online; offline functionality is not a project requirement.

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

The current prototype is not a full StarMaker replacement. A licensed karaoke catalogue and timed lyrics, production-grade pitch correction/audio effects, synchronized duet/video recording, reliable live rooms, chat and notifications, moderation/reporting/blocking, account deletion, payment gateway and coin-recharge fulfillment still require implementation, testing, and/or third-party services. Music must be properly licensed before public distribution.

## Local preview

Serve the repository root over localhost (for example, python -m http.server 8000) and open http://localhost:8000. Allow microphone access when recording.