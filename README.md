# Coffee Corner

Website for Coffee Corner, a café and barista school in Chabahil, Kathmandu.

**Status:** Phase 2 of 7 is finished. The homepage, header, footer and 404 page work. The other pages, the database and the admin come in later phases, so most navigation links lead to the 404 page for now.

## Run it

You need Node.js 22.12 or newer and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` then `pnpm start` | Production build, served locally |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | ESLint |
| `pnpm test:e2e` | Browser tests. Run `pnpm build` first. Needs Google Chrome installed. |

In development, http://localhost:3000/dev/home-preview shows the homepage with sample courses, statistics, testimonials, photos and news. It returns 404 in production.

`NEXT_PUBLIC_SITE_URL` sets the public address used in page metadata. It is optional in development.

## Where things are

| Path | Contents |
| --- | --- |
| `src/app` | Routes, global styles and design tokens (`globals.css`) |
| `src/components` | Shared brand, motion, site and UI components |
| `src/features/home` | Homepage sections, 3D hero and training story |
| `src/server/content` | The only place pages get their content from. Draft values now, database in Phase 3. |
| `public/brand` | Logo files |
| `tests/e2e` | Browser tests |

## Documents

- [Project brief](docs/BRIEF.md)
- [Plan and decisions](docs/PLAN.md)
- [Design direction](docs/design/direction.html)
