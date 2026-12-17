# Nexellant sign-up (Supabase)

Nexellant accounts work like Duolingo's: a name, any email (it doesn't have to be real) and a password the player makes
up. Nexellant never sends emails, so no SMTP and no email templates are needed. Change one setting once:

1. Open Supabase → your project → **Authentication** → **Sign In / Providers** → **Email**.
2. Keep **Enable Email provider** on.
3. Switch **off "Confirm email"**.
4. Tap **Save**.

That's all. While "Confirm email" is on, Supabase waits for an email check that never comes, and Nexellant's sign-up
says: "Sign-up isn't switched on yet on Nexellant's side."

## Notes
- Passwords need 6 or more letters or numbers (Supabase's default, under the same Email settings).
- There's no "Forgot password?": a made-up email can't receive anything. Signed-in players can change their password
  on the Profile page.
- If Supabase refuses a made-up email ("email address is invalid"), it's checking that the email's domain exists. A
  made-up name at a real domain (like yourname@mail.com) works.
