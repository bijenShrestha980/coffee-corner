# Coffee Corner: plan

Status: approved on 29 December 2026. All seven phases are built. Going live needs the domain and service accounts, as described in [DEPLOYMENT.md](../DEPLOYMENT.md).

The visual half of this proposal is [design/direction.html](design/direction.html). Open it in a browser.

## 1. What the branding PDF gave us

| Item | Finding |
| --- | --- |
| File | One page holding a single flattened image. It has no vector logo or live text. |
| Colours | Roasted Caramel `#845228`, Espresso Brown `#431B16`, and an eight-step ramp of each |
| Type | Logik in the logo, Poppins for everything else |
| Logo idea | Two beans, each with a 3 cut out as negative space, reading "33" |
| Lockups | Vertical, horizontal and icon, each in colour and reversed to white |
| Business details | Chabahil, Kathmandu, Nepal; `33coffeecorner@gmail.com`; the slogan "Learn the craft of coffee." |
| Skills named on the certificate | Espresso preparation, milk steaming, latte art |

**Logo files.** Six SVGs are in `public/brand/`. They were redrawn from the PDF image and compared with it pixel by pixel. The differing area is 1.2% of the icon and 1.8% of the wordmark, all along the edges. The tagline is set in Poppins SemiBold and differs by 9.3%, because its letters are small and thin. Replace these with the designer's original AI or SVG file when it is available.

**Not usable from the PDF.** The phone numbers are dummies (`97000000`, `98000000`). The barista photo on the poster is an illustration, not a picture of the school. The registration and PAN numbers on the certificate need confirming before they appear anywhere.

## 2. Design direction

**The idea.** The cut in the bean is the site's signature shape. In the hero, milk pours through it. Elsewhere it masks photographs, and it draws the path of the training story. Everything around it stays quiet.

| Token | Value | Use |
| --- | --- | --- |
| `espresso` | `#431B16` | Full-width sections, body text on light |
| `caramel` | `#845228` | Full-width sections, shapes, links on white |
| `caramel-200` | `#d9c5b4` | Text and shapes on espresso |
| `caramel-100` | `#ece1d6` | Second light ground |
| `white` | `#ffffff` | Reading pages, primary button on dark |

- Caramel on espresso has a contrast of 2.3:1, so it is never used for text.
- Form errors and status badges need a red and a green. These are the only colours from outside the sheet, and they appear only where they carry meaning.
- Poppins SemiBold with tight tracking sets headlines. Poppins Regular at 17px sets body text.
- The admin uses the same tokens on white, with compact spacing and no decorative motion.

**Motion.** The brief asks for many effects. They are ranked so that one leads:

1. Hero: the 3D bean turns and the cut fills once.
2. Training story: a scroll-driven sequence of espresso, milk and latte art.
3. Supporting: heading reveals, image parallax, page transitions, menu, counters, hover states.

With `prefers-reduced-motion`, 3D becomes a still image, smooth scrolling is off and content appears in place. 3D loads after the headline and is replaced by the still image on low-powered devices.

**Added after the first review (29 December 2026).** The homepage felt bland, so it gained:

- Loose 3D coffee beans that react to the pointer, and a large bean that can be dragged to spin. A button pauses the motion.
- A latte art cup visitors can pour into. Rosetta and heart buttons give the same result without a pointer.
- The mug, lanyard, apron and certificate from the brand sheet. On the certificate, the registration number is blurred and the dummy phone number is cropped out.
- The flowing line pattern from the certificate as a background texture, and a row of logo beans that rolls with the scroll.

**Skill used.** No skill named "Claude Design Skill" is installed. The official `frontend-design` skill was on this machine, and this direction follows it.

## 3. Sitemap

```
Public                              Admin
/                                   /admin                  overview
/about                              /admin/inquiries        list, detail, CSV export
/courses                            /admin/appointments     calendar, list, detail
/courses/[slug]                     /admin/appointments/availability
/gallery                            /admin/courses          courses, categories
/blog        /blog/[slug]           /admin/instructors
/news        /news/[slug]           /admin/testimonials
/contact                            /admin/gallery
/book                               /admin/blog             posts, categories, tags
/privacy     /terms                 /admin/news
                                    /admin/pages            home, about, legal, footer
/login  /forgot-password            /admin/media
/reset-password  /verify-email      /admin/users
                                    /admin/settings
                                    /admin/activity
```

There is no public sign-up. Staff accounts are created by a Super Admin.

**Main journeys**

- Prospective student: home, course, enquiry with the course already selected, acknowledgement email.
- Visitor: book, choose type, choose an open slot, pending email, decision email.
- Staff: notification, open the enquiry or appointment, act, visitor is emailed, action is logged.

## 4. Architecture

One Next.js application. A separate backend is not needed at this size.

| Concern | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js 16, React 19, strict TypeScript | Server-rendered pages and server actions in one codebase |
| Styling | Tailwind CSS 4, selected shadcn/ui primitives | Primitives mostly for the admin; public components are custom |
| Motion | Motion, Lenis, React Three Fiber | Motion covers scroll work, so GSAP is left out |
| Data | PostgreSQL on Neon, Drizzle, `pg` driver | `pg` supports the transactions that booking needs |
| Auth | Better Auth | Sessions, verification and reset are built in |
| Editor | Tiptap, sanitised on save and again on render | |
| Storage | Cloudflare R2 with signed uploads | File bytes are checked before a file can be used |
| Email | `EmailProvider` interface with a Resend implementation | Provider can be swapped in one file |
| Push | `PushProvider` interface with a OneSignal implementation | Same |
| Bots and abuse | Turnstile, plus rate limits stored in PostgreSQL | Avoids adding Redis until traffic requires it |

```
page or form -> server action -> validate (Zod) -> authorise -> service -> database
                                                                 |
                                                                 +-> after commit: email, push
```

- Services in `src/server` hold the business rules. Components never query the database.
- An enquiry is saved before any email is sent. If the email fails, the enquiry is kept, the failure is recorded, and staff can resend it.
- Without Resend, R2 or OneSignal keys, local development writes email and files to a local folder, so every feature can be tested.

## 5. Database

The entities follow section 6 of the brief. These are the decisions that matter:

- **Double booking.** Each appointment holds a numbered seat. An exclusion constraint rejects two pending, confirmed or rescheduled appointments that share a seat and overlap in time, so PostgreSQL itself prevents a clash. This replaced the planned unique index, which would have missed overlaps between appointments of different lengths. The slot capacity sets the number of seats.
- **Time zone.** Times are stored in UTC and shown in the school's time zone, `Asia/Kathmandu` (UTC+5:45), which is a setting.
- **Scheduled posts.** A post is public when it is published and its date has passed. No scheduled job is needed.
- **Page content.** Homepage, About and legal pages are stored as JSON, each section checked by its own schema. Staff can edit and hide sections, but cannot break the layout. The order is fixed, because the backgrounds and animations are designed to follow each other.
- **Soft delete.** Used for enquiries, appointments, courses, posts and news.
- **Statistics and testimonials.** These start empty, and their sections stay hidden until real entries are added.

**Public pages**

- Pages are built ahead of time. They are rebuilt after every change in the admin, and at least every five minutes when visited, which is how scheduled posts appear. The booking page is always made fresh.
- Unknown details (phone, hours, mission, history, facilities, course length and so on) are left out of the page until they are filled in.
- Both forms are limited to 5 messages per address in 10 minutes. Cloudflare Turnstile can be added with two keys.
- Confirmation emails to visitors never repeat their message, so the forms cannot be used to send adverts to other people.
- A visitor can hold up to 3 upcoming appointments. Requests wait for staff approval unless automatic confirmation is turned on.
- The Google map loads only after the visitor presses a button, so Google receives nothing before that.

**Admin**

- One engine in `src/server/admin/records.ts` creates, changes, orders and deletes every kind of content, so permission checks, the activity log and web addresses work the same everywhere. Forms are drawn from field lists in `src/features/admin/form/sets.ts`.
- Every server action goes through `staffAction`, which checks the permission before anything else. The input is then validated again on the server.
- Web addresses are made from the title and stay the same when the title changes, so shared links keep working.
- Restored items come back as drafts. Nothing reappears on the site by surprise.
- An image that is used somewhere cannot be deleted. The library names the places.
- Changing an appointment emails the visitor, with an optional message from staff. Staff can choose times outside the bookable hours, but never a time that is taken.
- An enquiry or appointment has to be archived before it can be deleted for good. Deleting removes the visitor's details, notes and email records. The activity log keeps only that it happened.
- Spreadsheet exports cannot run formulas that a visitor typed, and each export is logged.
- Staff turn on push notifications per device, on their account page. OneSignal's script loads only there.

## 6. Access control

| Permission | Super Admin | Admin | Editor |
| --- | :-: | :-: | :-: |
| Blog, news, gallery, media | yes | yes | yes |
| Courses, instructors, testimonials, pages | yes | yes | no |
| Enquiries and appointments | yes | yes | no |
| Contact details, hours, appointment settings | yes | yes | no |
| Email, notification and SEO settings | yes | no | no |
| Users, roles, activity log | yes | no | no |

Permissions are stored in the database and checked on the server in every action and route. The last Super Admin cannot be removed or demoted. Nobody can change their own role, give a role with more access than they have, or change an account that has more access than theirs. This table is the starting point: a Super Admin can change what Admins and Editors may do.

**Sign-in protection**

- Sessions last 7 days and are checked in the database on every request, so disabling an account works at once.
- Sign-in is limited to 10 attempts per account in 15 minutes, and 10 per address in a minute. The account limit means someone could keep a known staff address locked by guessing on purpose. Resetting the password unlocks it.
- Passwords need 12 characters, and ones that are easy to guess ("Password12345") are refused.
- Better Auth answers on about thirty addresses. Only the six this site uses are open, in `src/app/api/auth/[...all]/route.ts`. A new sign-in feature has to be added to that list.
- Values are removed from database errors before anything can log them (`src/db/private-errors.ts`), so visitors' details do not end up in the hosting log.
- `tests/integration/security.test.ts` calls every admin action as a stranger and as staff without the permission. It fails when a new action is missing from its list.
- Uploaded images are opened, checked and saved again as WebP. This removes GPS data and anything that is not a picture.
- Push messages never contain personal details, because they appear on lock screens.
- Public pages are built ahead of time, so their script policy has to allow inline scripts. Staff pages use the strict version.

## 7. Phases

Each phase ends with type checking, linting, tests, a production build and a browser check.

| Phase | Result |
| --- | --- |
| 1. Planning | This document, the logo files and the design direction |
| 2. Design | Working homepage, header, footer, motion and 3D on desktop and mobile |
| 3. Backend | Database, sign-in, permissions, storage, email, push, rate limits |
| 4. Public features | Courses, enquiries, booking, news, blog, gallery, About |
| 5. Admin | Every management screen in the sitemap |
| 6. Security and testing | Permission, upload, rate-limit and concurrent-booking tests; accessibility, speed and SEO checks; Chrome, Firefox and Safari's engine |
| 7. Deployment | `DEPLOYMENT.md`, `ARCHITECTURE.md`, `SECURITY.md`, `.env.example`, launch checklist |

The original project brief is in [BRIEF.md](BRIEF.md).

## 8. Hosting cost

The site will be hosted on **Netlify**. This was the comparison made on 29 December 2026. [DEPLOYMENT.md](../DEPLOYMENT.md#o-costs-and-free-limits) has the full and current table.

| Service | Free allowance | What to know |
| --- | --- | --- |
| Vercel | Hobby is for personal or non-commercial use only | A business site needs Pro, about $20 to $25 a month |
| Netlify | 300 credits a month | The site pauses if credits run out. Netlify has said commercial projects are allowed; confirm in the current terms. |
| Neon | 1 GB storage and 100 compute hours per project | Sleeps after 5 minutes idle, so the first visit can be slower |
| Resend | 3,000 emails a month, 100 a day | Needs a domain you own. It cannot send from a Gmail address. |

Sources: [Vercel terms](https://vercel.com/legal/terms), [Vercel pricing](https://vercel.com/pricing), [Netlify pricing](https://www.netlify.com/pricing/), [Netlify free plan](https://netlify.com/blog/introducing-netlify-free-plan), [Neon plans](https://neon.com/docs/introduction/plans), [Resend pricing](https://resend.com/pricing).

## 9. Needed from Coffee Corner

None of this blocks Phase 2.

| Item | Needed by |
| --- | --- |
| Original logo file (AI, SVG or vector PDF) | Launch |
| Photographs of the school, training and instructors | Phase 4 |
| Course names, durations, levels and curriculum | Phase 4 |
| Real phone number, opening hours and social media links | Phase 4 |
| Domain name | Phase 7, for email and hosting |
| Neon, Cloudflare, Resend and OneSignal accounts | Phase 7 |
