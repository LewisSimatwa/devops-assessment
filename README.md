# DevOps Engineer Take-Home Assessment

Savannah Informatics take-home: a small web application taken from source control to
a monitored cloud deployment, plus a KVM bonus task.

**Stack:** React · Node.js/Express · PostgreSQL · Docker · Azure (VM, Blob Storage) ·
Terraform · GitHub Actions · Prometheus/Grafana · KVM

## Task overview

| Task | What | Where | Docs |
|---|---|---|---|
| 1 | Notes app (React + Express + Postgres) in Git | `app/backend/`, `app/frontend/`, `app/db/` | [docs/01-version-control.md](docs/01-version-control.md) |
| 2 | Containerisation | `app/Dockerfile`, `app/docker-compose.yml` | [docs/02-docker.md](docs/02-docker.md) |
| 3 | Azure VM, static IP, NSG, cloud-init, Nginx | `cloud/cloud-init.yaml` | [docs/03-cloud-vm.md](docs/03-cloud-vm.md) |
| 4 | Blob storage, access control, SAS | commands in docs | [docs/04-storage.md](docs/04-storage.md) |
| 5 | Infrastructure as code (Terraform) | `infra/terraform/` | [docs/05-iac.md](docs/05-iac.md) |
| 6 | CI/CD pipeline | `.github/workflows/`, `deploy/` | [docs/06-cicd.md](docs/06-cicd.md) |
| 7 | Monitoring, alerting, incident response | `monitoring/` | [docs/07-sre.md](docs/07-sre.md), [docs/07-incident-response.md](docs/07-incident-response.md) |
| Bonus | KVM virtual machine | `bonus-kvm/` | [docs/bonus-kvm.md](docs/bonus-kvm.md) |

AI reflection: [docs/ai-reflection.md](docs/ai-reflection.md) · Time log: [docs/time-log.md](docs/time-log.md)

*(Update the status of each task before you submit. Remove any row you did not finish rather than leaving it implied.)*

## Repository layout

```text
.
├── app/
│   ├── backend/           Express API (notes CRUD, /health, serves the built frontend)
│   ├── frontend/          React app (Vite)
│   ├── db/init.sql        Notes table schema
│   ├── Dockerfile         Multi-stage build (frontend build -> slim Node.js runtime, non-root)
│   ├── docker-compose.yml Local stack: app + Postgres
│   └── .env.example       Placeholder settings (real .env is git-ignored)
├── cloud/                 cloud-init for the VM (Nginx + landing page + ufw)
├── infra/terraform/       VNet, subnet, NSG, static IP, VM
├── deploy/                Production compose file, deploy script, Nginx proxy config
├── .github/workflows/     CI/CD pipeline
├── monitoring/            Prometheus, Alertmanager, blackbox, Grafana config
├── bonus-kvm/             cloud-init files and virt-install script for the KVM guest
└── docs/                  Per-task documentation
```

## Run it locally

Prerequisites: Docker with Compose.

```bash
cd app
cp .env.example .env        # set a real password in .env
docker compose up -d --build
```

Open <http://localhost:3000>. Health check: `curl http://localhost:3000/health`.

The compose file publishes Postgres on host port 5433 (localhost only). Inside the
Docker network the app reaches it on 5432.

## Deploy

Pushing to `main` runs the pipeline (`.github/workflows/deploy.yml`):

1. Build the Docker image and package it with the production compose file and schema.
2. Log in to Azure with OIDC (no client secret) and upload the release to Blob Storage.
3. Create a 15-minute, read-only user delegation SAS for that blob.
4. Run the deploy script on the VM through `az vm run-command` (no SSH from the pipeline).
5. Smoke-test `/health` through the VM's public IP.

Repository secrets (names only): `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`,
`AZURE_SUBSCRIPTION_ID`, `STORAGE_ACCOUNT`, `VM_IP`.

One-time VM setup (Docker, `/opt/notes/.env`, Nginx proxy from
`deploy/nginx-notes.conf`) was done by hand; see [docs/06-cicd.md](docs/06-cicd.md).

## Infrastructure as code

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars    # fill in your key path and IP
terraform init && terraform validate
terraform plan -out tfplan
terraform apply tfplan
terraform destroy                                # when finished
```

State is stored locally and is git-ignored.

## Monitoring

Prometheus, Alertmanager, node-exporter, blackbox-exporter and Grafana run in a
separate compose project on the VM. All ports are bound to `127.0.0.1` and reached
through an SSH tunnel. See [docs/07-sre.md](docs/07-sre.md).

## KVM bonus

```bash
cd bonus-kvm
./virt-install.sh        # needs libvirt/KVM, user-data and meta-data in this folder
```

Details and evidence: [docs/bonus-kvm.md](docs/bonus-kvm.md).

## AI usage

See [docs/ai-reflection.md](docs/ai-reflection.md) and the "AI usage" section of each
task document.