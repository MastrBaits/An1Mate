# User profiles

Profiles use Supabase Auth for Google and email/password sign-in. Watched
episodes and My List are stored per Supabase user and synced across devices.
Signed-out watch history and list data continue to use this browser's local
storage; the first sign-in imports that local data when the new account has no
saved data of its own. Continue Watching is shown only while signed in and only
uses the active account's saved episode progress.

## Configure Supabase

1. Create a Supabase project and copy its project URL and publishable/anon key
   into `.env.local`, following the names in `.env.example`. Never use a
   service-role key in the browser.
2. Run the SQL migrations in `supabase/migrations/`, in timestamp order, in the
   Supabase SQL Editor. The tables use row-level security. The profile migration
   also creates the public avatar bucket with per-user upload restrictions.
   The XP migration enables the public leaderboard, stores one XP award per
   completed episode, and grants 100 XP per claim. The public leaderboard view
   exposes only usernames, avatars, and XP. Level 2 starts at 1,000 XP; each
   following level requires 1,000 more XP than the previous one. The anime
   comments migration creates public, anime-specific comment threads; posting
   requires a signed-in account.
3. In Supabase Auth, enable email/password sign-in. To enable Gmail/Google
   sign-in, enable the Google provider and add its client ID and secret from
   Google Cloud. Set the provider callback URL in Google to your project's
   `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Set the Supabase Auth site URL to your app URL and add the local and
   deployed `/profile` URLs to the allowed redirect URLs, such as
   `http://localhost:3000/profile` and `https://your-domain.example/profile`.
5. Restart the app after setting environment variables.

The profile page is available at `/profile` and the leaderboard at
`/leaderboard`. Signed-in users can claim XP after finishing an episode;
third-party embedded players do not provide a reliable completion event, so
the viewer must confirm completion. Email accounts may require email
confirmation depending on the Supabase Auth email settings.

Anime comments appear on each anime's detail and watch pages. Comments are
shared between matching AniList and TMDB pages by using the TMDB series or movie
ID when available; AniList-only titles use their AniList ID. Signed-in users
can post comments up to 1,000 characters, and the latest 100 comments are
displayed.

## Manga

The Manga section at `/manga` provides a searchable, filterable catalog using
AniList metadata. Manga detail pages link to search results at MANGA Plus by
SHUEISHA, VIZ, and Kodansha so readers can find official editions. Publisher
availability varies by title and region; chapters are read on the publisher's
site, not hosted by An1Mate. Manga can be added to the Manga section of My List.
Readers can save their last-read chapter on a manga detail page and resume from
the Continue Reading shelf on `/manga`; signed-in progress syncs with the
profile.