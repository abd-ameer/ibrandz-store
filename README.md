# I-BRANDZ online store

Customer website and admin for I-BRANDZ, a men's clothing shop in Colombo.

- **Start here:** `CLAUDE.md` (business rules and which spec file to read for each task).
- **Specification:** `docs/spec/` (read-only copy of the agreed spec; changes go through the spec process, not through code).
- **Technical notes:** `docs/tech/` (architecture, data model).
- **Status:** `docs/dev/progress.md`. **How we build:** `docs/dev/workflow.md` (GitHub issues per phase, `/plan-phase`, `/work-issue`).

Stack: one Next.js app (customer site at `/`, admin at `/admin`) with all business logic in `src/core` (Prisma) and the design system in `src/ui`. PostgreSQL, Tailwind CSS, PayHere.

Local setup: `cp .env.example .env.local` (fill it in), `docker compose up -d`, `npm install`, `npm run db:deploy`, `npm run db:seed`, `npm run dev`.
