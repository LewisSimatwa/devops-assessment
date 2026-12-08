**Approach:** The pipeline builds the image, tars it up with the compose file and `init.sql`, uploads it to Blob, and gets the VM to deploy it, without ever SSHing in. The reason is that my NSG only allows SSH from my IP. GitHub runners have changing IPs, so SSH from the pipeline would be blocked, and opening port 22 to the world would undo Task 3. So the pipeline uses `az vm run-command` instead, which goes through Azure's control plane and needs no open port or SSH key. The one-time VM setup (Docker, `.env`, Nginx) I did by hand over SSH. The Nginx config is in the repo as `deploy/nginx-notes.conf`.

**Challenges:** `deploy.sh` had `#!/bin/bash` with `pipefail`, but `run-command` runs scripts with `sh` (dash), so it died on line 3. The step still said "Enable succeeded" because `run-command` reports delivery, not success. The 502 from the smoke test caught it. Fixed by making the script POSIX and adding an `echo DEPLOY_OK` marker that the workflow greps for, so it fails for real next time.

**AI usage:** AI drafted the compose file, deploy script, Nginx config and workflow. I ran everything and changed several things, like the deploy script from Bash to POSIX `sh`.

**Time spent:** 1 hr 17 min

# Successful deployment

```powershell
ssh -i C:.../<sshkey> azureuser@172.198.78.249
```

```text
Welcome to Ubuntu 24.04.5 LTS (GNU/Linux 7.0.0-1020-azure x86_64)

 * Documentation:  https://help.ubuntu.com
 * Management:     https://landscape.canonical.com
 * Support:        https://ubuntu.com/pro

 System information as of Mon Dec  7 20:41:42 UTC 2026

  System load:  0.06               Processes:             141
  Usage of /:   11.6% of 28.02GB   Users logged in:       0
  Memory usage: 6%                 IPv4 address for eth0: 10.0.0.4
  Swap usage:   0%

 * Canonical Workshop gives developers fast, composable, reproducible, and
   secure developer environments that are perfect for agentic workflows.

   https://ubuntu.com/workshop

1 device has a firmware upgrade available.
Run `fwupdmgr get-upgrades` for more information.

Expanded Security Maintenance for Applications is not enabled.

11 updates can be applied immediately.
7 of these updates are standard security updates.
To see these additional updates run: apt list --upgradable

1 additional security update can be applied with ESM Apps.
Learn more about enabling ESM Apps service at https://ubuntu.com/esm

New release '26.04.1 LTS' available.
Run 'do-release-upgrade' to upgrade to it.

Last login: Mon Dec  7 20:41:43 2026 from <my-ip>
```

```bash
sudo docker ps
```

```text
CONTAINER ID   IMAGE               COMMAND                  CREATED          STATUS                    PORTS                      NAMES
75c976b98129   notes-app:latest    "docker-entrypoint.s…"   22 minutes ago   Up 22 minutes (healthy)   127.0.0.1:3000->3000/tcp   notes-app-1
4de674c50787   postgres:16-alpine  "docker-entrypoint.s…"   22 minutes ago   Up 22 minutes (healthy)   5432/tcp                   notes-db-1
```

```bash
curl -X GET http://localhost:3000/health
```

```json
{ "status": "ok" }
```

# Release artifacts

```powershell
az storage blob list --account-name "stdevopsassess" --container-name "artifacts" --prefix "releases/" --auth-mode login -o table
```

```text
Name                                                                 Blob Type    Blob Tier    Length     Content Type        Last Modified              Snapshot
-------------------------------------------------------------------  -----------  -----------  ---------  ------------------  -------------------------  ----------
releases/notes-app-482adfb062c0ef223b5fd3848c2189064439c083.tar.gz   BlockBlob    Hot          49984894   application/x-tar   2026-12-07T20:19:30+00:00
releases/notes-app-defc5182e40c6d6452bb9464291c4a401ee2481a.tar.gz   BlockBlob    Hot          49984469   application/x-tar   2026-12-07T20:10:46+00:00
```

# Federated credentials

```powershell
az ad app federated-credential list --id $APP -o json
```

```json
[
  {
    "audiences": ["api://AzureADTokenExchange"],
    "description": "",
    "id": "0baf5c12-bf8f-4818-a5e3-fda17dd59b64",
    "issuer": "https://token.actions.githubusercontent.com",
    "name": "github-main",
    "subject": "repo:LewisSimatwa@159625440/devops-assessment@1483838808:ref:refs/heads/main"
  }
]
```

# RBAC assignment

```powershell
az role assignment list --assignee "6f759c5d-f754-4bac-955a-9fdf169c1f88" --all -o table
```

```text
Principal                             Role                            Scope
------------------------------------  ------------------------------  ----------------------------------------------------------------------------------------------------------------------------------
6f759c5d-f754-4bac-955a-9fdf169c1f88  Virtual Machine Contributor     /subscriptions/<sub-id>/resourceGroups/devops-assessment/providers/Microsoft.Compute/virtualMachines/vm-web
6f759c5d-f754-4bac-955a-9fdf169c1f88  Storage Blob Data Contributor   /subscriptions/<sub-id>/resourceGroups/devops-assessment/providers/Microsoft.Storage/storageAccounts/stdevopsassess
```

# No client secret exists

Authentication uses Microsoft Entra ID Workload Identity Federation.

```powershell
az ad app credential list --id "6f759c5d-f754-4bac-955a-9fdf169c1f88" -o table
```

```text
- no output means no secret
```
