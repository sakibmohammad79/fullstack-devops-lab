#!/usr/bin/env bash
# Runs on the EC2 server (sent there by GitHub Actions through AWS SSM).
# Usage: deploy.sh <image-tag> <ecr-registry> <aws-region>
#
# Switches the backend and frontend to <image-tag>, checks the site, and goes
# back to the previous images if anything fails. Database migrations are not
# reversed by a rollback, so keep them backward compatible.
set -Eeuo pipefail

TAG="$1"
REGISTRY="$2"
REGION="$3"

APP_DIR="${APP_DIR:-/home/ubuntu/task-manager-deployment}"
BASE_URL="${BASE_URL:-http://127.0.0.1}"

NEW_BACKEND="$REGISTRY/task-backend:$TAG"
NEW_FRONTEND="$REGISTRY/task-frontend:$TAG"

cd "$APP_DIR"

# Never let two deploys run at the same time
exec 9>/tmp/task-manager-deploy.lock
flock -w 300 9

read_env() { sed -n "s|^$1=||p" .env | tr -d '\r' | tail -n 1; }

set_images() {
  sed -i -e "s|^BACKEND_IMAGE=.*|BACKEND_IMAGE=$1|" \
         -e "s|^FRONTEND_IMAGE=.*|FRONTEND_IMAGE=$2|" .env
}

start_app() {
  # nginx keeps old container addresses in memory, so reload it afterwards
  timeout 240 docker compose up -d --quiet-pull 2>&1 &&
    docker compose exec -T nginx nginx -s reload 2>&1
}

check_app() {
  local path ok
  # /api/tasks also proves that the database is reachable
  for path in /api/health /api/tasks /; do
    ok=0
    for _ in $(seq 1 15); do
      if curl -fsS -m 5 -o /dev/null "$BASE_URL$path"; then
        ok=1
        break
      fi
      sleep 2
    done
    if [ "$ok" -ne 1 ]; then
      echo "Check failed: $path"
      return 1
    fi
    echo "Check passed: $path"
  done
}

OLD_BACKEND="$(read_env BACKEND_IMAGE)"
OLD_FRONTEND="$(read_env FRONTEND_IMAGE)"
if [ -z "$OLD_BACKEND" ] || [ -z "$OLD_FRONTEND" ]; then
  echo "BACKEND_IMAGE or FRONTEND_IMAGE is missing from $APP_DIR/.env"
  exit 1
fi

# Log in with a temporary Docker config so no credentials stay on the server
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
aws ecr get-login-password --region "$REGION" |
  docker login --username AWS --password-stdin "$REGISTRY" >/dev/null 2>&1

# Pull first: if this fails, the running site has not been touched
echo "Pulling images for $TAG"
docker pull -q "$NEW_BACKEND"
docker pull -q "$NEW_FRONTEND"

echo "Starting $TAG"
set_images "$NEW_BACKEND" "$NEW_FRONTEND"

if start_app && check_app; then
  echo "Deployed $TAG"
else
  echo "Deploy failed. Going back to $OLD_BACKEND and $OLD_FRONTEND"
  set_images "$OLD_BACKEND" "$OLD_FRONTEND"
  if start_app && check_app; then
    echo "Rollback succeeded"
  else
    echo "ROLLBACK FAILED: the site needs manual attention"
  fi
  exit 1
fi

# Free disk space: remove only older commit-tagged images of this app.
# The current and previous versions, and manual tags such as 1.0, are kept.
docker images --format '{{.Repository}}:{{.Tag}}' |
  grep -E "^$REGISTRY/task-(backend|frontend):[0-9a-f]{40}$" |
  grep -vxF -e "$NEW_BACKEND" -e "$NEW_FRONTEND" -e "$OLD_BACKEND" -e "$OLD_FRONTEND" |
  xargs -r docker rmi >/dev/null 2>&1 || true
