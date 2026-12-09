**1. What did you use AI for across the tasks? Answer per task, not in general.**

- **Task 1 (Version control):** Generated the React/Node.js/Postgres notes app code and the DB schema. I ran it locally and fixed a missing dependency.
- **Task 2 (Docker):** Drafted the multi-stage Dockerfile and Compose file. I changed the host port to 5433 and debugged the `DB_PORT` mismatch myself.
- **Task 3 (Cloud VM):** Drafted the cloud-init script and `az` commands. I changed the VM size, image and region to fit quota limits.
- **Task 4 (Storage):** Drafted the CLI commands, doc structure, and versioning/soft-delete commands. I ran them and debugged the 409.
- **Task 5 (IaC):** Drafted the Terraform boilerplate. I changed the VM size, image, prefix, address space and key path.
- **Task 6 (CI/CD):** Drafted the compose file, deploy script, Nginx config and workflow. I ran everything and changed the deploy script from Bash to POSIX `sh`.
- **Task 7 (SRE):** Drafted the monitoring config files and helped debug Grafana. I chose the scope, built the dashboard, set the SLO and thresholds, and ran the drill.
- **Bonus task:** AI drafted most of the commands for me.

**2. Which tools did you use? Include any spec-driven development or agent workflow framework, for example Superpowers, GSD, Spec Kit, OpenSpec or BMAD, and describe how the workflow actually ran for you. If you did not use one, tell us how you structured the work instead.**

I didn't use any spec-driven frameworks like Spec Kit, BMAD, OpenSpec, GSD or Superpowers. Instead, I worked through a back-and-forth process with AI, specifically Sonnet 5.5 and GPT-6. I would explain what I wanted or ask a question, then use the AI's suggestions to draft configurations, scripts or commands. I then executed them myself in PowerShell or over SSH, checked the results, and went back to the AI whenever something didn't work or needed adjusting. The AI helped with drafting and troubleshooting, but I was responsible for making decisions, running commands and verifying the results.

**3. Give one example where an AI suggestion improved your work. What did you prompt it with?**

The AI identified that `run-command` uses `sh`, not Bash, and that "Enable succeeded" doesn't mean the deployment worked. Switching to a POSIX-compatible script and adding a `DEPLOY_OK` check ensured failed deployments were properly flagged in the pipeline.

My prompt was:

> Why is my deploy script failing with an Illegal option -o pipefail when the pipeline says 'Enable succeeded'?

**4. Give one example where AI output was wrong, incomplete or subtly unsafe, such as an over-broad permission, an open port or a deprecated resource, and how you caught it.**

- **The federated credential subject (Task 6):** The AI initially gave me the wrong subject format, causing an `AADSTS700213` login error. I checked the error message, found the exact subject GitHub was sending, and updated the credential to match it.
- **The unnecessary open port 443:** The AI included port 443 in my NSG, UFW and Terraform rules, even though my setup only uses HTTP on port 80. I later realised there was no TLS certificate or service listening on 443, making it an unnecessary security exposure.

I removed the 443 rule from the NSG. The rule list now shows only SSH (from my IP) and HTTP:

```powershell
az network nsg rule list -g $RG --nsg-name nsg-web -o table
```

```text
Name            ResourceGroup      Priority    SourcePortRanges    SourceAddressPrefixes    SourceASG    Access    Protocol    Direction    DestinationPortRanges    DestinationAddressPrefixes    DestinationASG
--------------  -----------------  ----------  ------------------  -----------------------  -----------  --------  ----------  -----------  -----------------------  ----------------------------  ----------------
allow-ssh-myip  devops-assessment  100         *                   <my-ip>/32               None         Allow     TCP         Inbound      22                       *                             None
allow-http      devops-assessment  110         *                   *                        None         Allow     Tcp         Inbound      80                       *                             None
```

**5. Name two decisions you made without AI, and why you trusted your own judgment there.**

- **SSH security:** I chose the `/32` rule and key-only authentication myself. A wider rule or password login would have worked, but exposed more than necessary.
- **SLO and monitoring:** The AI drafted the configs, but I decided what to measure. I defined availability as the full user journey through Nginx, the app and Postgres, and chose a 99% SLO over 30 days because it was realistic for a single VM.

**6. Point us at one part of your code, configuration or infrastructure you would struggle to defend, and tell us why.**

`az vm run-command` executes deployment scripts as root, giving the pipeline more privileges than necessary. This increases the security risk. In production, I'd use a dedicated deploy user with limited permissions.
