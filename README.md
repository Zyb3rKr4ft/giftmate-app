# GiftMate

**Find your GiftMate. Gift someone. Feel loved.**

GiftMate is a standalone gift-exchange app. It has its own Next.js app, Supabase database/auth/storage, and deployment domain at `https://giftmate.myng.net`. It is not part of Hushly and must use its own Supabase project.

## Build progress

| Step | Scope | Status |
| --- | --- | --- |
| 1 | Auth, profiles, events, Supabase schema and access policies | Complete |
| 2 | Join flow, public event pages, creation wizard, profile/wishlist | Complete |
| 3 | Host-only server pairing, odd-participant groups, repeat/family avoidance | Complete |
| 4 | Notifications, gift status, host tools, and private chat implementation | Partial — `/chat/[pairId]` is not currently mounted |
| 5 | Brand polish, social previews, PWA shell, responsive pages and deployment docs | Partial — production build/lint is blocked by the chat route issue |

## Run locally

Requirements: Node.js 18.17 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Without Supabase environment values, GiftMate runs in a read-only preview mode with sample event cards and public event pages. Sign-in, joining, event creation, chat, and pairing require your GiftMate Supabase project.

The branded 1200×630 social image, 512×512 app icon, favicon, manifest, and responsive layout are included in `public/`.

## Create and connect a new Supabase project

1. In the Supabase dashboard, create a **new project named GiftMate**. Do not select or reuse Hushly’s Supabase project.
2. In **Project Settings → API**, copy the project URL and public anon key into `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SITE_URL=https://giftmate.myng.net
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

3. Keep the service-role key private. It is not a browser variable; the included seed script needs it locally. Do not put it in `NEXT_PUBLIC_*` variables or Vercel’s client environment.
4. Install/use the Supabase CLI, authenticate, link the new project, and apply the database migrations:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_GIFTMATE_PROJECT_REF
   npx supabase db push
   ```

   The migrations create the independent GiftMate schema, storage buckets, realtime chat publication, private profile/pair policies, and server-only pairing/host RPCs.
   Apply these migrations before launching the production app. Event pages are dynamically rendered (not fetched during the Vercel build), and public event cards have a safe table-query fallback if the public listing RPC migration is not yet in Supabase.
5. In **Authentication → URL Configuration**, set the site URL to `https://giftmate.myng.net` and add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://giftmate.myng.net/auth/callback`
6. In **Authentication → Providers**, enable email/password and Google. For Google, configure a Google OAuth web client and add the callback URL shown by Supabase’s Google provider setup page. Use that provider’s client ID/secret only in Supabase; the app uses Supabase OAuth.
7. Deploy the pairing Edge Function:

   ```bash
   npx supabase functions deploy pair-users --no-verify-jwt
   ```

   The function validates the bearer session itself, checks the authenticated host, then calls the transactional `service_role` RPC. Supabase normally injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into Edge Functions. If your project does not expose them, set them as Edge Function secrets in the Supabase dashboard/CLI. Never put the service-role key in the Next.js browser environment.
8. Restart `npm run dev`; the event browse, join, auth, profile, and host routes will now use Supabase.

## Seed the demo exchange and test pairing

Use an ephemeral password that you choose for local testing. The script creates 10 demo auth users and profiles, enrolls all 10 as approved guests in **Community Christmas Gift Exchange 2026**, and sets its join deadline in the past so pairing can be tested immediately.

Add these private values to `.env.local` (do not commit that file):

```dotenv
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
DEMO_USER_PASSWORD=CHOOSE_A_PRIVATE_TEMPORARY_PASSWORD
```

Then run:

```bash
npm run seed
```

Sign in as `demo.giftmate.01@example.com` with the temporary password, open `/event/community-christmas-2026/admin`, approve any pending guests if applicable, then choose **Shuffle & pair now** and confirm “Are you sure? This cannot be undone.” The demo seed includes 10 guests, so it forms five pairs. For any odd-sized event of five or more approved guests, the pairing transaction creates one group of three and pairs everyone else; no one is left alone. Re-running the seed resets that demo event’s pairings and restores its approved guest list.

## Deploy to Vercel and connect the domain

1. Push this standalone `giftmate` project to its own GitHub repository and import that repository into Vercel.
2. In Vercel **Project Settings → Environment Variables**, set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for Production and Preview as appropriate. Do not expose the Supabase service-role key.
3. Deploy. The production build command is `npm run build`; Vercel detects the Next.js output automatically.
4. In Vercel **Project Settings → Domains**, add `giftmate.myng.net`. Use the DNS records Vercel displays for the domain’s current DNS provider (typically a CNAME for a subdomain), then wait for Vercel to verify DNS and provision HTTPS.
5. Confirm the production URL and callback URL in Supabase Auth are both `https://giftmate.myng.net`; Google OAuth must also include the Supabase callback URL configured in its provider settings.

`metadataBase`, Open Graph, and Twitter metadata are set to the production domain. The social card points to `/og-image.png`, and the favicon/app icon are GiftMate assets rather than framework defaults.

## Capacitor readiness

The app includes `capacitor.config.ts` with the GiftMate app ID/name and the production HTTPS origin. When native packaging is started, install/configure Capacitor CLI and the Android/iOS platform packages, then use the hosted GiftMate origin for the webview. The app’s auth, chat, and event flows use HTTPS Supabase APIs and do not depend on a Hushly native project.

## Routes

- `/` landing page and featured live events
- `/events`, `/event/[slug]`, `/event/[slug]/admin`
- `/create-event`, `/dashboard`, `/inbox`
- `/profile`, `/auth/login`, `/auth/signup`
- `/privacy`, `/terms`

The intended `/chat/[pairId]` page implementation is present but is not mounted as a Next.js route; requests currently return 404. The pairing endpoint is `supabase/functions/pair-users/index.ts`; its random shuffle and membership assignment run server-side only. Private pair photos use the non-public `giftmate-chat` bucket and authenticated Storage downloads rather than public image URLs.

## Known release blockers

- `npm run lint` currently fails on an unused local in the unmounted chat page. That page also needs its dynamic route directory corrected before the private chat route can be tested.
- `npm audit --omit=dev` reports one critical and one high-severity production dependency advisory in the requested Next.js 14 line and its nested PostCSS. Next.js 14.2.35 is the latest 14.2 patch available here; npm reports its automatic security fix as a breaking upgrade to Next.js 16. Review the project’s Next.js major-version requirement and resolve this before production launch.
