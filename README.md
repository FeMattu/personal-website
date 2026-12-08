# Federico Mattucci — portfolio

Personal portfolio and CV with a built-in admin, live at **https://federicomattucci.tech**.
English at `/`, Italian at `/it`. Everything on the site is editable from `/admin` (draft → publish).

Specification and design: [`docs/design/portfolio-spec.md`](docs/design/portfolio-spec.md) · decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md) ·
deploy: [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 + shadcn/ui · Geist · PostgreSQL 17 + Prisma 6 ·
Auth.js v5 (password, GitHub, Google; owner e-mail only) · next-intl · sharp + exifr · vitest + Playwright · Docker.

## How content works

- The admin edits a **working copy** (database tables). Changes autosave as drafts and are listed as "modifiche non pubblicate".
- **Pubblica** freezes the whole working copy into a validated JSON snapshot; the public site only ever reads the latest snapshot.
- **Anteprima** opens the site in Next.js Draft Mode (drafts visible); **Annulla tutte** restores the last published version.
- Limits enforced in the UI and on the server: 4 featured projects, 5 photos on the home page, English alt text required for photos.

## Local development

```sh
cp .env.example .env                                  # fill in AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_HASH
docker compose -f compose.dev.yaml up -d db           # Postgres on 127.0.0.1:54340 (site + site_test)
pnpm install
pnpm db:migrate && pnpm db:seed                       # schema + initial content from the CV
pnpm dev                                              # http://localhost:3000 — admin at /admin/login
```

`pnpm auth:hash "<password>"` prints the value for `ADMIN_PASSWORD_HASH`.

## Quality gate

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build
```

The same gate runs in GitHub Actions on every pull request; a push to `main` (or a `v*` tag) builds the Docker images,
pushes them to GHCR and deploys them to the VPS.
