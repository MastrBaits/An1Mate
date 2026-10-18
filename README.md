# User profiles

Profiles use Supabase Auth for Google and email/password sign-in. Watched
episodes and My List are stored per Supabase user and synced across devices.
Signed-out watch history and list data continue to use this browser's local
storage; the first sign-in imports that local data when the new account has no
saved data of its own.

## Configure Supabase

1. Create a Supabase project and copy its project URL and publishable/anon key
   into `.env.local`, following the names in `.env.example`. Never use a
   service-role key in the browser.
2. Run both SQL migrations in `supabase/migrations/`, in timestamp order, in the
   Supabase SQL Editor. The tables use row-level security so users can only
   access their own records. The profile migration also creates the public
   avatar bucket with per-user upload restrictions.
3. In Supabase Auth, enable email/password sign-in. To enable Gmail/Google
   sign-in, enable the Google provider and add its client ID and secret from
   Google Cloud. Set the provider callback URL in Google to your project's
   `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Set the Supabase Auth site URL to your app URL and add the local and
   deployed `/profile` URLs to the allowed redirect URLs, such as
   `http://localhost:3000/profile` and `https://your-domain.example/profile`.
5. Restart the app after setting environment variables.

The profile page is available at `/profile`. Email accounts may require email
confirmation depending on the Supabase Auth email settings.