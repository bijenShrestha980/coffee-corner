# Architecture

How the Coffee Corner website is put together, and where to make a change. The reasons behind the larger decisions are in [docs/PLAN.md](docs/PLAN.md). Going live is covered in [DEPLOYMENT.md](DEPLOYMENT.md).

## Overview

One Next.js application serves the public website, the admin and all server code. PostgreSQL holds everything except image files.

```
Visitor or staff browser
        |
        |-- pages, forms, admin --------> Netlify: Next.js (src/app)
        |                                      |
        |                                      |-- src/server   business rules
        |                                      |      |-- Drizzle --> PostgreSQL (Neon)
        |                                      |      |-- email ----> Resend
        |                                      |      |-- push -----> OneSignal
        |                                      |      '-- storage --> Cloudflare R2
        |                                      '-- src/auth     Better Auth, permissions
        |
        '-- image uploads (staff), images (everyone) --> Cloudflare R2
```

A form or button follows this path:

```
form -> server action -> permission -> Zod -> service in src/server -> database transaction
                                                                            |
                                                                            '-> afterwards: email, push, page refresh
```

Email and push are sent after the data is saved and after the reply has gone to the browser. If they fail, the enquiry or booking stays, and the failure is recorded.

## Folders

| Path | Contents | Rule |
| --- | --- | --- |
| `src/app/(site)` | Public pages | Load content through `src/server/content` |
| `src/app/(staff)` | Sign-in pages and the admin | Every admin page starts with `requireStaffPage` |
| `src/app/api` | Sign-in, image uploads, development file store | Only what cannot be a server action |
| `src/auth` | Better Auth settings, permission list, checks | |
| `src/components` | Brand, motion, site and basic UI components | No database access |
| `src/features` | One folder per part of the site, with its forms and components | |
| `src/server` | Business rules and outside services | Marked `server-only`, so it cannot reach the browser |
| `src/server/admin` | What only staff can do | Called through `staffAction` |
| `src/server/content` | Reads public content | |
| `src/db` | Tables, first data, connection | |
| `src/emails` | Email templates | Plain functions that escape every value |
| `src/lib` | Small shared helpers | |
| `src/env.ts` | Checks all environment variables at the start | The usual place to read them |
| `src/proxy.ts` | Security policy and early redirect for staff pages | Not a security check |
| `drizzle` | Migrations, in order | Never edit one that has been deployed |
| `scripts` | Local database, migrations, first admin, live check, sample content | |
| `tests` | Server tests (`integration`), browser tests (`e2e`) | |

## Pages and caching

Public pages are built ahead of time and served from Netlify's network, so most visits do not touch the database. They are rebuilt:

- at the next visit after staff save something. Actions call `refreshSite()` in `src/server/admin/refresh.ts`.
- at most every five minutes when visited, which is how scheduled posts appear.

The booking page and the whole admin are made fresh for each request. Because public pages are built ahead of time, the build needs the database.

## Database

The tables are defined in `src/db/schema`, one file per area:

| File | Tables |
| --- | --- |
| `auth.ts` | users, sessions, accounts, verifications |
| `access.ts` | roles, permissions, role_permissions, user_roles |
| `courses.ts` | courses, course_categories, course_images, instructors, course_instructors |
| `publishing.ts` | blog_posts, blog_categories, blog_tags, blog_post_tags, news_posts, news_categories, gallery_images, gallery_categories |
| `media.ts` | media_assets |
| `inquiries.ts` | inquiries, inquiry_notes |
| `appointments.ts` | appointments, appointment_types, appointment_availability, appointment_blocked_dates, appointment_notes |
| `site.ts` | website_settings, page_sections, testimonials, statistics |
| `system.ts` | notifications, activity_logs, email_messages, rate_limits |

Points worth knowing:

- **Double bookings are impossible in the database itself.** Each appointment holds a numbered seat, and an exclusion constraint refuses two active ones that share a seat and overlap in time. It is written by hand in `drizzle/0001_guards.sql`, because Drizzle cannot generate it.
- Times are stored in UTC and shown in the school's time zone, a setting that starts as `Asia/Kathmandu`.
- `website_settings` and `page_sections` hold JSON. A Zod schema checks it when it is saved and when it is read. Settings that are not valid fall back to their defaults.
- Enquiries, appointments, courses and articles are first archived or put in the trash, and only then deleted.
- `src/db/private-errors.ts` removes values from database errors, so they do not reach the log.

## Access control

Code checks **permissions**, never roles. The list is in `src/auth/permissions.ts`. Which role holds which permission is in the database, and a Super Admin can change it. Both are read again on every request, so a change works at once.

- Pages: `requireStaffPage("courses.manage")`
- Server actions: `staffAction("courses.manage", async (staff) => ...)`
- Routes: `requirePermission("courses.manage")`

## The admin

Every kind of content is created, changed, ordered and deleted by one engine, `src/server/admin/records.ts`. That way permission checks, the activity log and web addresses work the same everywhere. The forms are drawn from field lists in `src/features/admin/form/sets.ts`.

## Outside services

Each sits behind a small interface, and only one file knows which company it is:

| Service | Interface | Implementation | During development |
| --- | --- | --- | --- |
| Email | `src/server/email/provider.ts` | `resend.ts` | Saved in `.local/emails` |
| Images | `src/server/storage/provider.ts` | `r2.ts` | Saved in `.local/storage` |
| Push | `src/server/push/index.ts` | The same file | Saved in `.local/push` |

To change one, write another implementation and return it from that folder's `index.ts`. If browsers talk to the new service directly, allow it in `src/security-headers.ts`.

## Design and motion

- Colours, type and spacing are tokens in `src/app/globals.css`. Tailwind's own colours are removed, so only brand colours can be used.
- The shape cut into the logo's bean is the site's signature. `src/components/brand` draws it, and photos, the hero and the training story use it.
- The 3D parts are in `src/features/home/hero` and `latte`. They load after the page, and slow devices and visitors who prefer less motion get still pictures.

## How to add something

**A field on an existing kind of content** (for example, a price for courses)

1. Add the column in `src/db/schema` and run `pnpm db:generate`.
2. Add its rule in `src/server/admin/records.ts` and its field in `src/features/admin/form/sets.ts`.
3. Read it in `src/server/content` and show it on the page.

**A setting:** add it to `settingsSchemas` in `src/server/settings.ts` with a default, and to the matching form in `sets.ts`.

**A permission:** add it to `permissionCatalogue`. The next migration run gives it to the roles listed there.

**An admin action:** wrap it in `staffAction`, and add it to the list in `tests/integration/security.test.ts`. That test fails until you do.

**An email:** add a template in `src/emails` and send it with `sendEmail`, which records the delivery.

## Room to grow

None of this exists yet. These are the places it would fit.

| Feature | Where it fits |
| --- | --- |
| Student accounts | Better Auth already holds users and sessions. Open sign-up for them only, and give them their own role without any admin permission. `loadStaff` must then refuse users who are not staff: today, everyone with a role is staff. |
| Enrolment | A table that links a user to a course and an intake, with a seat limit in the database like the one for bookings |
| Payments | A `PaymentProvider` beside email and storage. The payment company's signed message to the server should confirm a payment, never the browser. |
| Student portal | A new route group next to `(site)` and `(staff)`, with its own layout and check |
| More traffic | Raise the Neon compute size first. Rate limits can move from PostgreSQL to Redis inside `src/server/rate-limit.ts`. |

## Tests

- `pnpm test` runs the server code against a real PostgreSQL. Every test file gets its own copy of the database, so files run side by side.
- `pnpm test:e2e` builds the site and uses it in Google Chrome at desktop and phone size, including an accessibility scan. README lists how to use Firefox and Safari's engine.
- `tests/integration/launch.test.ts` covers the live check and the settings that only matter on the live site.
