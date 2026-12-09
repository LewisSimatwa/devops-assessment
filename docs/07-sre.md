**Approach:** I kept Task 7 focused on availability: can a user reach a working app right now? A blackbox probe hits `/health` through Nginx every 15s, so it tests the same path users take (Nginx, app, Postgres). Prometheus evaluates four alert rules: `AppDown`, `AppSlow`, and two that catch the monitoring itself breaking. Alertmanager shows them in its UI, and a Grafana dashboard I built by hand shows app status, probe latency and a 30-day availability SLO (99% of probes succeed). Everything binds to `127.0.0.1` and I reach it over an SSH tunnel, because Docker bypasses `ufw`. I proved the alerts work by stopping the app container and timing `AppDown` from Pending to Firing to Resolved. 

**Challenges:** A dead probe produces no data instead of a 0, so `AppDown` alone would stay silent. I added rules for missing data and down targets. Prometheus retention was 7 days but my SLO panel looks back 30, so I raised retention to match.

**AI usage:** It made me the config files and helped me debug the Grafana setup. I chose the scope, ran everything on my own on the VM, built the dashboard, picked the SLO and thresholds, and ran the drill.

**Time spent:** 2hrs 47mins

**Dashboard as code:** The dashboard "Notes app availability" is exported as JSON and stored in the repo at `monitoring/grafana/dashboards/availability.json`. It has three panels: App up (probe_success), Health probe latency (probe_duration_seconds) and Availability SLO (30-day average of probe_success). I built it by hand in the Grafana UI and exported it afterwards (Share, then Export, then Export as JSON). The dashboard can then be recreated again using that json.

# `docker compose ps`: all four containers up, ports bound to 127.0.0.1

```bash
sudo docker compose -f docker-compose.monitoring.yml ps
```

```text
NAME                        IMAGE                       COMMAND                  SERVICE        CREATED          STATUS          PORTS
monitoring-alertmanager-1   prom/alertmanager:v0.27.0   "/bin/alertmanager -…"   alertmanager   10 seconds ago   Up 5 seconds    127.0.0.1:9093->9093/tcp
monitoring-blackbox-1       prom/blackbox-exporter:v0.25.0   "/bin/blackbox_expor…"   blackbox   10 seconds ago   Up 5 seconds    9115/tcp
monitoring-grafana-1        grafana/grafana:11.3.0      "/run.sh"                grafana        10 seconds ago   Up 5 seconds    127.0.0.1:3001->3000/tcp
monitoring-prometheus-1     prom/prometheus:v2.55.1     "/bin/prometheus --c…"   prometheus     10 seconds ago   Up 5 seconds    127.0.0.1:9090->9090/tcp
```

# `promtool check config` and `check rules`: both SUCCESS, 4 rules found

```bash
sudo docker compose -f docker-compose.monitoring.yml exec prometheus promtool check config /etc/prometheus/prometheus.yml
```

```text
Checking /etc/prometheus/prometheus.yml
  SUCCESS: 1 rule files found
 SUCCESS: /etc/prometheus/prometheus.yml is valid prometheus config file syntax

Checking /etc/prometheus/alert-rules.yml
  SUCCESS: 4 rules found
```

# Probe test from inside the blackbox container: HTTP 200 from `/health` via Nginx

```bash
sudo docker compose -f docker-compose.monitoring.yml exec blackbox wget -qS -O /dev/null http://host.docker.internal/health
```

```text
  HTTP/1.1 200 OK
  Server: nginx/1.24.0 (Ubuntu)
  Date: Tue, 08 Dec 2026 08:06:18 GMT
  Content-Type: application/json; charset=utf-8
  Content-Length: 15
  Connection: close
  X-Powered-By: Express
  ETag: W/"f-VaSQ4oDUiZblZNAEkkN+sX+q3Sg"
```

# What counts as an incident

The app is unreachable for users or unhealthy, so `/health` is failing through Nginx, or performance becomes so bad that the SLO is at risk.

# Detection and alerting

Prometheus alerts provide the initial detection:

- `AppDown`: Detects application availability failures.
- `AppSlow`: Detects degraded application response times.
- `ScrapeTargetDown`: Detects when Prometheus cannot scrape a monitoring target.
- `ProbeDataMissing`: Detects missing blackbox probe data. This is important because a failed probe may stop producing metrics entirely, meaning `AppDown` alone may not detect the failure.

# Triage, in order

1. Check it's real, not the probe: `curl.exe http://<vm-ip>/health` from my machine.
2. Is the VM up? `az vm get-instance-view ...` → expect Ready.
3. Are the containers up? `docker ps -a` on the VM.
4. Read the logs: `docker logs --tail 50 notes-app-1`.
5. Check dependencies: verify Nginx and PostgreSQL are okay and inspect logs where necessary.
6. Recent changes: if a deployment happened shortly before the incident, investigate it as a potential cause.

# The drill I ran

I stopped `notes-app-1` and watched `AppDown` go Pending → Firing, then Resolved after I started it again. I timed both. That's the proof it works, not just that the config parses.

# Recovery

Old releases stay in Blob, soft-delete holds deleted blobs for 7 days, and versioning keeps prior versions. Rollback is manual, by re-deploying a previous release or restoring the blob. It works but it's slow, and I'd automate it in production.

After recovery I verify container health, test the `/health` endpoint externally and confirm that monitoring alerts have returned to normal.

# Post-incident review

After resolving an incident, I would document the root cause, impact, detection and recovery times, corrective actions, and any monitoring or deployment improvements needed to prevent recurrence.
