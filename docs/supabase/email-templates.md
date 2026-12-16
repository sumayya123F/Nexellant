# Nexellant's sign-up emails (Supabase)

Nexellant signs people up with a code it emails them, with no password. Supabase sends those emails, and by default
they say "Confirm your signup" or "Magic Link" and contain only a link. Change two templates once so the email says
**Nexellant** and shows the **code**.

Where: Supabase → your project → **Authentication** → **Emails** → **Templates**.

## 1. "Confirm signup" (someone new taps Sign up)

Subject:

    Your Nexellant sign-up code

Message body (paste all of it):

    <h2>Welcome to Nexellant!</h2>
    <p>Your Nexellant sign-up code is:</p>
    <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
    <p>Type it on the Nexellant page to finish signing up. It works for one hour.</p>
    <p>Or tap this link on the same device: <a href="{{ .ConfirmationURL }}">Finish signing up</a></p>
    <p>If you didn't sign up for Nexellant, you can ignore this email.</p>

## 2. "Magic Link" (someone with an account taps Email me a code)

Subject:

    Your Nexellant code

Message body:

    <h2>Welcome back to Nexellant!</h2>
    <p>Your Nexellant code is:</p>
    <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
    <p>Type it on the Nexellant page to sign in. It works for one hour.</p>
    <p>Or tap this link on the same device: <a href="{{ .ConfirmationURL }}">Sign in</a></p>
    <p>If you didn't ask for this, you can ignore this email.</p>

Tap **Save** after each one.

## Notes
- Code length: Authentication → **Providers** → **Email** → "Email OTP Length" should be **6** (the default).
- Until the templates are changed, the email has only the link. The link still works: it signs the person in.
- The email comes from Supabase's address. To send it from your own address (for example noreply@your-domain),
  add your own SMTP in Authentication → **Emails** → **SMTP Settings**. That also lifts Supabase's limit of a few
  emails an hour.
