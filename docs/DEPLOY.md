# Deploy

Production runs on the VPS behind the host nginx:

```
GitHub (push main / tag v*) ── CI (lint, typecheck, unit + integration tests, build)
   └─ images → ghcr.io/femattu/personal-website (app) + personal-website-migrate (migrations + seed)
      └─ ssh deploy@VPS "deploy <sha> <actor>"  (forced command: /opt/apps/personal-website/deploy.sh)
         └─ docker compose pull + up -d  →  db (postgres 17) → migrate → app (127.0.0.1:3220)
nginx (federicomattucci.tech, www → apex) → 127.0.0.1:3220
```

## On the server (`/opt/apps/personal-website`)

| File           | Content                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `compose.yaml` | copy of `deploy/compose.prod.yaml`                                                                                                |
| `deploy.sh`    | copy of `deploy/deploy.sh` (root-owned, the only thing the CI key may run)                                                        |
| `.env`         | production secrets (600, owner `deploy`): `POSTGRES_PASSWORD`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, OAuth, Resend |
| `.deployed`    | last deployed image tag                                                                                                           |

Volumes: `personal-website_db-data` (Postgres), `personal-website_storage-data` (uploads). Back them up together.

The initial admin password was generated on the server: `sudo cat /root/personal-website-admin-password.txt`
(change it with `pnpm auth:hash "<new password>"` locally, put the value in `.env`, then `docker compose up -d app`).

## GitHub secrets (repository → Settings → Secrets → Actions)

`VPS_HOST`, `VPS_USER` (`deploy`), `VPS_SSH_KEY` (private key of the forced-command key), `VPS_KNOWN_HOSTS`.
The registry token is the workflow's own short-lived `GITHUB_TOKEN`, sent on stdin and logged out after the pull.

## DNS + HTTPS

`federicomattucci.tech` and `www` must have an **A record → 189.105.39.174** (DNS is managed at Hostinger).
Once they resolve to the VPS:

```sh
sudo certbot --nginx -d federicomattucci.tech -d www.federicomattucci.tech --redirect
```

## OAuth (optional)

- Google: Google Cloud Console → Credentials → OAuth client (Web). Redirect URI
  `https://federicomattucci.tech/api/auth/callback/google`. Put `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` in `.env`.
- GitHub: Settings → Developer settings → OAuth Apps. Callback `https://federicomattucci.tech/api/auth/callback/github`.
  Put `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` in `.env`.

Then `cd /opt/apps/personal-website && docker compose up -d app`. The buttons appear on `/admin/login`; only `ADMIN_EMAIL` can sign in.

## Manual operations

```sh
cd /opt/apps/personal-website
docker compose ps
docker compose logs -f app
IMAGE_TAG=<sha> docker compose up -d      # roll back to a previous image
docker compose exec db pg_dump -U site site > backup.sql
```
