# Spring 2027 pilot readiness

Checked on 2026-12-04 against Xiang's proposed workflow. The public site and `/ready` endpoint were checked, and the deployed dashboard JavaScript matched `origin/main`. The GB10 shell and real ChatGPT, Claude, and Gemini connections were **not** available for this check. Changes described as "local branch" are not deployed.

| Request | Deployed pilot | Local branch / next step |
| --- | --- | --- |
| GitHub code and shared materials | The [pilot repository](https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-pilot) is public to read. Shared cards and skills are versioned there. The deployment and maintenance steps are in [GB10 handoff](GB10-HANDOFF.md). | Confirm Xiang's GitHub write access, deployed account, and who can operate the GB10 with Gary/IT. These cannot be inferred from the public site. |
| Instructor course materials | Faculty can create a course and upload PDF, TXT, MD, or CSV through the dashboard. Reusing a filename archives the prior version. Students get the current version on their next Kelvin tool call. | The local Library branch adds nested folders, file and folder moves, search, and drag-and-drop uploads. Reusing a filename in the same folder replaces that file. Walk through Xiang's actual course and student connection before classes. |
| Storage | Uploaded files are parsed into text and saved in Kelvin's private PostgreSQL database on the GB10 (`postgres_data` Docker volume). The deployed version retains extracted text only. Up to 80,000 extracted characters per file are stored. | The local branch also retains original bytes for new uploads. Older original uploads cannot be recovered from Kelvin. Summer 2023 originals remain in a separate private GitHub repository. Confirm Xiang's access to it, plus backups and retention with the host owner. |
| Student connector and course choice | Kelvin exposes a remote HTTPS MCP endpoint, browser OAuth screens, and a professor/course picker. The landing page has setup guides for Claude, ChatGPT, Gemini, and other compatible clients. | Test at least one real student account in each intended app. Client support and menus depend on plan and workspace policy; the site's written guide is not proof that a given account can connect. |
| Separate dashboards and permissions | Student dashboard shows that account's Kelvin records. Faculty can manage their own course and see aggregate use. Operators can inspect all accounts and records. | Local branch gives a course owner a request list and CSV export, and groups the crowded dashboard tabs. Instructor self-registration is off by default; provision approved instructors with `provision-role.mjs` until SSO is ready. |
| Canvas assignments | Kelvin does not submit or grade Canvas assignments. | Keep assignment submission in Canvas. No Kelvin integration is needed for this workflow. |

## Learning records

| Record | Student | Instructor | Operator | Export / limit |
| --- | --- | --- | --- | --- |
| MCP tool requests | Own recent calls in dashboard | Aggregate charts deployed; local branch adds raw requests from own course | All courses | Local branch CSV, up to the 5,000 stored recent events. Request arguments may contain student text. |
| MCP tool responses | Tool output reaches the connected AI app; Kelvin does not persist response bodies | Not available | Not available | No response export. A logging and privacy design would be needed. |
| Saved reflections | Own explicitly saved reflections | Aggregated trends, subject to privacy threshold | Individual records | No dedicated reflection export yet. |
| Complete student–AI conversations | Remain in the student's AI app | Not available | Not available | Kelvin cannot obtain complete chats from MCP traffic. Optional student import saves prompts only, not assistant replies. |

Deployed faculty charts suppress data below five active students. The local branch shows an instructor their own class activity at any size; researcher charts keep the five-student threshold. The owner request feed exposes individual requests and should be reviewed for privacy/retention before production deployment.

## What blocks a Spring student launch

1. **Verified identity.** Current MCP enrollment and student dashboard sign-in accept a typed `@psu.edu` address without proving ownership. Penn State Entra ID / OpenID Connect registration and integration are still pending; see [SSO plan](PENN-STATE-SSO-PLAN.md). An unverified address must not be treated as a Penn State login. Role assignment needs an approved allowlist or group process.
2. **Named access and support.** Confirm Xiang's instructor account, course, GitHub rights, GB10 maintenance owner, backup owner, and support contact. Gary/IT and the project owner need to agree who handles IAM registration and ongoing operations after the capstone.
3. **Real client walkthrough.** With a verified student and instructor, test browser connection, course selection, weekly replacement, next-call retrieval, dashboard records, and Canvas handoff. Repeat for each AI app the class will be told to use. Confirm whether public HTTPS works off campus without VPN; the public site was reachable locally, but this was not tested from an independent off-campus connection.
4. **Plan and data policy.** Claude currently documents a Free custom connector; ChatGPT custom MCP requires eligible paid/workspace access and Pro has limited tools; Gemini custom apps have account, region, age, language, and activity restrictions. Confirm current plan requirements with the client vendors and Penn State's policies. Agree on retention, notice/consent, and whether per-student raw request access is appropriate.

The implementation work for SSO and client testing can start after IAM returns registration details and test identities. A dependable date before Spring classes needs an IAM response and a named host owner; the repository alone does not establish either. No production change is part of this branch.
