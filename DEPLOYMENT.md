# Deploying Coffee Corner

How to put this website online from nothing, and how to look after it afterwards. It is written for a developer who has not seen the project before. For how the code works, see [ARCHITECTURE.md](ARCHITECTURE.md). For the security rules, see [SECURITY.md](SECURITY.md).

`www.example.com` stands for the real address everywhere below.

**What has been tried.** The commands for the database, backups, checks and builds in this guide were run during development, on Windows, against a local PostgreSQL 17. The dashboard steps come from each service's own documentation, read on 29 and 30 December 2026. No live accounts existed yet, so the first real deploy is also the first test of Netlify, Neon, R2, Resend and OneSignal with this site. `pnpm live:check` (step 7 of the launch) is there to find mistakes early.

## Contents

- [The launch in order](#the-launch-in-order)
- [A. Project overview](#a-project-overview)
- [B. Local development](#b-local-development)
- [C. Environment variables](#c-environment-variables)
- [D. Database: Neon](#d-database-neon)
- [E. Sign-in: Better Auth](#e-sign-in-better-auth)
- [F. Images: Cloudflare R2](#f-images-cloudflare-r2)
- [G. Email: Resend](#g-email-resend)
- [H. Push notifications: OneSignal](#h-push-notifications-onesignal)
- [I. Hosting: Netlify](#i-hosting-netlify)
- [J. Database migrations on the live site](#j-database-migrations-on-the-live-site)
- [K. Admin setup](#k-admin-setup)
- [L. Security checklist](#l-security-checklist)
- [M. Maintenance](#m-maintenance)
- [N. Troubleshooting](#n-troubleshooting)
- [O. Costs and free limits](#o-costs-and-free-limits)
- [Launch checklist](#launch-checklist)

## The launch in order

The services depend on each other, so this order avoids going back. Each step links to its section.

1. Get a domain name and let Cloudflare manage its DNS ([below](#domain-and-dns)).
2. Push the project to a **private** GitHub repository ([I](#i-hosting-netlify)).
3. Create the Neon database ([D](#d-database-neon)).
4. Create the R2 bucket ([F](#f-images-cloudflare-r2)).
5. Verify the domain in Resend ([G](#g-email-resend)).
6. Optional: Turnstile ([C](#spam-check-turnstile-optional)) and OneSignal ([H](#h-push-notifications-onesignal)).
7. Put every value in `.env.live` ([C](#c-environment-variables)) and run `pnpm live:check`. At this point only the database should still be reported: it is empty until the first deploy.
8. Create the Netlify project, add the variables, choose the region and deploy ([I](#i-hosting-netlify)).
9. Connect the domain ([I](#custom-domain-and-https)).
10. Create the first Super Admin with `pnpm live:admin` ([K](#k-admin-setup)).
11. Run `pnpm live:check --site`, then go through the [launch checklist](#launch-checklist).

### Domain and DNS

Resend needs a domain you own, and so does a public R2 bucket. It cannot be a Gmail or `netlify.app` address.

- A `.com.np` domain is free from [register.com.np](https://register.com.np/how-to-register-np-domain). It needs a scan of a citizenship document or company registration certificate, and a cover letter. The names of the DNS servers can be entered in the application.
- Other endings such as `.com` are bought from any registrar and renewed every year.

Add the domain to a free Cloudflare account, and enter the two name servers Cloudflare gives you at the registrar. **R2 can only use a custom domain that is in the same Cloudflare account.** All DNS records in this guide are then added in one place: Cloudflare > the domain > DNS.

## A. Project overview

One Next.js application holds the public website, the admin and all server code. There is no separate backend.

| Part | Used for | Needed? |
| --- | --- | --- |
| Netlify | Builds and runs the site | Yes |
| Neon (PostgreSQL) | All content, enquiries, bookings, accounts | Yes. The build also reads it. |
| Cloudflare R2 | Uploaded images | The site runs without it, but staff cannot upload images |
| Resend | Invitations, password resets, enquiry and booking emails | The site runs without it, but none of these arrive |
| Cloudflare Turnstile | Extra spam protection on the two public forms | Optional |
| OneSignal | Push notifications to staff | Optional |

Main technology: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle, Better Auth, Zod, Tiptap, Motion and Three.js. Exact versions are in [package.json](package.json).

To work on the project you need:

- Node.js 22.12 or newer
- pnpm 10. The exact version is in `package.json`, and `corepack enable` lets Node.js pick it.
- PostgreSQL 16 or newer, installed but not necessarily running. Version 17 is recommended, because its backup tools match the live database.
- Google Chrome, for the browser tests

## B. Local development

```bash
git clone <repository address>
cd coffee-corner
pnpm install
pnpm dev
```

Open http://localhost:3000. The first run creates `.env.local` with new random secrets, starts a database only for this project (port 54329, stored outside the project folder) and applies the migrations.

Then create an account. The link it prints works while `pnpm dev` is running.

```bash
pnpm admin:create --name "Full Name" --email name@example.com
```

`.env.local` sets `LOCAL_SERVICES=true`. Emails, push messages and uploads are written to `.local/` and nothing leaves the computer, so no accounts are needed to develop.

To use another PostgreSQL server, put its address in `.env.local` as `DATABASE_URL`. All other commands are listed in [README.md](README.md).

Before you push a change:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
```

## C. Environment variables

Every variable is listed in [.env.example](.env.example). `src/env.ts` checks them when the site builds and starts. If one is wrong, the build stops and names it, without printing its value.

**Never put real values in documentation, code, commits, screenshots or chat.** Use different values for development and the live site.

| Variable | Needed | Example | Where it comes from |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `postgresql://user:password@ep-name-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full` | Neon, pooled address |
| `DATABASE_URL_UNPOOLED` | Yes on Neon | The same without `-pooler` | Neon, direct address. Used for migrations. |
| `BETTER_AUTH_SECRET` | Yes | 64 random characters | Generate it, see [E](#e-sign-in-better-auth) |
| `BETTER_AUTH_URL` | Yes | `https://www.example.com` | The exact public address, without a path |
| `RESEND_API_KEY` | For email | `re_xxxxxxxx` | Resend > API Keys |
| `EMAIL_FROM` | With the key | `Coffee Corner <hello@example.com>` | An address at the domain verified in Resend |
| `R2_ENDPOINT` | For images | `https://ACCOUNT_ID.r2.cloudflarestorage.com` | Contains the Cloudflare account ID |
| `R2_BUCKET` | With R2 | `coffee-corner-media` | The bucket name |
| `R2_ACCESS_KEY_ID` | With R2 | 32 characters | The R2 API token |
| `R2_SECRET_ACCESS_KEY` | With R2 | 64 characters | The R2 API token. Shown once. |
| `MEDIA_URL` | With R2 | `https://media.example.com` | The bucket's custom domain |
| `TURNSTILE_SITE_KEY` | Optional | `0x4AAAA...` | Cloudflare > Turnstile |
| `TURNSTILE_SECRET_KEY` | With Turnstile | `0x4AAAA...` | Cloudflare > Turnstile |
| `ONESIGNAL_APP_ID` | Optional | A UUID | OneSignal > Settings > API keys and IDs |
| `ONESIGNAL_REST_API_KEY` | With OneSignal | `os_v2_app_...` | The same page, "App API key" |
| `CLIENT_IP_HEADER` | No | `x-forwarded-for` | Only for a host other than Netlify, see [below](#using-another-host) |
| `LOCAL_SERVICES`, `LOCAL_DATA_DIR` | Development only | `true`, `.local` | Leave both out on the live site. It refuses to start with `LOCAL_SERVICES`. |

**What browsers can see.** These values reach a browser, and they are not secret: `BETTER_AUTH_URL`, `MEDIA_URL` and `TURNSTILE_SITE_KEY`. Signed-in staff also receive `ONESIGNAL_APP_ID` and, inside the signed address for an upload, the R2 endpoint, bucket name and access key ID. That ID is useless without its secret. Everything else stays on the server. No variable starts with `NEXT_PUBLIC_`, so none is copied into browser code by accident.

**Changing a variable needs a new deploy.** Several of them are built into the pages and security headers.

The address that receives enquiry and booking notices is not a variable. Staff change it in the admin, under Settings > Email.

### The `.env.live` file

Two commands run on your own computer but use the live services: `pnpm live:check` and `pnpm live:admin`. They read `.env.live`, which Git ignores.

1. Copy `.env.example` to `.env.live`.
2. Fill in the live values. Leave a variable empty if you do not use that service: its example value would be treated as real.
3. Run `pnpm live:check`.
4. Import the same file into Netlify ([I](#environment-variables-on-netlify)).
5. When the launch is finished, move the file into a password manager and delete it from the computer.

`pnpm live:check` signs in to each service with the website's own code. It uploads, reads and deletes two small test files, sends one test email, and leaves nothing else behind.

| Option | What it adds |
| --- | --- |
| `--email name@example.com` | Sends the test email to a real inbox. Otherwise it goes to Resend's own test address. |
| `--site` | Also checks the published website: HTTPS, sign-in protection and security headers |

### Spam check: Turnstile (optional)

Both forms already have a hidden trap field and a limit of 5 messages per address in 10 minutes. Turnstile adds a check by Cloudflare:

1. Cloudflare > Turnstile > Add widget. Enter the domain and choose the "Managed" mode.
2. Copy the site key and secret key into the two variables, then deploy.

## D. Database: Neon

### Create it

1. Sign up at [neon.com](https://neon.com) and create a project. Choose **PostgreSQL 17** and the region **AWS Asia Pacific (Singapore)**, the closest to Nepal that Netlify also offers.
2. Open **Connect**. Copy the address with connection pooling on: it has `-pooler` in the host name. This is `DATABASE_URL`.
3. Turn pooling off and copy the address again. This is `DATABASE_URL_UNPOOLED`.
4. In both, replace everything after the `?` with `sslmode=verify-full`. The connection is equally safe with Neon's `sslmode=require`, but every start then writes a warning to the log.

**Why two addresses.** The website opens many short connections, which the pooler shares out. Migrations need one steady connection, because they hold a lock so that two deploys cannot migrate at the same time.

### Fill it

`pnpm db:migrate` creates the tables. It also adds the roles, permissions, page texts, the Barista Training Program course and the "Visit the school" appointment type, if they are missing. It never overwrites anything staff have changed. On the live site it runs as part of every deploy, so there is nothing to do by hand.

Sample content (`pnpm sample:add`) refuses to run on any database that is not on your own computer.

### Back it up

Neon keeps a history that you can go back to: 6 hours on the free plan, longer on paid plans. That covers a mistake noticed quickly. Also keep your own copy, monthly and before every risky change.

Use the **direct** address (`DATABASE_URL_UNPOOLED`) and PostgreSQL tools of version 17 or newer. Here the end of the address must be `?sslmode=require`, because these tools do not find the certificate list that `verify-full` needs.

```bash
pg_dump --format=custom --no-owner --no-acl --file=coffee-corner.dump "DIRECT_ADDRESS"
```

On Windows the tools are in `C:\Program Files\PostgreSQL\17\bin`. In PowerShell:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" --format=custom --no-owner --no-acl --file=coffee-corner.dump "DIRECT_ADDRESS"
```

The file holds visitors' names, addresses and messages. Keep it encrypted, never in the project folder, and delete old copies.

Images are not in this backup. They are in R2.

### Restore it

**From Neon's history:** Neon Console > the branch > Backup & Restore > Restore from history. Choose the time just before the mistake. This replaces the whole database, including enquiries that came in since. Neon keeps the previous state as a separate branch.

**From your own file:** restore into a new, empty Neon project first and look at it, then point the site to it by changing the two variables and deploying.

```bash
pg_restore --clean --if-exists --no-owner --no-acl --dbname="DIRECT_ADDRESS_OF_THE_NEW_DATABASE" coffee-corner.dump
```

`--clean` deletes the tables it is about to restore, so check the address twice.

## E. Sign-in: Better Auth

The settings are in `src/auth/index.ts`. Better Auth runs inside the website and keeps accounts and sessions in the same database. There is no outside account to create.

**Secret.** Generate a new one for the live site:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Changing it later signs everyone out and cancels open password links.

**Allowed address.** Sign-in only works from `BETTER_AUTH_URL`. It must match what the browser shows, including `https://` and `www`. The other form of the domain should redirect to it, which Netlify does by itself.

**Email verification.** Someone's address counts as verified when they set a password through the emailed link.

**Forgotten passwords.** `/forgot-password` emails a link that works for one hour and can be requested three times an hour. Using it signs out all devices.

**Accounts.** There is no public sign-up. The first account comes from `pnpm live:admin`, and Super Admins invite everyone else ([K](#k-admin-setup)).

**Roles** and what they may do are in the database. A Super Admin can change them under Staff > Roles.

## F. Images: Cloudflare R2

1. In the Cloudflare dashboard open **R2 object storage** and turn it on. Cloudflare asks for a payment card, also for the free allowance.
2. Create a bucket, for example `coffee-corner-media`, with the location hint Asia-Pacific. Do not choose a jurisdiction.
3. **Public address:** bucket > Settings > Custom Domains > Add, for example `media.example.com`. Cloudflare adds the DNS record. This is `MEDIA_URL`. Leave the `r2.dev` address off: it is only meant for testing and is limited.
4. **Upload permission for browsers:** bucket > Settings > CORS Policy > Add, then paste this with your own site address:

   ```json
   [
     {
       "AllowedOrigins": ["https://www.example.com"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

5. **Key:** R2 overview > Account Details > API Tokens > Manage > Create Account API token. Choose **Object Read & Write** and apply it to this bucket only. Copy the Access Key ID and the Secret Access Key. The secret is shown once.
6. The account ID is on the same overview page. `R2_ENDPOINT` is `https://ACCOUNT_ID.r2.cloudflarestorage.com`, without the bucket name.

**How uploads work.** The server gives the browser a signed address that accepts one file, of one type and size, for five minutes. The browser sends the file straight to R2. The server then opens it, checks that it is a real image, removes hidden data such as GPS, saves it as WebP under `media/` and deletes the original. The keys never leave the server.

**Test it:** `pnpm live:check` covers upload, reading, the public address, the CORS policy and deleting. After the launch, also upload a photo in the admin under Image library.

## G. Email: Resend

1. Sign up at [resend.com](https://resend.com) and add the domain under **Domains**. Choose the Tokyo region if it is offered, as the closest to Nepal.
2. Resend shows the DNS records to add: **DKIM**, which signs each message, and **SPF** with a return-path (MX) record, which says Resend may send for the domain. Copy them exactly into Cloudflare as "DNS only", and press Verify. It usually takes minutes but can take up to a day or more.
3. Add a **DMARC** record. It tells other mail services what to do with messages that fail the checks above:

   | Type | Name | Value |
   | --- | --- | --- |
   | TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:YOUR_ADDRESS` |

   After a few weeks of good reports, change `p=none` to `p=quarantine`.
4. Under **API Keys**, create a key with **Sending access** for this domain only.
5. Set `RESEND_API_KEY` and `EMAIL_FROM`. The sender can be any name at the domain, such as `hello@example.com`, but it can only *send*. When a visitor replies to a booking or enquiry email, the reply goes to the address under Settings > Email in the admin, so that must be a real inbox.

**Test it:** `pnpm live:check --email you@example.com`. In the admin, Settings > Email has a "Send a test email" button and the latest deliveries, with the reason if one failed.

An enquiry or booking is always saved first. If its email fails, nothing is lost: it is still in the admin.

## H. Push notifications: OneSignal

Optional. Staff also get email and a notice under the bell in the admin.

1. Sign up at [onesignal.com](https://onesignal.com) and create an app.
2. Settings > Push & in-app setup > Web. Choose **Custom Code**. The site name is `Coffee Corner`, and the site URL is the exact value of `BETTER_AUTH_URL`.
3. You do not need to upload a service worker or paste any code. The site already serves `/push/OneSignalSDKWorker.js` and tells OneSignal where it is.
4. Settings > API keys and IDs: copy the App ID and create an App API key.
5. Set both variables and deploy.

**Test it:**

1. Sign in on the device that should receive them, click your name at the top, and press "Turn on" under Push notifications.
2. Send an enquiry through the contact form from another device.

**On an iPhone or iPad** (iOS 16.4 or newer), open the admin in Safari, choose Share > Add to Home Screen, open it from the new icon and sign in there. Only then can notifications be turned on. The site has the manifest (`/staff.webmanifest`) this needs.

Which events send a push is set under Settings > Notifications. Messages never include visitors' names, because they show on lock screens.

## I. Hosting: Netlify

[netlify.toml](netlify.toml) holds the build settings, so little is entered by hand.

### Put the code on GitHub

Create an empty **private** repository, then:

```bash
git remote add origin https://github.com/ACCOUNT/coffee-corner.git
git push -u origin main
```

Git ignores the files with secrets (`.env.local`, `.env.live`). To be sure, this should list only `.env.example`:

```bash
git ls-files ".env*"
```

### Create the project

1. [app.netlify.com](https://app.netlify.com) > Add new project > Import an existing project > GitHub. Give Netlify access to this repository only.
2. Choose the branch `main`. Leave the build command and publish folder as they are.
3. Add the environment variables (next section) **before** the first deploy. If Netlify has already started one, it fails with a list of missing variables, which does no harm.
4. Project configuration > Cloud compute > Functions > Region: choose **Singapore (`sin`)**, next to the database. The default is Ohio, which makes every form and admin page slow. It takes effect with the next deploy.
5. Deploy.

What a live deploy does: install packages, `pnpm db:migrate`, `pnpm build`, publish. If any step fails, the previous version stays online.

### Environment variables on Netlify

Project configuration > Environment variables > Add a variable > Import from a `.env` file. Paste the contents of `.env.live`, without the lines that have no value.

- Choose all scopes. The build and the running site both need these variables.
- Choose only the **Production** context.
- Afterwards, mark these as "Contains secret values": both database addresses, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `TURNSTILE_SECRET_KEY` and `ONESIGNAL_REST_API_KEY`. Leave the others unmarked: Netlify stops a build when a marked value appears in the pages, and some of the others are supposed to.
- Do not add `NODE_ENV`. Netlify would then skip the tools the build needs.

### Custom domain and HTTPS

1. Project configuration > Domain management > Add a domain. Add `www.example.com` and make it the primary domain. Also add `example.com`, which then redirects to it.
2. In Cloudflare DNS, add these with the proxy **off** ("DNS only", grey cloud):

   | Type | Name | Target |
   | --- | --- | --- |
   | CNAME | `www` | `YOUR-PROJECT.netlify.app` |
   | CNAME | `@` | `apex-loadbalancer.netlify.com` |

   With the orange cloud on, visitors pass through two networks, certificates can fail to renew, and the site no longer sees the real address of the visitor.
3. Netlify creates the HTTPS certificate by itself once the records work. `http://` then redirects to `https://`.

`BETTER_AUTH_URL`, the OneSignal site URL and the R2 CORS policy must all have exactly this address. If you deployed with another one first, correct it and deploy again.

### Deploying changes

Every push to `main` deploys. Netlify charges credits per live deploy ([O](#o-costs-and-free-limits)), so group small changes. Editing content in the admin never needs a deploy.

**Going back:** Deploys > choose an older successful deploy > Publish deploy. This is immediate and free, but it does not undo database migrations ([J](#going-back)).

**Preview deploys** are turned off in `netlify.toml`. They would need a database of their own, and must never use the live one. To turn them on, create a separate Neon branch, bucket and secret, add those as variables for the Deploy Previews context, and remove the `ignore` line. Set `BETTER_AUTH_URL` for them too: sign-in only works at that one address.

### From the command line

```bash
npm install -g netlify-cli
netlify login
netlify link
netlify env:list
netlify deploy --trigger
netlify open
```

`netlify deploy --trigger` starts a build on Netlify's own computers from the connected branch. Do not use `netlify deploy --prod` from Windows or macOS: it builds on your computer, and the image library it packs would not run on Netlify's Linux servers.

### Using another host

The site is an ordinary Next.js server and uses no features that only Netlify has. On any other host:

- Run `pnpm db:migrate && pnpm build` to build, and `pnpm start` to serve.
- Set `CLIENT_IP_HEADER` to a header that the host itself writes and visitors cannot fake. All limits per visitor depend on it. The default, `x-forwarded-for`, is only safe behind a host that overwrites it.
- Do not set `LOCAL_SERVICES`. Only Netlify is recognised automatically, so nothing else would stop you.

**Vercel** should work with that build command and the same variables, with the function region set to Singapore. This has not been tried. Its free plan does not allow business use, so it needs the Pro plan. Vercel documents that it overwrites `x-forwarded-for`; confirm that before relying on the default.

## J. Database migrations on the live site

The table definitions are in `src/db/schema`. The migrations are SQL files in `drizzle/`, applied in order and never edited after they have been deployed.

1. Change the schema, then run `pnpm db:generate`. Read the SQL it writes. Renames deserve special care, because a tool can mistake them for "delete and create".
2. Run `pnpm test` and `pnpm dev`, which apply it to local databases.
3. For anything that changes or deletes existing data, make a backup first ([D](#back-it-up)) and rehearse on a copy: create a branch in Neon, which holds a copy of the live data, and run the migration against it.

   ```bash
   DATABASE_URL_UNPOOLED="DIRECT_ADDRESS_OF_THE_BRANCH" pnpm db:migrate
   ```

   In PowerShell:

   ```powershell
   $env:DATABASE_URL_UNPOOLED = "DIRECT_ADDRESS_OF_THE_BRANCH"
   pnpm db:migrate
   Remove-Item Env:DATABASE_URL_UNPOOLED
   ```

4. Push to `main`. The deploy migrates first and builds afterwards.

**Keep the old version working.** For a minute or two the previous version of the site runs against the new tables, and it stays that way if the build fails after the migration. So:

- Adding a table or an optional column is safe in one deploy.
- Removing or renaming takes two: first deploy code that no longer uses the old column, then remove it in a later deploy.

### Going back

Each migration runs in a transaction, so a failed one leaves nothing half done. There are no automatic "down" migrations. To undo one that succeeded:

- If only the code is wrong, publish the previous deploy. With the rule above, it still fits the tables.
- If the tables are wrong, write a new migration that puts them right.
- If data was damaged, restore ([D](#restore-it)). Enquiries and bookings made since then are lost, so copy them first: Enquiries has an export button.

## K. Admin setup

After the first successful deploy, on your own computer, with `.env.live` in place:

```bash
pnpm live:admin --name "Full Name" --email name@example.com
```

It prints a link that works for 3 days, and emails it as well when Resend is set up. Open it, choose a password of at least 12 characters, and sign in at `https://www.example.com/login`.

**Then, as Super Admin:**

1. Settings > Contact, Opening hours and Appointments: enter the real details.
2. Settings > Email: check who receives enquiries, and send a test email.
3. Appointments > Availability: add the hours people can book. Until then the booking page says there are no open times.
4. Staff: invite the others.

| Role | At first may |
| --- | --- |
| Super Admin | Do everything, including staff accounts, email and search settings, and the activity log |
| Admin | Manage all content, enquiries, appointments, contact details and hours |
| Editor | Manage the blog, news, gallery and image library |

A Super Admin can change what Admins and Editors may do. The last Super Admin cannot be removed, so appoint a second one, in case one loses access to their email.

**Forgotten password:** use "Forgot password" on the sign-in page. If email is not working and nobody can sign in, run `pnpm live:admin` with a *different* email address to make another Super Admin, then disable the old account.

## L. Security checklist

Before the launch and once a year. Details and reasons are in [SECURITY.md](SECURITY.md).

| Area | Check |
| --- | --- |
| Secrets | The repository is private. `git ls-files ".env*"` lists only `.env.example`. The live secret, database and keys are not the ones used in development. `.env.live` is deleted from computers. |
| Accounts | GitHub, Netlify, Neon, Cloudflare, Resend, OneSignal and the domain registrar all have two-step sign-in, and belong to the business rather than one person. |
| Database | Both addresses end in `sslmode=verify-full`. Only Netlify and the responsible developer have them. |
| Sign-in | `/admin` sends signed-out visitors to `/login`. Everyone has their own account. |
| Permissions | Staff > Roles shows what you expect. People who left are disabled. `pnpm test` passes: it tries every admin action without permission. |
| Images | The R2 key may only read and write objects in this one bucket. The CORS policy names only this site. `r2.dev` is off. |
| Email | SPF, DKIM and DMARC pass. The Resend key may only send. |
| Limits | A sixth message from the same form within 10 minutes is refused. |
| Headers | `pnpm live:check --site` reports "OK". |
| Backups | A recent backup file exists, and you have restored one at least once. |
| Monitoring | Someone gets a message when the site or a deploy fails ([M](#m-maintenance)). |

## M. Maintenance

| How often | What |
| --- | --- |
| Weekly | Look at Settings > Email in the admin for failed emails. Look at Netlify's credit use. |
| Monthly | Make a backup ([D](#back-it-up)). Run `pnpm audit` and update packages. Read the function log. |
| Every three months | Check staff accounts and usage limits. Restore a backup into an empty database. |
| Yearly | Go through [L](#l-security-checklist). Replace the API keys. Renew the domain. |

**Updating packages.** Versions are fixed in `package.json`, so nothing changes by itself.

```bash
pnpm outdated
pnpm audit
pnpm update
```

`pnpm update` only moves packages that allow a range. For the fixed ones, change one at a time, for example `pnpm add -E next@VERSION`, and keep `next` and `eslint-config-next` on the same version. Read the release notes, then run lint, type check, `pnpm test`, `pnpm test:e2e` and `pnpm build` before pushing. Update quickly when `pnpm audit` or GitHub reports a security problem in `next`, `better-auth`, `sharp` or `sanitize-html`.

`package.json` contains an override for `@esbuild-kit/core-utils`. It replaces an old development tool with a known problem. Remove it when `drizzle-kit` no longer needs it.

**Logs.** Netlify > Logs > Functions shows errors from the running site, and each deploy has its own log. Free plans keep them briefly. Passwords, tokens and the contents of forms are never written there. The admin's Activity page shows who changed what.

**Errors.** Visitors see a branded page with a "Try again" button, and staff see a short message in the admin. The technical reason is only in the function log.

**Monitoring.** Turn on Netlify's emails for failed deploys (Project configuration > Notifications). Use an uptime service such as UptimeRobot for the site:

- `https://www.example.com/robots.txt` every 5 minutes. It shows whether the site is up and does not touch the database.
- `https://www.example.com/book` every hour, which also proves that the database answers.

Do not check `/book` or the homepage every few minutes. That keeps the database awake day and night, and uses up Neon's free hours.

**Replacing a key** (at once if it may have leaked): create the new key, put it in Netlify, deploy, run `pnpm live:check`, then delete the old key. For the database, reset the password in Neon and change both addresses.

## N. Troubleshooting

Start with `pnpm live:check --site`. It names the service that has the problem.

| Symptom | Likely cause and fix |
| --- | --- |
| **Environment variables** | |
| "Environment variables need attention" | The lines below it name each variable. One that "is needed together with" others means a service is half filled in: complete it or empty it. |
| "LOCAL_SERVICES: must not be set on the live site" | Delete that variable on Netlify. |
| The build works but the site shows errors | The variable has the Builds scope but not Functions. |
| A changed variable has no effect | Deploy again. |
| `node: .env.live: not found` | Create the file ([C](#the-envlive-file)). |
| **Build and deployment** | |
| The build cannot reach the database | The build reads content from it. Check `DATABASE_URL` and that the Neon project is not over its limit. |
| "Cannot find module" on Netlify | `PNPM_FLAGS` in `netlify.toml` is missing, or `NODE_ENV` was added as a variable. |
| Netlify says it found secrets in the build | If it names a value that is meant to be public, remove its "Contains secret values" mark or add it to `SECRETS_SCAN_SMART_DETECTION_OMIT_VALUES`. Otherwise treat it as a real leak. |
| "Site not available" | The free plan's credits are used up. The site returns next month or after an upgrade. |
| A push to another branch does not deploy | Intended. Only `main` is built. |
| Images in the admin fail with a `sharp` error | The site was built on Windows or macOS. Let Netlify build it. |
| **Database** | |
| The first visit after a quiet time is slow | Neon sleeps after 5 minutes without use. A paid plan can turn this off. |
| "too many connections" | `DATABASE_URL` is the direct address. Use the one with `-pooler`. |
| The migration hangs or fails with a lock message | `DATABASE_URL_UNPOOLED` is missing or is the pooled address. |
| "SECURITY WARNING: The SSL modes ..." in the log | Harmless. Change `sslmode=require` to `sslmode=verify-full`. |
| `pg_dump: server version mismatch` | Your PostgreSQL tools are older than the database. Install version 17 or newer. |
| **Sign-in** | |
| "Invalid origin", or sign-in does nothing | `BETTER_AUTH_URL` is not exactly the address in the browser. Check `www` and `https`. |
| "Too many attempts" | 10 wrong passwords in 15 minutes. Wait, or reset the password. |
| Everyone was signed out | `BETTER_AUTH_SECRET` changed. |
| The password link does not work | It is used or too old: 3 days for invitations, 1 hour for resets. Send a new one. |
| **Email** | |
| "Resend answered 403" | The domain is not verified, or `EMAIL_FROM` uses another domain. |
| "Resend answered 401" | The key is wrong or deleted. |
| "Resend answered 429" | More than 100 emails today on the free plan. |
| Sent, but not received | Look in spam and in Resend's log. Check that DKIM, SPF and DMARC pass. |
| Staff get no notices | Settings > Email in the admin has another address, or the notice is off under Settings > Notifications. |
| **Images** | |
| Uploading fails at once, and the browser console mentions CORS | The bucket's CORS policy does not have the exact site address. |
| The bucket answers 403 | Wrong key, or the key is for another bucket. |
| "SignatureDoesNotMatch" | The secret key was copied incompletely. Create a new token. |
| Uploaded, but the picture does not show | `MEDIA_URL` is wrong, or the custom domain is not active yet in Cloudflare. If it was changed, deploy again. |
| **Push notifications** | |
| "The push service could not be reached" | An ad blocker, a wrong App ID, or a site URL in OneSignal that differs from the real one. |
| "OneSignal answered 401" or "403" | The App API key is wrong. |
| Not possible on an iPhone | Add the admin to the Home Screen first ([H](#h-push-notifications-onesignal)). |
| **Domain** | |
| The certificate is not created | The Cloudflare proxy is on (orange cloud), or the records are wrong. |
| "Too many redirects" | The Cloudflare proxy is on. |
| The domain does not open yet | New DNS records can take up to a day. Check with `nslookup www.example.com`. |

## O. Costs and free limits

Checked on 29 and 30 December 2026. Prices change, so look at the linked pages before deciding.

| Service | Free allowance | At the limit | If you outgrow it |
| --- | --- | --- | --- |
| [Netlify](https://www.netlify.com/pricing/) | 300 credits a month. A live deploy costs 15, 1 GB of traffic 20, 10,000 requests 2, and 1 GB-hour of server time 10. | **All sites in the account go offline** until the next month | Personal plan with 1,000 credits, or Pro from 3,000 |
| [Neon](https://neon.com/docs/introduction/plans) | 100 compute hours a month and 1 GB per project. About 400 hours awake at the smallest size. | The database stops until the next month: forms, booking and admin fail | Launch plan, pay for use: $0.106 per compute hour and $0.35 per GB a month |
| [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) | 10 GB, 1 million writes and 10 million reads a month. Downloads are free. | You are **charged automatically**, because a card is on file | About $0.02 per extra GB a month |
| [Resend](https://resend.com/pricing) | 3,000 emails a month, 100 a day | Further emails are refused | A paid plan |
| [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) | Free for a site of this size | | |
| [OneSignal](https://onesignal.com/pricing) | Free plan includes push | | Growth, from $19 a month. Staff notices will not need it. |
| Domain | `.com.np` is free. `.com` costs a yearly fee. | | |

**Good to know**

- 300 Netlify credits are at most 20 live deploys, with nothing left for visitors. While the site is changing often, the Personal plan is the safer choice.
- Netlify has said the free plan may be used for [commercial projects](https://netlify.com/blog/introducing-netlify-free-plan), but its [agreement](https://www.netlify.com/legal/self-serve-subscription-agreement.md) lets it close free projects without notice. For a business that depends on its website, a paid plan is worth considering.
- Set the Neon compute size to 0.25 at most while on the free plan, so that a busy hour does not use up the month.
- **What can cost money by surprise:** R2 beyond its free allowance, and Netlify's "auto recharge" on paid plans. Set a billing alert in Cloudflare.
- Alternatives behind the same code: any PostgreSQL service in place of Neon, any S3-compatible storage in place of R2 (a small change in `src/server/storage/r2.ts`), and any email service through one new file next to `src/server/email/resend.ts`.

## Launch checklist

**Content**

- [ ] The school has read and corrected the About, Privacy and Terms pages. Someone who knows Nepali law has checked the last two.
- [ ] Courses, phone number, opening hours and social links are real.
- [ ] Bookable hours are entered, and a test booking works.
- [ ] The homepage's certificate section is true for every student who completes the program.
- [ ] Real photos are in place, with descriptions.
- [ ] The designer's original logo files have replaced the redrawn ones, if available.

**Technical**

- [ ] `pnpm live:check --email you@example.com --site` shows no problem.
- [ ] Both `http://example.com` and `https://example.com` end at `https://www.example.com`.
- [ ] A real enquiry arrives in the admin and by email, and the visitor gets a confirmation.
- [ ] A booking can be made, confirmed and cancelled, with an email each time.
- [ ] A photo can be uploaded, shown on the site and deleted.
- [ ] A password reset works.
- [ ] Push arrives on a staff phone, if used.
- [ ] The site and admin work on a real iPhone and a real Android phone.
- [ ] A link shared on Facebook or WhatsApp shows the right picture and title.
- [ ] The site is added to [Google Search Console](https://search.google.com/search-console) with `https://www.example.com/sitemap.xml`.

**Safety**

- [ ] [L. Security checklist](#l-security-checklist) is done.
- [ ] There are two Super Admins.
- [ ] A backup has been made and restored once.
- [ ] Monitoring and deploy emails are on.
- [ ] `.env.live` is in a password manager and deleted from the computer.
