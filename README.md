# Coffee Corner

Website for Coffee Corner, a café and barista school in Chabahil, Kathmandu.

**Status:** Phase 3 of 7 is finished. The homepage, staff sign-in and the server side (database, permissions, email, image storage, push) work. The other public pages come in Phase 4 and the admin screens in Phase 5, so most navigation links lead to the 404 page for now.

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
| `pnpm test:e2e` | Browser tests. Run `pnpm build` first. Needs Google Chrome installed. |
| `pnpm db:generate` | Writes a migration after a change in `src/db/schema` |
| `pnpm db:migrate` | Applies migrations and adds missing roles, permissions and page content |
| `pnpm local:up` / `pnpm local:stop` | Starts / stops the local database |

In development, http://localhost:3000/dev/home-preview shows the homepage with sample courses, statistics, testimonials, photos and news. It returns 404 in production.

Every setting is listed in [.env.example](.env.example).

## Where things are

| Path | Contents |
| --- | --- |
| `src/app` | Routes, global styles and design tokens (`globals.css`) |
| `src/auth` | Sign-in configuration, permission list, and the checks every staff page and route calls |
| `src/components` | Shared brand, motion, site and UI components |
| `src/db` | Database tables and starting data. Migrations are in `drizzle/`. |
| `src/emails` | Email templates |
| `src/features` | Homepage sections, account forms and admin parts |
| `src/server` | Business rules and outside services. Email, storage and push each sit behind an interface. |
| `public/brand` | Logo files |
| `tests` | Server tests (`integration`) and browser tests (`e2e`) |

## Documents

- [Project brief](docs/BRIEF.md)
- [Plan and decisions](docs/PLAN.md)
- [Design direction](docs/design/direction.html)
