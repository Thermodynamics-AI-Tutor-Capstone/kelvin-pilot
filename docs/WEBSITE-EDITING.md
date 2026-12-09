# Editing the KELVIN website

The website refresh is on **`codex/landing-page-refresh`** in [kelvin-pilot](https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-pilot/tree/codex/landing-page-refresh). Use this branch as your starting point until it is merged into `main`. This is the shared website and dashboard source for KELVIN. A GitHub push shares code; it does not deploy to the PSU server.

## 1. Open your own local copy

Install Git, VS Code, and Node.js 22 or later. In a terminal, choose a folder for your projects, then run:

```powershell
git clone --branch codex/landing-page-refresh https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-pilot.git
cd kelvin-pilot
code .
```

If you already have this repository, save/commit your work first, then use:

```powershell
git fetch origin
git switch codex/landing-page-refresh
git pull --ff-only
code .
```

If `code` is not recognized, open VS Code and choose **File > Open Folder**. Open the `kelvin-pilot` folder itself. You need repository write access to push; ask the repository owner if GitHub denies access.

## 2. Run the website locally

Open **Terminal > New Terminal** in VS Code. On Windows, use PowerShell:

```powershell
npm.cmd ci
$env:PORT = "3337"
$env:KELVIN_BIND_HOST = "127.0.0.1"
$env:KELVIN_PUBLIC_ORIGIN = "http://127.0.0.1:3337"
$env:KELVIN_DASHBOARD_ORIGIN = "http://127.0.0.1:3337"
$env:KELVIN_MCP_DATA_DIR = Join-Path (Get-Location) "data\website-preview"
$env:KELVIN_REQUIRE_DATABASE = "0"
Remove-Item Env:DATABASE_URL, Env:POSTGRES_URL, Env:PGHOST, Env:VERCEL -ErrorAction SilentlyContinue
node --watch-path=landing --watch-path=dashboard --watch-path=server.mjs server.mjs
```

`npm.cmd` avoids PowerShell's `npm.ps1` execution-policy error. Install dependencies once, and repeat `npm.cmd ci` when `package-lock.json` changes. Run the environment settings again in each new terminal. These settings use local preview storage, separate from production data.

The watcher restarts the server after edits to the website, dashboard, or server file. **Save the file, wait for the restart, then refresh your browser.** There is no automatic browser refresh. Stop the server with **Ctrl+C**. If port 3337 is already in use, stop your earlier preview or change all three port/origin settings to 3338.

On macOS/Linux, use this instead:

```sh
npm ci
unset DATABASE_URL POSTGRES_URL PGHOST VERCEL
export PORT=3337 KELVIN_BIND_HOST=127.0.0.1
export KELVIN_PUBLIC_ORIGIN=http://127.0.0.1:3337
export KELVIN_DASHBOARD_ORIGIN=http://127.0.0.1:3337
export KELVIN_MCP_DATA_DIR="$PWD/data/website-preview"
export KELVIN_REQUIRE_DATABASE=0
npm start
```

With `npm start`, stop and restart after edits, then refresh the browser. The server reads public files at startup. Use `npm` instead of `npm.cmd` for the remaining commands on macOS/Linux.

| Page | Local address |
| --- | --- |
| Home and connection instructions | http://127.0.0.1:3337/ |
| Teaching / decision-making tree | http://127.0.0.1:3337/teaching |
| Capstone deliverables and creators | http://127.0.0.1:3337/capstone |
| Dashboard | http://127.0.0.1:3337/dashboard |

On the dashboard, choose **Open sample view** to inspect sample activity and course screens without an account. Public pages and this sample view do not require Docker, PostgreSQL, or a model. Testing real tutoring and sign-in is separate from editing the website. The copyable MCP address on Home intentionally points to the deployed PSU service.

## 3. Find the file you want to edit

The frontend uses HTML, CSS, and JavaScript, served by Node/Express. It has no React build or `npm run dev` command.

| Change | Files |
| --- | --- |
| Homepage text, flame markup, learning diagram, Connect section | `landing/index.html` |
| Teaching explanations and decision tree | `landing/teaching.html` |
| Deliverable titles, AI-use charts, section order, creator roles/bios | `landing/capstone.html` |
| Word-cloud themes and anonymous excerpts | `landing/content.js` |
| Survey/research data tables | `landing/evidence.js` |
| Capstone rendering, filters, word selection | `landing/capstone.js` |
| Shared website layout, spacing, colors, responsive styles | `landing/style.css` |
| Scroll reveals, diagram connections, connection controls | `landing/app.js` |
| Portraits, PSU masthead, KELVIN wordmark | `landing/assets/` |
| Dashboard header and document shell | `dashboard/index.html` |
| Dashboard styling and chart colors | `dashboard/style.css`; SVG chart colors also appear in `dashboard/app.js` |
| Dashboard screens and interactions | `dashboard/app.js` |
| New public routes and allowed asset URLs | `server.mjs` |

Headers/footers are repeated across the three public HTML pages; keep shared edits consistent. The dashboard has its own header. When adding or renaming an image, font, or public JS module, also update the explicit `landingAssets` allowlist in `server.mjs`. Putting a file in `landing/assets/` alone does not expose its URL.

Keep source quotations and research counts tied to their evidence. Creator profiles follow **Role / Contribution / Biggest takeaway**. Course-pacing behavior needs the coordinated backend release described in [LANDING-DRAFT.md](LANDING-DRAFT.md).

When refreshing the survey options, check labels against the anonymized Qualtrics export. For Q3.8, “Help from the instructor, TAs, or tutors” is one choice selected by two of 68 students. The results workbook splits that label into two rows.

## 4. Make one focused change on your branch

Before editing, create a personal branch from the updated website branch. Replace `your-name` and `short-description` with your own words:

```powershell
git switch -c codex/your-name-short-description
```

Edit directly in VS Code or ask Codex to make a specific change. For example:

> Read AGENTS.md and the relevant installed Emil design skill. Update only the creator cards in landing/capstone.html with this supplied text: [paste text]. Preserve the PSU masthead, selected KELVIN wordmark, existing styling, and other sections. Check the result at desktop and mobile widths.

The team's design skills live in `.agents/skills/`, and `AGENTS.md` explains which to use. The public pages share the all-caps KELVIN logo, official PSU masthead, navy/ember theme, responsive sticky header, automatic flames, and reduced-motion support.

## 5. Check and share your edit

Review Home, Teaching, Capstone, and the dashboard sample view. Check narrow/mobile width, the navigation, and the control you changed. Then run in a second terminal:

```powershell
npm.cmd test
git diff --check
git status --short
git diff
```

The test command rebuilds `bundled-content.mjs`. On Windows, that generated file can show line-ending changes even when no course content changed; leave it out of a website-only commit. Do not hand-edit it.

Stage only the files you intended to change. For example, after editing a creator bio:

```powershell
git add landing/capstone.html
git commit -m "Update creator biography"
git push -u origin HEAD
```

If Git requests an author identity, configure your own name and GitHub-associated email (or your GitHub private noreply address) with `git config user.name` and `git config user.email` in this repository. Authenticate with your own GitHub account if prompted.

Open the pushed branch on GitHub and create a pull request. **Until the website branch is merged, choose `codex/landing-page-refresh` as the PR base** so your edit builds on this version. After it is merged, start new work from updated `main` and target `main`. Describe what changed, list the checks you ran, and attach desktop/mobile screenshots for visual changes. Have a teammate review before merging. GitHub Actions runs on pull requests and pushes to `main`.

Keep edits small and coordinate before two people change the same section. To bring approved website updates into your personal branch, first commit your work, then run `git fetch origin` and `git merge origin/codex/landing-page-refresh`. Resolve any reported conflicts in VS Code and rerun checks. Do not force-push over teammates' work.

## Release handoff

Keep `.env`, credentials, `data/`, private exports, and `node_modules/` out of commits; these are not needed to edit the website. Public website content and committed files in this repository are publicly readable.

Lance/operator handles the coordinated release to `kelvin.me.psu.edu`. GitHub Actions checks and builds the app; it does not deploy to GB10. Follow [LANDING-DRAFT.md](LANDING-DRAFT.md) for the website/backend integration boundary and [GB10-HANDOFF.md](GB10-HANDOFF.md) for hosting. Preserve newer backend work when integrating this website branch.
