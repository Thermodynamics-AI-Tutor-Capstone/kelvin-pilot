# KELVIN website draft

Website handoff draft, December 6, 2026. Shared branch: `codex/landing-page-refresh`. GitHub publication is separate from deployment; the PSU release remains coordinated with Lance. See [WEBSITE-EDITING.md](WEBSITE-EDITING.md) for teammate setup and editing instructions.

## Current pages and design

- /: animated flame hero, student/professor learning diagram, Let's get connected, then the Capstone teaser.
- /teaching: the decision-making tree of KELVIN, with direct answers, adaptive support, and explicitly requested Socratic interaction.
- /capstone: project progression, needs-assessment evidence, reflections, deliverables, and the six creator profiles.
- /dashboard: the existing course workspace.

The dashboard now carries the public site's identity: official PSU Mechanical Engineering masthead, selected all-caps KELVIN AI wordmark, Roboto/Roboto Slab, navy/blue controls, and an ember accent in the welcome banner and reflection chart. The compact workspace header scrolls normally and includes a visible return to KELVIN plus the existing identity/sign-out controls. Forms, cards, tabs, chart legends, and focus states share the same color vocabulary; the dashboard retains its practical data layout. A keyboard skip link goes directly to the workspace. Authentication, course logic, sample-view behavior, and backend routes are unchanged.

Dashboard branding checks: desktop entry, professor sign-in/create-account toggle, sample activity charts, and course-content controls render correctly. The official masthead and selected wordmark decode successfully. The 375px sample workspace and 320px entry layout have no horizontal page overflow; the workspace tab strip retains its own horizontal scroll. Browser verification used the sample view without signing in or modifying course data. Live authentication and physical-device behavior were not tested.

The chosen tagline is “Your ME 300 tutor, right where you already use AI.” The header uses the official Mechanical Engineering masthead and the team's selected all-caps KELVIN AI v2 wordmark. Its four navigation links stay in one row at the top while the page scrolls. The MCP connection instructions remain at `/#connect`.

Official masthead sources are https://www.me.psu.edu/assets/images/me-header.png and https://www.me.psu.edu/assets/images/me-header-mobile.png. Local copies match those files. On narrower screens the university masthead sits above the compact navigation. The homepage uses a continuous navy-and-ember gradient.

Flames animate automatically, respect reduced-motion preferences, and pause offscreen or in a hidden tab. Initially offscreen content reveals once with bounded, nonuniform staggering. Keyboard focus, section links, reduced motion, and no-JavaScript access remain immediate/readable. Individual diagram nodes fade in place as they enter view, keeping their SVG connectors attached. Long guide and teaching sections reveal in smaller non-nested blocks. Anchor destinations appear immediately while later content retains its scroll reveals. Hidden-preview startup and later-rendered guides are supported.

## Learning diagram and teaching methodology

The student asks their AI app. The AI invokes KELVIN MCP, which supplies materials and timing from the selected ME 300 course. Course-grounded help supports the student; aggregate question trends help the professor adapt instruction and course resources. Both paths contribute to learning. Professor updates return to course material. The diagram does not imply access to an entire private chat or automatic model retraining.

Desktop connectors follow the cards' measured positions and resize with text and fonts. Mobile uses a single-column flow with explicit student/professor labels. The connection section immediately follows the diagram.

The dedicated teaching page describes contingent scaffolding: observe the student's work, form a tentative interpretation, make one useful support move, and adjust after the response. It covers eight overlapping needs and four response-based adjustments. It does not claim permanent learner types, learning styles, mastery scores, or a validated diagnostic classifier. Socratic questioning is an explicit-request mode. Old homepage teaching anchors redirect to /teaching, including same-page hash changes.

The source policy was verified against kelvin-mcp commit 2c0c4f9104557a947eda37e690599fda6add97c5:
https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-mcp/blob/2c0c4f9104557a947eda37e690599fda6add97c5/agent/skills/pedagogical-decision-making/SKILL.md

## Review locally

From this checkout in PowerShell (skip installation when dependencies are already installed):

```powershell
npm.cmd ci
$env:PORT = "3337"
$env:KELVIN_PUBLIC_ORIGIN = "http://127.0.0.1:3337"
$env:KELVIN_DASHBOARD_ORIGIN = "http://127.0.0.1:3337"
$env:KELVIN_MCP_DATA_DIR = Join-Path (Get-Location) "data\landing-preview"
$env:KELVIN_REQUIRE_DATABASE = "0"
Remove-Item Env:DATABASE_URL, Env:POSTGRES_URL, Env:PGHOST -ErrorAction SilentlyContinue
npm.cmd start
```

Open http://127.0.0.1:3337/. Stop with Ctrl+C and restart after edits; public files are read at startup. npm.cmd avoids PowerShell's npm.ps1 execution-policy restriction. Preview data is isolated from a configured database.

The connection guide displays https://kelvin.me.psu.edu/mcp and https://kelvin.me.psu.edu/mcp/account. These are the intended deployed connections, not the local preview. Public-page testing does not verify remote MCP availability or client authentication.

## Coordinated release and course pacing

The website and mirrored MCP are intended to launch together as one KELVIN product. The separate local MCP worktree is .worktrees/kelvin-mcp-course-pacing under the Example-mock-tutor workspace, on codex/course-schedule-pacing. Its docs/course-pacing.md documents instructor imports, release rules, and limitations; its independent evaluation report records backend checks.

For Lance's release, carry the landing directory, public-page routes (including /teaching), asset allowlist, and relevant landing tests into the tested MCP release checkout. Preserve the newer mirrored backend: do not replace it wholesale with this website checkout's server.mjs. Match the PSU MCP/account routes and OAuth origin settings, then exercise real client sign-in and teaching behavior after deployment.

The pacing implementation uses instructor-imported lecture, assignment, and exam dates tied to course resource IDs. Course timing in the website diagram describes that coordinated release. This local website preview is not evidence that backend pacing has been deployed. MCP resource filtering also does not guarantee that a host AI app will follow the pacing instructions.

## Content still needed for publication

The creator grid at /capstone#creators has three columns by two rows on desktop, two columns on tablet, and one on mobile. Each profile includes a team-supplied portrait, role, contribution, and biggest takeaway. The circular frames use CSS. Kristopher Pelkey’s card uses a headshot cropped from his approved 2160 × 2880 photo on slide 5 of the team’s final prototype presentation.

Creator bios use the same three fields: **Role** (short title), **Contribution** (one sentence about concrete work), and **Biggest takeaway** (one concise lesson). Role labels and summaries are polished from each person's supplied text; paraphrased takeaways are not presented as direct quotes. Lance, Yaser, and Kristopher's sources are their December 1–2 “Meet the Founders” email replies. Keragyn's source is the December 3 “Information for Website” email. Luke supplied his role, contribution, and exact takeaway in this chat. His quote is preserved verbatim. No personal email addresses or private email links are included in the public page. Preserve explicit placeholders rather than inventing missing biographies.

Creator checks: all six portrait assets exactly match their supplied originals and return HTTP 200 with the correct image types. Browser review confirmed all six decode, portrait framing is readable, and the five completed bios appear in the expected order. The grid has three columns at 1280px and one at 375px with no horizontal overflow. No browser console errors were observed.

Confirm final team/advisor credits, approved public deliverables, and project stage before publishing. SharePoint links require existing institutional access. The survey analysis includes 68 eligible responses, 61 complete and seven partial, after the 50% progress threshold and one test-response exclusion. Each chart and table uses its own question or test denominator. The original standalone web tutor remains in the historical record.

## Deliverable 2 evidence for the December 8 revision

The roughly 2 billion tokens shown for the team are a contributor's retrospective estimate. The Deliverable 2 archive provides examples with different coverage. The December 1 quantitative audit found 398,043,177 tokens in one contributor's local Codex records, with counters in 33 of 35 sessions. A different contributor's Week 7 report estimated 120 million Claude Code tokens for October 1–8. A third contributor logged 13,522,054 tutor-related tokens for October 15–22. Their Word and HTML records describe the same usage. The source files do not provide complete logs for all six contributors.

The Week 10 report compares 30–40 minutes of work preparing faculty focus-group questions and a presentation with a retrospective manual estimate of 3–5 hours. The Week 8 schedule update ran for 4–5 hours with AI, against a manual estimate of about 4 hours. The distinction between elapsed time and hands-on work matters for both charts. The weeks 10–11 report describes retrying ten transcripts individually after a batch stopped midway. Keep the public findings anonymous and retain the individual reports in Teams.

## AI usage word cloud

The 40 terms in `The AI Usage Word Cloud` come from the team's reports and reflections. Each entry in `landing/content.js` has either a direct quotation or a short editorial takeaway. Only direct quotations receive quotation marks. The public page keeps contributors anonymous. The [word-by-word review](WORD-CLOUD-REVIEW.md) records why each excerpt was kept, replaced, or summarized.

## December 6 design and verification history

Deliverable 2 opens with “Word Cloud for AI Reflection,” a traditional rounded word cloud with 40 words and phrases. Selecting a word displays a short quotation from a team source with a linked attribution. There is no theme menu. The data and source mapping are in `landing/content.js` (`usageThemes`, `usageThemeSources`, including `quote` and `quoteSource`). Native buttons form the cloud on desktop and wrap into readable text on narrow screens. The weekly-report selector remains below the cloud.

The December 6 expanded review covered the Teams-backed SharePoint Reports archive: 33 files, comprising 24 individual weekly reports from all six members, one semester reflection, five aggregates, two supporting records, and one blank document. Week 11 and Week 13 folders are empty; Weeks 1–3 and Week 12 are absent from that archive. This inventory does not alter the existing weekly selector, which also uses the separately sourced Week 12 Progress Report. Five linked interview summaries represent four unique November 22 interviews (Austen, Keragyn, Kris, Luke); the two Luke summaries were deduplicated. Interview notes and two additional AI usage/planning documents were also reviewed. The interview evidence consists of summaries and notes, not raw transcripts.

The cloud is a qualitative synthesis. Size and placement form a cloud; they are not word counts, participant counts, or measured productivity. Related expressions are grouped, and overlapping reports corroborate themes rather than adding frequency. The public caption makes the sizing distinction clear. Each of the 40 short quotations was verified as an exact contiguous excerpt of the reviewed source text: 39 from individual reports and one from an explicitly labeled interview summary. Full source text stays outside the public site; the website includes only short excerpts, theme data, and existing-access source links. Native buttons support Tab, Enter, and Space with visible focus and selection states.

Expanded-cloud checks: all 40 native buttons display a quotation and linked source, with exactly one selected word. Desktop bounding-box checks found no overlapping words, and the cloud contains no select menu. Enter and Space activation work. At 375px and 320px, words wrap into readable text without horizontal overflow; the 320px view also passed quote selection. No browser console errors were observed. Source-substring checks pass for all 40 quotations, and all nine landing tests pass. These are viewport checks, not physical-device tests.

The team's five installed Emil Kowalski skills and skills-lock.json are in this checkout's .agents/skills. AGENTS.md directs future work to apply the relevant skill. emil-design-eng was read and applied to layout, keyboard behavior, reduced motion, and reveal choreography; installation alone is not treated as invocation.

Latest focused checks passed all nine landing tests and the server integration test. One combined run hit a server-start timeout; rerunning the server check by itself passed. JavaScript syntax and git diff --check passed. Browser checks covered the desktop diagram and all connections, 375px mobile flow, 320px navigation/teaching page without horizontal overflow, eight teaching needs, disclosure expansion, direct/legacy anchors, and console errors (none observed). These were browser viewport checks, not physical-device tests. The earlier full website suite passed 8/8; live remote-client sign-in has not been exercised.

## Spacing and Capstone revision — December 6, 2026

Section padding is now 48px per side on desktop (previously 96–104px) and 36px on mobile (previously 60px). The hero is shorter, and large internal gaps in Teaching, Capstone, and the footer are reduced. The chosen typography, masthead, wordmark, and automatic flames remain in place.

The capstone hero introduces the team profiles. The deliverable overview and full sections follow in order from tutor prototype and evaluation to AI usage and then student/staff feedback. Deliverable 1 was verified against slide 2 of the team's KELVIN Statement of Work deck. Deliverable 3 is headed “We listened to student and staff feedback.” Its three introductory metrics retain dates, counts, and labels; the descriptions and introductory scope paragraph marked for removal were deleted. Research tables and the source disclosure retain their question-specific denominators and scope information.

Browser checks confirmed the desktop feedback layout, ordered deliverables, working homepage scroll reveals and anchor behavior, stationary diagram nodes with ten connector paths, and 375px layouts for Home, Teaching, and Capstone without horizontal overflow. No browser console errors were observed. Temporary browser connectivity problems cleared before these final checks. The local Capstone preview remains at http://127.0.0.1:3337/capstone#needs. The December 6 pre-publication check passed all 14 Node tests. Deployment remains a separate release step.
