**Approach:** I built a small notes app with list, add and delete. React, Node.js and PostgreSQL are the stack. DB credentials are in a gitignored `.env`, and `.env.example` has placeholders. Postgres runs in a container with its port bound to `127.0.0.1` only, so it isn't reachable from outside the machine.

**Challenges:** One dependency was missing in my `package.json`. I caught it when I ran the app locally and installed the dependency.

**AI usage:** Used AI to generate the code for the web application and the DB.

**Time spent:** 30 min

# Git history

```powershell
git log --oneline
```

```text
f0e6a7a Initial commit
```
