#!/usr/bin/env bash
set -euo pipefail

# Syncs local repo files (excluding node_modules/data/dist) to the GCP VM
# and runs `docker compose up -d --build` (Caddy auto-provisions HTTPS for imissaim.com).
#
# Usage:
#   ./deploy/gcp-deploy.sh

ZONE="${ZONE:-us-east1-b}"
INSTANCE_NAME="${INSTANCE_NAME:-imissaim-vm}"
REMOTE_DIR="/opt/imissaim"

echo "==> Packaging app source..."
TMP_TAR="$(mktemp /tmp/imissaim-src.XXXXXX.tar.gz)"
trap 'rm -f "$TMP_TAR"' EXIT

git archive --format=tar.gz -o "$TMP_TAR" HEAD

echo "==> Uploading source archive to $INSTANCE_NAME ($ZONE)..."
gcloud compute scp "$TMP_TAR" "${INSTANCE_NAME}:/tmp/imissaim-src.tar.gz" --zone="$ZONE"

echo "==> Building and starting containers on $INSTANCE_NAME..."
gcloud compute ssh "$INSTANCE_NAME" --zone="$ZONE" --command="
  set -e
  sudo mkdir -p ${REMOTE_DIR}
  sudo tar -xzf /tmp/imissaim-src.tar.gz -C ${REMOTE_DIR}
  rm -f /tmp/imissaim-src.tar.gz
  cd ${REMOTE_DIR}
  sudo docker compose up -d --build
  sudo docker compose ps
"

echo ""
echo "==> Deployed! Check https://imissaim.com/api/health"
