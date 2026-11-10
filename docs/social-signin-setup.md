# Google and Yahoo sign-in setup

The application offers Google and Yahoo buttons on the sign-in and signup screens. New social signups are sent to the email-code screen after the provider returns. Existing social accounts sign in directly.

## Supabase Auth

1. In **Authentication → URL Configuration**, set the Site URL to `https://vimbre.com` and allow `https://vimbre.com/auth/callback`. Add the `www` callback too only if that hostname is enabled for Vimbre.
2. In **Authentication → Sign In / Providers**, enable Google and add the Google OAuth client ID and secret. Register the Supabase callback URL shown in the provider settings with Google.
3. Add Yahoo as a custom OAuth/OIDC provider with identifier `custom:yahoo`. Yahoo’s OIDC issuer is `https://api.login.yahoo.com`. Register the callback URL shown by Supabase in the Yahoo developer app, then enter Yahoo’s client ID and secret in Supabase.
4. In **Authentication → Email Templates**, replace the hosted **Confirm signup** template with `supabase/templates/confirmation.html`, and the hosted **Magic link** template with `supabase/templates/magic_link.html`. Both now include the six-digit code and the secure link.
5. Keep email confirmations enabled. The code screen verifies signup codes as `signup` and social signup codes as `email`.

The callback URL for this Supabase project is:

`https://ijyjrooarwoafkykvzjp.supabase.co/auth/v1/callback`

The provider secrets belong in Supabase and the Google/Yahoo developer dashboards. Do not put them in frontend environment variables or commit them.

Yahoo uses Supabase’s custom provider integration, so its button will show an error until that provider is configured. The same is true for Google if its credentials are not enabled yet.
