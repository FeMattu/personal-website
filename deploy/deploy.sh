#!/bin/sh
# Deploy entry point on the VPS. It is the FORCED COMMAND of the CI deploy key in
# ~deploy/.ssh/authorized_keys, so that key can only ever run this script:
#
#   command="/opt/apps/personal-website/deploy.sh",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA... ci-deploy
#
# The CI sends `deploy <git-sha> <github-actor>` as the SSH command and the short-lived GITHUB_TOKEN on stdin
# (used only to pull the private GHCR images, then logged out). Anything else is rejected.
set -eu

APP_DIR=/opt/apps/personal-website
cd "$APP_DIR"

# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-}
[ "${1:-}" = "deploy" ] || { echo "usage: deploy <sha> <actor>" >&2; exit 2; }
TAG="${2:-}"
ACTOR="${3:-}"
echo "$TAG" | grep -Eq '^[0-9a-f]{7,40}$|^v[0-9]+\.[0-9]+\.[0-9]+$' || { echo "invalid tag" >&2; exit 2; }
echo "$ACTOR" | grep -Eq '^[A-Za-z0-9-]{1,39}$' || { echo "invalid actor" >&2; exit 2; }

TOKEN=$(head -c 4096)
[ -n "$TOKEN" ] || { echo "missing registry token on stdin" >&2; exit 2; }

export DOCKER_CONFIG="$APP_DIR/.docker"
mkdir -p "$DOCKER_CONFIG"
printf '%s' "$TOKEN" | docker login ghcr.io -u "$ACTOR" --password-stdin >/dev/null
trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

export IMAGE_TAG="$TAG"
docker compose pull --quiet app migrate
docker compose up -d --remove-orphans
echo "IMAGE_TAG=$TAG" > "$APP_DIR/.deployed"

# Wait for the app healthcheck (Next.js standalone server answers /api/health).
for i in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:${APP_PORT:-3220}/api/health" >/dev/null 2>&1; then
    echo "deployed $TAG"
    docker image prune -f --filter "until=168h" >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 2
done
echo "app did not become healthy" >&2
docker compose logs --tail=80 app >&2 || true
exit 1
