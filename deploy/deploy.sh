#!/bin/sh
set -eu
mkdir -p /opt/notes/releases
cd /opt/notes/releases
curl -fsSL -o release.tar.gz "$ARTIFACT_URL"
rm -rf current && mkdir current
tar -xzf release.tar.gz -C current
docker load -i current/image.tar
cd current
docker compose --env-file /opt/notes/.env -f docker-compose.prod.yml up -d --remove-orphans
docker image prune -f
echo DEPLOY_OK