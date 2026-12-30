# Coffee Corner

Website for Coffee Corner, a café and barista school in Chabahil, Kathmandu.

**Status:** The public site and the admin are finished and tested. The site is not online yet: [DEPLOYMENT.md](DEPLOYMENT.md) lists every step to get it there.

## Run it

You need Node.js 22.12 or newer, pnpm 10 and PostgreSQL 16 or newer installed.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

The first run creates `.env.local` with random secrets and a database just for this project. The database uses port 54329 and is stored outside the project folder, so it does not affect other databases on the computer. If PostgreSQL is not found, set `PG_BIN` to its `bin` folder, or put any PostgreSQL address in `.env.local` as `DATABASE_URL`.

### Create the first staff account

```bash
pnpm admin:create --name "Full Name" --email name@example.com
```

Open the link it prints to set a password, then sign in at http://localhost:3000/login. Start `pnpm dev` first.

During development no email leaves the computer. Emails, push messages and uploaded images are saved in `.local/`.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the database, applies migrations and runs the development server |
| `pnpm build` then `pnpm start` | Production build, served locally. The database must be running. |
| `pnpm typecheck` / `pnpm lint` | TypeScript / ESLint |
| `pnpm test` | Server tests, each file with its own temporary database |
| `pnpm test:e2e` | Browser tests. Builds the site with sample content first, so run `pnpm build` again before `pnpm start`. Needs Google Chrome installed. |
| `pnpm sample:add` / `pnpm sample:remove` | Adds / removes sample content in the local database |
| `pnpm db:generate` | Writes a migration after a change in `src/db/schema` |
| `pnpm db:migrate` | Applies migrations and adds missing roles, permissions and page content |
| `pnpm live:check` | Tries the live database, storage, email and other services with the settings in `.env.live` |
| `pnpm live:admin` | Creates a Super Admin on the live site, with the settings in `.env.live` |
| `pnpm local:up` / `pnpm local:stop` | Starts / stops the local database |

### Testing in Firefox and Safari's engine

`pnpm test:e2e` uses Google Chrome, at desktop and phone size. The other browsers need a download first:

```bash
npx playwright install firefox webkit
```

Then set the environment variable `E2E_OTHER_BROWSERS` to `1` and run one at a time: `pnpm test:e2e --project=firefox`, `--project=safari` or `--project=iphone`. Safari's engine on a computer is close to a real iPhone, but not the same.

### The admin

| Menu | What it is for |
| --- | --- |
| Enquiries | Read, search, set a status, add notes, archive, delete for good, export to CSV |
| Appointments | List and calendar, approve, reject, move, cancel, complete. "Availability" holds the bookable hours, closed days and appointment types. |
| Courses, Instructors, Testimonials, Gallery, Blog, News | Add, edit, order, publish or schedule. Deleted courses, instructors and articles go to a trash first. |
| Pages | Texts and pictures of the homepage, About, Privacy and Terms. Each section can be hidden. |
| Image library | Upload, describe, see where an image is used, delete |
| Settings | Name, logo, contact, opening hours, footer, booking rules, search results, email and notifications |
| Staff | Invite people, change roles, disable accounts, and choose what each role may do |
| Activity | Who changed what, and when |

A person's name at the top of the page opens their own account: name, password and push notifications. Saved changes appear on the website at once.

### Sample content

A new site has little to show. `pnpm sample:add` fills the local database with courses, articles, photos, testimonials and opening times, all named "Sample ...". `pnpm sample:remove` takes them out again. Both refuse to run against any database that is not on this computer.

Public pages in a production build refresh after every change in the admin, and at least every five minutes when visited. In development they are always current.

Every setting is listed in [.env.example](.env.example).

## Where things are

| Path | Contents |
| --- | --- |
| `src/app` | Routes, global styles and design tokens (`globals.css`) |
| `src/auth` | Sign-in configuration, permission list, and the checks every staff page and route calls |
| `src/components` | Shared brand, motion, site and UI components |
| `src/db` | Database tables and starting data. Migrations are in `drizzle/`. |
| `src/emails` | Email templates |
| `src/features` | One folder per part of the site: homepage, courses, booking, articles, gallery, admin and so on |
| `src/server` | Business rules and outside services. `admin/` holds what only staff can do. Email, storage and push each sit behind an interface. |
| `public/brand` | Logo files and the picture for shared links |
| `public/push` | The background script OneSignal needs in the browser |
| `scripts` | The commands above |
| `tests` | Server tests (`integration`) and browser tests (`e2e`) |

## Documents

- [Deployment](DEPLOYMENT.md): going live, settings, backups, maintenance, troubleshooting and costs
- [Architecture](ARCHITECTURE.md): how the parts fit together, and how to add to them
- [Security](SECURITY.md): how the site is protected, and how to report a problem
- [Project brief](docs/BRIEF.md)
- [Plan and decisions](docs/PLAN.md)
- [Design direction](docs/design/direction.html)
