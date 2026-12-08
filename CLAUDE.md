# Personal website: project memory

Bilingual portfolio (EN default at `/`, IT at `/it`) + CV for Federico Mattucci with a draft/publish admin.
**Source of truth: `docs/design/portfolio-spec.md`** (wins over older docs/decisions). Live at https://federicomattucci.tech.

**Read at the start of every session/phase:** `.claude/memory/progress.md` (log + TODO), `docs/DECISIONS.md` (D-28+ for v2),
`docs/DEPLOY.md`. **Update `progress.md` after every phase** (and this file if a rule changes).

## Stack (exact versions are in `package.json` / `pnpm-lock.yaml`)

Next.js 16 (App Router, `src/`, `proxy.ts`) · React 19 · TypeScript `~6.0` strict + `noUncheckedIndexedAccess` · Tailwind CSS 4 ·
shadcn/ui (`radix-nova`, **only** via `pnpm dlx shadcn@latest add`, `src/components/ui` never hand-edited) · Geist · zod 4 ·
Prisma **6.19** + PostgreSQL 17 · Auth.js v5 (jwt + Prisma adapter; password, GitHub, Google) · next-intl 4 · `@dnd-kit` · sharp + exifr ·
react-markdown · vitest 5 · Playwright · ESLint 9 + Prettier · knip. Package manager: **pnpm only**. Node >= 22.

## Commands

`pnpm dev | build | lint | typecheck | test | test:integration | db:migrate | db:seed`.
Gate before every commit: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build`.
Local DB: `docker compose -f compose.dev.yaml up -d db` (Postgres on `127.0.0.1:54340`, DBs `site` and `site_test`).

## Architecture (see docs/DECISIONS.md D-28..D-40)

- Admin edits the DB tables (working copy). "Pubblica" freezes everything into a `Publication` JSON snapshot
  (`src/lib/db/repositories/publication.ts`); the public site reads ONLY that (`src/lib/content/public.ts`, tag `publication`).
  Draft Mode (`/api/draft`) renders the working copy. Every admin write logs a `ChangeLog` row ("modifiche non pubblicate").
- `src/lib/content/schema.ts` = zod contracts (SiteContent, Snapshot…). `select.ts` = public visibility rules + limits
  (4 featured projects, 5 home photos, alt text required). Translatable text = `{en, it?}`, `tr()` falls back to EN.
- `src/lib/db/repositories/*` are the only Prisma users. Admin writes: `src/actions/admin/*` → `adminWrite()` (assertAdmin → zod →
  repository → change log → revalidate) returning `ActionResult`. Uploads: `POST /api/admin/upload` (JPG/PNG/WebP/AVIF, SVG logos → PNG).
- Public pages: `src/app/(site)/[locale]`, components in `src/components/{portfolio,site}`. Admin: `src/app/(admin)/admin/**`
  (Italian UI, strings inline), shell + form kit in `src/components/admin/{shell,form}`, pages in `src/components/admin/pages`.

## Rules

- English for code, identifiers, comments, commits, docs. Public UI strings only via `src/i18n/messages/{en,it}.json` (identical keys, tested).
- No `any`. No secrets in git (`.env*` ignored except `.env.example`; design PNG/HTML ignored: they contain private data).
- Migrations: `prisma migrate dev --name x` (never `db push`). Seed only creates what is missing (never overwrites admin edits).
- Design: tokens in `globals.css` only (no hex in components); blue text on dark = `text-brand-text`; hover-only motion; WCAG AA.
- Commits: small Conventional Commits. `main` deploys automatically (GitHub Actions → GHCR → VPS over SSH).
- A "Fact-Forcing Gate" hook asks for facts before first writes in a new directory: state them, then retry (do not disable the hook).
