#!/usr/bin/env bash
set -euo pipefail

# Builds client + server locally (takes <1s), uploads a lightweight runtime bundle
# to the GCP e2-micro VM, and restarts containers via docker compose (~10s total!).
#
# Usage:
#   ./deploy/gcp-deploy.sh

ZONE="${ZONE:-us-east1-b}"
INSTANCE_NAME="${INSTANCE_NAME:-imissaim-vm}"
REMOTE_DIR="/opt/imissaim"

echo "==> Building client & server locally..."
npm run build

echo "==> Packaging runtime bundle..."
TMP_TAR="$(mktemp /tmp/imissaim-deploy.XXXXXX.tar.gz)"
trap 'rm -f "$TMP_TAR"' EXIT

tar -czf "$TMP_TAR" \
  package.json \
  package-lock.json \
  Dockerfile.prod \
  docker-compose.yml \
  Caddyfile \
  dist \
  dist-server

echo "==> Uploading runtime bundle to $INSTANCE_NAME ($ZONE)..."
gcloud compute scp "$TMP_TAR" "${INSTANCE_NAME}:/tmp/imissaim-deploy.tar.gz" --zone="$ZONE"

echo "==> Building and starting containers on $INSTANCE_NAME..."
gcloud compute ssh "$INSTANCE_NAME" --zone="$ZONE" --command="
  set -e
  sudo mkdir -p ${REMOTE_DIR}
  sudo rm -rf ${REMOTE_DIR}/dist ${REMOTE_DIR}/dist-server ${REMOTE_DIR}/.dockerignore
  sudo tar -xzf /tmp/imissaim-deploy.tar.gz -C ${REMOTE_DIR}
  rm -f /tmp/imissaim-deploy.tar.gz
  cd ${REMOTE_DIR}
  sudo docker compose up -d --build
  sudo docker compose ps
"

echo ""
echo "==> Deployed! Check https://imissaim.com/api/health"
