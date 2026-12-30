# Security

How this website protects its visitors and staff, what the people running it must do, and how to report a problem.

## Reporting a problem

Please write to **33coffeecorner@gmail.com** with "Security" in the subject. Do not open a public issue, and do not post details anywhere before the problem is fixed.

Include what you found, the address of the page, the steps to repeat it and what someone could do with it. Please do not look at, change or delete other people's data, do not send large amounts of traffic, and stop as soon as you have shown that the problem is real.

**For whoever receives a report:** reply that it arrived, repeat the problem on a local copy, and fix the most serious ones first. If personal data may have been seen by others, find out what and whose, and get advice on whom you must inform. If a key may have leaked, replace it before anything else ("Replacing a key" in [DEPLOYMENT.md](DEPLOYMENT.md#m-maintenance)).

Only the version that is live receives fixes.

## What is protected

| Data | Where it is |
| --- | --- |
| Visitors' names, emails, phone numbers and messages | Database. Also in Resend's records, for emails that were sent. |
| Staff names, emails and password hashes | Database |
| Keys of outside services | Netlify's environment variables only |
| Uploaded images | R2. They are public by design. |

## How it is protected

**Staff access**

- There is no public sign-up. The first account is made from the command line, and Super Admins invite the rest.
- Every admin page, action and download checks the session and the permission on the server, before it does anything. Hiding a menu item is only for convenience. The early redirect in `src/proxy.ts` is too.
- `tests/integration/security.test.ts` calls every admin action as a stranger and as staff without the permission. It fails if a new action is missing from its list.
- Nobody can change their own role, give a role with more access than their own, or change an account that has more access. The last Super Admin cannot be removed.
- Every change is written to the activity log.

**Passwords and sessions** (Better Auth)

- Passwords need 12 characters, and ones that are easy to guess are refused. Only a scrypt hash is stored.
- Sign-in stops after 10 wrong attempts per account in 15 minutes, and 10 per address in a minute. Answers do not reveal whether an account exists.
- Sessions last 7 days and are checked in the database on every request, so disabling an account works at once. Cookies are `HttpOnly`, `SameSite=Lax` and, on the live site, `Secure`.
- Only the six sign-in addresses that the site uses are open. The others that Better Auth offers answer 404.

**Input**

- All input is checked with Zod on the server, whatever the form did in the browser.
- Database queries go through Drizzle, which keeps values apart from SQL.
- Rich text is cleaned when it is saved and again when it is shown. Visitors' text is always escaped.
- CSV exports cannot run formulas that a visitor typed.
- Public forms have a hidden trap field, a limit of 5 messages per address in 10 minutes, and optionally Turnstile.
- Two people cannot book the same time, because the database itself refuses it.

**Uploads**

- Staff upload straight to R2 with a signed address for one file of one type and size, which works for five minutes.
- The server opens each file, accepts only JPEG, PNG, WebP and AVIF, and saves a new WebP copy. That removes hidden data such as GPS, and anything that is not a picture. SVG is refused because it can carry scripts.

**In the browser**

- A content security policy limits where scripts, images and connections may come from. Staff pages use a new nonce for each request. Public pages are built ahead of time and cannot have one, so their policy allows inline scripts.
- The site also sends HSTS, `nosniff`, a referrer policy, a permissions policy, and a ban on being shown inside other sites.
- OneSignal's script loads only on the staff account page. The Google map loads only when a visitor asks for it.

**Secrets and logs**

- Secrets exist only as environment variables. `.env` files are ignored by Git, except `.env.example`, which has no real values.
- The live site refuses to start with development settings.
- Values are removed from database errors before they can be logged, so the hosting log does not fill with visitors' details.
- Push messages contain no personal details, because they show on lock screens.

## Known limits

- **There is no two-step sign-in.** Staff should use a long password that they use nowhere else. Better Auth has a plugin for it if it is wanted later.
- Someone who knows a staff email can keep that account locked by guessing wrong on purpose. A password reset unlocks it.
- Uploaded files are public to anyone with the address, also before they appear on a page.
- OneSignal cannot prove that a browser belongs to the staff member it names, which is another reason why push messages say so little.

## Rules for developers

1. Never commit a secret. If it happens, replace the secret. Deleting the commit is not enough.
2. Wrap every admin action in `staffAction` with a permission, start every admin page with `requireStaffPage`, and give every admin route `respond`, `requirePermission` and, if it changes something, `assertSameOrigin`. Then add the action to the list in `security.test.ts`.
3. Check input on the server with Zod, even if the form already did.
4. Do not write names, emails, messages, tokens or passwords to the console.
5. Never use live data or live keys in development or in tests.
6. Open a Better Auth address only when a feature needs it, in `src/app/api/auth/[...all]/route.ts`.
7. A new outside service has to be allowed in `src/security-headers.ts`. Allow only the pages that need it.

## Rules for the people running the site

- Everyone has their own account. Disable it on the day someone leaves.
- Give the lowest role that is enough. Editors cannot see enquiries or bookings.
- Use two-step sign-in on GitHub, Netlify, Neon, Cloudflare, Resend, OneSignal and the domain registrar.
- Archive old enquiries and appointments and delete them for good when they are no longer needed. That also removes the notes and email records.
- Treat backup files and CSV exports like the visitors' data they contain.

The yearly checklist is in [DEPLOYMENT.md](DEPLOYMENT.md#l-security-checklist).
