#!/usr/bin/env bash
set -euo pipefail

# Provisions a GCP Always Free e2-micro VM (us-east1-b, 30GB standard disk)
# with Docker + Docker Compose installed and HTTP/HTTPS ports open.
#
# Usage:
#   PROJECT_ID=your-gcp-project-id ./deploy/gcp-setup.sh

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
ZONE="${ZONE:-us-east1-b}"
INSTANCE_NAME="${INSTANCE_NAME:-imissaim-vm}"

if [[ -z "$PROJECT_ID" ]]; then
  echo "Error: Set PROJECT_ID or run 'gcloud config set project YOUR_PROJECT_ID' first."
  exit 1
fi

echo "==> Using GCP Project: $PROJECT_ID (Zone: $ZONE, VM: $INSTANCE_NAME)"
gcloud config set project "$PROJECT_ID"

echo "==> Enabling Compute Engine API (if not already enabled)..."
gcloud services enable compute.googleapis.com

echo "==> Ensuring firewall rules allow HTTP (80) and HTTPS (443)..."
gcloud compute firewall-rules describe default-allow-http >/dev/null 2>&1 || \
  gcloud compute firewall-rules create default-allow-http \
    --allow=tcp:80 --target-tags=http-server --description="Allow HTTP"

gcloud compute firewall-rules describe default-allow-https >/dev/null 2>&1 || \
  gcloud compute firewall-rules create default-allow-https \
    --allow=tcp:443 --target-tags=https-server --description="Allow HTTPS"

echo "==> Creating Always Free e2-micro VM ($INSTANCE_NAME)..."
gcloud compute instances create "$INSTANCE_NAME" \
  --zone="$ZONE" \
  --machine-type=e2-micro \
  --image-family=ubuntu-2404-lts-amd64 \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=30GB \
  --boot-disk-type=pd-standard \
  --tags=http-server,https-server \
  --metadata=startup-script='#! /bin/bash
set -e
apt-get update
apt-get install -y ca-certificates curl git
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
'

EXTERNAL_IP=$(gcloud compute instances describe "$INSTANCE_NAME" \
  --zone="$ZONE" \
  --format='get(networkInterfaces[0].accessConfigs[0].natIP)')

echo ""
echo "================================================================"
echo "VM Created! External IP: $EXTERNAL_IP"
echo ""
echo "Next steps:"
echo "1. Point DNS for imissaim.com (A record) and www.imissaim.com (A record) to: $EXTERNAL_IP"
echo "2. Wait ~60s for Docker install to finish, then deploy with:"
echo "     ./deploy/gcp-deploy.sh"
echo "================================================================"
