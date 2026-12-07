# Stray Opinions Admin

The admin panel for [Stray Opinions](https://github.com/mqheen/stray-opinions), a NYC neighborhood roast app with AI-made cats. This README is the short one. The main repo's README explains the whole system.

It reads and writes the same Supabase database as the consumer app. It is used to manage cats, images and prompt chains, and to look at usage and generation logs.

![Overview page with user, cat and vote counts, cats ranked by neighborhood, and a 14-day activity chart](docs/screenshots/overview.png)

| Browsing cats | Few-shot examples |
| --- | --- |
| ![Cats table with status, kind, neighborhood, score and publish controls](docs/screenshots/cats.png) | ![Examples table of roast and bio examples by neighborhood, with active toggles](docs/screenshots/examples.png) |

## What you can do here

- **Overview**: users, cats and votes tiles. Cats by neighborhood, ranked, with a cats/votes toggle. Activity for the last 14 days. A vote heatmap by hour and weekday. Cat of the day history. Vibe and approval breakdowns. Spotted vs AI-made.
- **Cats**: create, edit and delete. Each cat is Live or Draft, with publish and unpublish. The edit page shows the saved prompts and the list of votes.
- **Images**: create, edit and delete, with upload to Supabase Storage.
- **Chains**: read the prompt chains. Edit each step's model, prompts, temperature, max tokens and output key.
- **Mixes**: choose which chains run for a feature, with a weight and a run order.
- **Terms, Examples, Models, Providers**: create, edit and delete.
- **Requests and Responses**: read-only logs of every generation run and every LLM call, with the prompt sent, the response, tokens, latency and errors.
- **Users**: read-only, with streak and an admin badge.
- **Votes**: read-only.
- **Access**: allowed signup domains and whitelisted emails. Signup is open when both lists are empty.

Every list page has a search box that keeps its query in the URL (`?q=`), plus filters where they apply.

## How access is gated

Every route requires Google sign-in and `profiles.is_superadmin = true`. This is checked in three layers:

1. `proxy.ts` refreshes the Supabase session and redirects to `/login` if there is none. It does not look at roles.
2. The `(admin)` layout checks `is_superadmin` and refuses to render any admin page without it.
3. Row level security in the database is the backstop. Server Actions also re-check the flag before writing.

Data comes from the shared Supabase database through the RPCs `admin_users()`, `admin_stats()` and `admin_insights()`, which return nothing unless the caller is a superadmin, plus direct table reads under RLS.

The Models page shows each provider's `api_key_env` as an environment variable name only. No key value is stored or shown here. The app only needs the public Supabase URL and anon key.

## Running locally

Stack: Next.js 16 App Router, TypeScript, plain CSS, Recharts, Supabase, deployed on Vercel.

1. Copy `.env.example` to `.env.local` and fill in your Supabase URL and anon key.
2. In Supabase, under Authentication, URL Configuration, add `http://localhost:3001/auth/callback` to the redirect URLs.
3. Install and start:

   ```
   npm install
   npm run dev
   ```

   The app runs at http://localhost:3001.
4. Sign in once with Google, then make your account an admin directly in the database:

   ```sql
   update profiles set is_superadmin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

Without that flag, signing in shows a "Not authorized" page.

Built for Columbia's Designing for GenAI course.
