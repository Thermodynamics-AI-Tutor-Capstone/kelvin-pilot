# Kelvin pilot for the GB10

**Editing the website?** Start with the [teammate website editing guide](docs/WEBSITE-EDITING.md) for local setup, the file map, design conventions, and the branch/PR workflow. The current website refresh is on `codex/landing-page-refresh`.

This is the GB10 deployment repository for Kelvin. It was copied from the [Vercel demo](https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-mcp), but it has its own code, database, model connection, and release process. Changes here do not deploy the demo.

Kelvin serves a public landing page at `https://kelvin.me.psu.edu/`, the student MCP at `https://kelvin.me.psu.edu/mcp`, and the student and professor dashboard at `https://kelvin.me.psu.edu/dashboard`. Gary's NGINX container handles HTTPS and forwards requests to the Kelvin container. Docker Compose runs Kelvin and a private PostgreSQL database. Kelvin sends model requests to the GB10's shared Ollama service at `http://ollama:11434`. Qdrant is not needed for this version.

## Bring it up on the GB10

1. Clone this repository into `/opt/docker/kelvin` on the GB10.
2. Confirm that the shared `ai-network` Docker network exists and that Ollama has **`qwen3:8b`** loaded. The model tag can be changed in `.env`.
3. Run `./scripts/init-gb10.sh`. It creates `.env` and a random database password in `secrets/db_password.txt`; neither file belongs in Git.
4. Run `./scripts/preflight-gb10.sh`.
5. Run `docker compose up -d --build`, then `docker compose ps`.
6. Have NGINX forward `kelvin.me.psu.edu` to the Kelvin service on port 3337. The Node app serves the landing page at `/`, the dashboard at `/dashboard`, and the connector at `/mcp`. [GB10 handoff details](docs/GB10-HANDOFF.md) cover the proxy settings.
7. Install a TLS certificate valid for `kelvin.me.psu.edu` and redirect HTTP to HTTPS. The MCP OAuth endpoints advertise HTTPS and require a working certificate for clients to connect.
8. Check `https://kelvin.me.psu.edu/ready`. It should report `ready: true`, with both `database` and `model` true.

### If Kelvin cannot read the database password

On the GB10, `init-gb10.sh` creates `secrets/db_password.txt` with mode `600`. Docker Compose bind-mounts that file as a secret, but the image runs as the `node` user (UID 1000). On this shared host, UID 1000 belongs to the host's `administrator` account. Do not grant that account access to Kelvin's password file.

If `docker compose ps` leaves Kelvin at `health: starting` or `unhealthy`, check `/ready` inside the container:

```sh
docker compose exec -T kelvin node -e "fetch('http://127.0.0.1:3337/ready').then(async r => console.log(r.status, await r.text()))"
```

If it reports `database: false`, check the error without printing the password:

```sh
docker compose exec -T kelvin node -e "import('./persistence.mjs').then(m => m.storedEvents()).then(() => console.log('DB query OK')).catch(e => { console.error(e.message); process.exitCode = 1 })"
```

For `EACCES: permission denied, open '/run/secrets/kelvin_db_password'`, create a **local** Compose override so only the Kelvin process runs as the host user who owns the file. Run these commands from `/opt/docker/kelvin` and first confirm `docker-compose.override.yml` does not already exist:

```sh
ls docker-compose.override.yml
printf 'services:\n  kelvin:\n    user: "%s:%s"\n' "$(id -u)" "$(id -g)" > docker-compose.override.yml
docker compose config --quiet
docker compose up -d --no-deps kelvin
docker compose exec -T kelvin sh -c 'test -r /run/secrets/kelvin_db_password && echo readable'
docker compose exec -T kelvin node -e "fetch('http://127.0.0.1:3337/ready').then(async r => console.log(r.status, await r.text()))"
```

The final response should be HTTP 200 with `database: true` and `model: true`. Keep the override on this host for future `docker compose up -d --build` runs. It is ignored by Git because it contains a machine-specific UID. If an override already exists, merge the `user` setting into it instead of replacing it.

The database is stored in the `postgres_data` Docker volume. It starts empty and does **not** copy accounts or student records from the Vercel demo. There is no exposed database port. Application request logs go to Docker logs; MCP event records go to PostgreSQL.

## Updating and operating

Pull the desired commit and run `docker compose up -d --build`. The database volume stays in place. `docker compose logs -f kelvin` shows application and request logs. Back up the database before significant updates:

```sh
docker compose exec -T db pg_dump -U kelvin -d kelvin -Fc > kelvin-backup.dump
```

GitHub Actions runs the Node tests, validates Compose, and builds the image. It does not deploy to the GB10; Gary or the operator controls that host.

## Traffic and sign-in

Every HTTP request produces one structured JSON request record in the Kelvin container logs, including route, status, timing, request ID, and MCP method/tool name when applicable. Request bodies and authorization headers are not logged. Compose retains five 10 MB log files; it is a short-term operations log, not a permanent traffic archive. MCP tool-call events are also stored in PostgreSQL for course activity analysis. Health checks hit `/ready` every 30 seconds, so filter those out when counting visitor traffic.

From `/opt/docker/kelvin`, these read-only commands show recent non-health traffic and the stored MCP event count:

```sh
docker compose logs --since 24h --no-color kelvin | grep '"event":"request"' | grep -v '"path":"/ready"' | wc -l
docker compose exec -T db psql -U kelvin -d kelvin -Atc 'SELECT count(*) FROM kelvin_rpc_events'
```

The pilot's PSU-email student flow does not verify identity. See the [Penn State SSO plan](docs/PENN-STATE-SSO-PLAN.md) for the IAM registration and integration steps.
Instructor self-registration is disabled by default because a typed PSU email does not prove faculty status. An operator can provision an approved instructor with `node provision-role.mjs instructor <psu-email> <name>` in the GB10 application environment and deliver the generated password through an approved private channel. Set `KELVIN_ENABLE_INSTRUCTOR_REGISTRATION=1` only for isolated local tests. The [Spring readiness audit](docs/SPRING-2027-PILOT-READINESS.md) maps Xiang's requested workflow to deployed and outstanding work.

## Faculty studio and operator view

The dashboard Library is one file tree for lessons, teaching rules, and uploaded files. Its selector switches between the global template and actual instructor courses; operators can select every course. The two built-in entries are **Global template** and Dr. O’Connor’s **Summer 2023** section. Kelvin no longer invents a default course for every instructor account. It retains a legacy default course only if an existing student account still references it. No stored course or student record is deleted by this change.

Faculty can create nested folders, drop in files, move files or folders by dragging them, or use the move control on touch devices. Folder paths are stored with the files in PostgreSQL and returned by MCP file listings. Replacing a file with the same name in the same folder archives the prior version. Moving a file preserves its version history. Instructors can edit readable file text, lessons, and teaching rules from this tree. Lesson/rule edits become drafts until published. Operators can edit the global template and any course. Source Markdown is viewable in the editor; original Summer 2023 PDFs link to the private ingestion repository and require access to that repository.

The pedagogy lab runs fixed thermodynamics questions against Kelvin's configured local model, records the course and template versions, and lets a reviewer mark a response as following the rule, needing work, or uncertain. A local preview without a model shows context-only results; it cannot judge the tutoring response. MCP call records also carry template and pedagogy version numbers. Calls from external chat clients show which Kelvin rules were available, not the client's final answer.

Overview shows requests, reflections, and usage charts over time. An instructor sees their course, while an operator can switch between all courses and individual courses. The operator's **People** view has the same course filter, visual activity summaries, and a searchable faculty/student directory. Individual records are available under a collapsed drill-down when an operator needs to investigate or add an audit note. Operators can correct account details. Source events stay intact; account edits and notes have an audit trail. Researchers retain the five-student chart threshold; course owners can see their own class activity even below five students.

On this local branch, a course owner can search recent student MCP requests and export up to 5,000 stored events as CSV. Kelvin records request arguments and status, not MCP response bodies or complete conversations in the student's AI app. New uploads retain both the original file bytes and extracted text in the private PostgreSQL volume, with version history. Older uploads retained extracted text only; their original bytes cannot be recovered from Kelvin. Summer 2023 original files are in the separate private ingestion repository, not this public pilot repository.

For an isolated sample workspace, set `KELVIN_MCP_DATA_DIR` to a disposable local directory, set `KELVIN_PREVIEW_SEED=1`, and run `node scripts/seed-studio-preview.mjs`, supplying the preview account password on standard input. Never point that script at the GB10 data directory.

## Current pilot boundary

The copied app still uses the demo's email-only student flow. Email ownership is not verified, so this build is for setup and controlled testing until Penn State provides an approved identity path. The repository includes the real ME 300 course cards and the student-facing transcripts already used by the demo. Course files, accounts, and usage recorded on the GB10 stay in its own database.

The configured default model is [Ollama `qwen3:8b`](https://ollama.com/library/qwen3%3A8b). Kelvin uses it for question-first tutoring, reflection classification, and course synthesis. Direct course browsing still works if the model is unavailable, while `/ready` reports that the full service is not ready.

The `socratic-tutor` teaching skill comes from [Jane Street's agent_skills](https://github.com/janestreet/agent_skills/tree/7c6715c29548a3b39d4a9545c698ee4fd17a7213/socratic-tutor). Kelvin offers it through `list_teaching_skills` and `get_teaching_skill` when a student asks for an ongoing lesson or quiz. It is not the default for a one-off question. The upstream MIT license is included beside the skill.
