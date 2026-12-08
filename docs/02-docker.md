**Approach:** Successfully built and ran the Docker containers for the application and database. Verified that the web application is accessible and the health check endpoint returns a 200 OK status. Confirmed that the application is running as a non-root user inside the container.

**Challenges:** Port conflict with the default PostgreSQL port (5432) on my laptop. Resolved by changing the host port mapping to 5433 in the `docker-compose.yml` file.

**AI usage:** Used AI to create the Dockerfile and the `docker-compose.yml` file.

**Time spent:** 40 min to build, run, and verify the application and database containers.

# Successful build and run of the Docker containers

```powershell
docker compose up -d --build
```

```text
[+] Building 2.6s (18/18) FINISHED
 => [internal] load local bake definitions                       0.0s
 => => reading from stdin 635B                                   0.0s
 => [internal] load build definition from Dockerfile             0.0s
 => => transferring dockerfile: 627B                             0.0s
 => [internal] load metadata for docker.io/library/node:20-alpine 1.2s
 => [internal] load .dockerignore                                0.0s
 => => transferring context: 103B                                0.0s
 => [frontend-build 1/6] FROM docker.io/library/node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632 0.1s
 => => resolve docker.io/library/node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f6093 0.0s
 => [internal] load build context                                0.0s
 => => transferring context: 978B                                0.0s
 => CACHED [stage-1 2/6] WORKDIR /app                            0.0s
 => CACHED [stage-1 3/6] COPY backend/package*.json ./           0.0s
 => CACHED [stage-1 4/6] RUN npm ci --omit=dev                   0.0s
 => CACHED [stage-1 5/6] COPY backend/ ./                        0.0s
 => CACHED [frontend-build 2/6] WORKDIR /build                   0.0s
 => CACHED [frontend-build 3/6] COPY frontend/package*.json ./   0.0s
 => CACHED [frontend-build 4/6] RUN npm ci                       0.0s
 => CACHED [frontend-build 5/6] COPY frontend/ ./                0.0s
 => CACHED [frontend-build 6/6] RUN npm run build                0.0s
 => CACHED [stage-1 6/6] COPY --from=frontend-build /build/dist ./public 0.0s
 => exporting to image                                           0.2s
 => => exporting layers                                          0.0s
 => => exporting manifest sha256:d124f4bdd0484b7a8fcd2534f2b2470559a9d2d2ebca1454ee077987c8b3b1d1 0.0s
 => => exporting config sha256:c8df202eaa39c013571c60462e41e079b1182ffebe77d1f63e5f7860e235dfef 0.0s
 => => exporting attestation manifest sha256:2bf6e21375124997a8983cde211ab75509f298f9880db739613fe06cd276126d 0.1s
 => => exporting manifest list sha256:a6cba43b6c830814cc848ab37b48e13c143b28910beff6b65f87fa3ca34948f4 0.0s
 => => naming to docker.io/library/devops-assessment-app:latest  0.0s
 => => unpacking to docker.io/library/devops-assessment-app:latest 0.0s
 => resolving provenance for metadata file                       0.0s
[+] up 5/5
 ✔ Image devops-assessment-app      Built     3.4s
 ✔ Volume devops-assessment_pgdata  Created   0.0s
 ✔ Network devops-assessment_default Created  0.1s
 ✔ Container devops-assessment-db-1  Healthy  6.1s
 ✔ Container devops-assessment-app-1 Started  6.2s
```

```powershell
docker compose ps
```

```text
NAME                      IMAGE                  COMMAND                  SERVICE   CREATED          STATUS                    PORTS
devops-assessment-app-1   devops-assessment-app  "docker-entrypoint.s…"   app       16 seconds ago   Up 9 seconds (healthy)    0.0.0.0:3000->3000/tcp, [::]:3000->3000/tcp
devops-assessment-db-1    postgres:16-alpine     "docker-entrypoint.s…"   db        16 seconds ago   Up 15 seconds (healthy)   127.0.0.1:5433->5432/tcp
```

# Accessible web application and health check endpoint

```powershell
curl.exe http://localhost:3000/api/notes
```

```json
[
  { "id": 2, "body": "test note 2", "created_at": "2026-12-07T14:13:43.199Z" },
  { "id": 1, "body": "test note 1", "created_at": "2026-12-07T14:13:38.503Z" }
]
```

```powershell
curl http://localhost:3000/health
```

```text
StatusCode        : 200
StatusDescription : OK
Content           : {"status":"ok"}
RawContent        : HTTP/1.1 200 OK
                    Connection: keep-alive
                    Keep-Alive: timeout=5
                    Content-Length: 15
                    Content-Type: application/json; charset=utf-8
                    Date: Mon, 07 Dec 2026 13:53:39 GMT
                    ETag: W/"f-VaSQ4oDUiZblZNAEkkN+s...
Forms             : {}
Headers           : {[Connection, keep-alive], [Keep-Alive, timeout=5], [Content-Length, 15], [Content-Type, application/json;
                    charset=utf-8]...}
Images            : {}
InputFields       : {}
Links             : {}
ParsedHtml        : mshtml.HTMLDocumentClass
RawContentLength  : 15
```

# Running as non-root user inside the container

```powershell
docker compose exec app whoami
```

```text
node
```
