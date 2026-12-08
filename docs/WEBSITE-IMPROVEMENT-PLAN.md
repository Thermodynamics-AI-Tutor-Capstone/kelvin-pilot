# KELVIN website improvement plan

December 6, 2026 · Response to the website-design specialist’s review · Proposal only

The strongest next step is to make KELVIN easier to understand and enter, then add visible evidence of what the project does. The current site already has a recognizable identity, a coherent learning-loop diagram, substantial research, and working reflection interactions. It does not need another broad redesign or more sections by default.

This plan responds to findings D01–D10 in `WEBSITE-DESIGN-REVIEW.md`. The critic inspected the rendered Home, Teaching, Capstone, creator section, and dashboard entry on desktop, with representative 375 × 812 mobile checks. I reviewed the current source and handoff documentation. Authentication, production MCP behavior, learning outcomes, and measured performance were not tested in this review. No website implementation was changed.

## Response to the critique

Accept D01–D06 and D08–D10. Combine overlapping findings into the five batches below. Refine D07: preserve the exact title, all 40 words, and the no-menu interaction; improve quote proximity and existing hover/focus styling first. Any new instruction is optional. The critic observed successful mobile selection, so this is polish, not a broken-feature claim. D02 also needs Lance’s release endpoint/authentication decision before its recommended connection path can be finalized.

## Five implementation batches

Priority 1 means high value for the showcase or first-time use. Priority 2 is supporting polish. Effort: S = focused content/style change; M = coordinated changes across components/pages. Estimates exclude collecting missing content and verifying the deployed backend.

| Priority / effort | Before | After | Why |
| --- | --- | --- | --- |
| **1 · M — Clear entry and connection** · D02, D05 | The first copyable endpoint is separate from the later account instructions. Claude is open by default. The sample view appears inside the Professor card. | Present one recommended course-connection sequence: choose an AI app, use the appropriate connection address, confirm the course, then try a first question. Keep existing accordions as the app instructions. Move **Preview the dashboard** beside the role choices and label its sample data. | Students can follow one path; showcase visitors can explore without assuming they need a course account. |
| **1 · M — Show the product, then explain it** · D01, D03, D06 | Teaching begins with abstract routes, process cards, eight needs, and adjustments. Deliverable 1 has two text/link cards. | Add one concise example: student request → relevant course material → KELVIN’s initial help → student’s next move. Use it at the top of Teaching and reuse a compact preview in Deliverable 1. Add a small evaluation summary with the test scope, date, observed results, and limits. | A visitor sees what KELVIN does before reading the framework behind it. The capstone gains evidence rather than more marketing copy. |
| **1 · M — Continue the identity into the workspace** · D04 | The dashboard entry switches to a tiny teal K and a separate visual language. | Reuse the chosen all-caps KELVIN asset, navy/blue palette, font family, button styles, and focus treatment. Keep a compact workspace header with a clear return to the main site. | The transition feels like entering another part of KELVIN, while retaining the dashboard’s task-focused layout. |
| **1 · S — Bring reflection and source information closer** · D07, D09 | On desktop, the cloud can occupy the view while its quote sits below the fold. The linked report’s access limitation is hidden visually. | Keep the title **Word Cloud for AI Reflection** and all 40 words. Slightly reduce the desktop cloud’s footprint or place the quote beside it on wide screens; keep the existing readable mobile arrangement. Add a visible **Team access** label to restricted source attributions. | The selected word and its reflection can be understood together, and source access is predictable. |
| **1 · S, then 2 · S — Finish the handoff record** · D08, D10 | One creator bio is pending; face scales vary. Dates and pilot status are scattered, and there is no visible owner/contact/next milestone. | Complete the missing supplied bio; adjust presentation crops where viable. Put verified current status, last substantive update, next milestone, and maintainer/contact in the existing Capstone introduction/footer. Use one source for repeated status text. | The showcase feels complete, and future visitors can tell whether the project is maintained and where to go next. |

## Implementation checklist

| Batch | Remove or replace | Observable acceptance checks |
| --- | --- | --- |
| **1 · Entry** | Replace the nested address hunt and assumed client choice. Keep both addresses only if the release requires them, with their purposes visible at the point of copying. Surface pilot access/data-use essentials before connection. | A new reader can find the course address without an unrelated disclosure; client instructions agree; sample discovery requires no email. Lance separately verifies actual client sign-in, course selection, and dashboard behavior before release. |
| **2 · Evidence** | Replace lengthy Observe/Interpret/Support cards with a compact loop or optional depth after the example. Reduce repeated “course context” prose. Keep the eight needs, direct/adaptive/requested-Socratic distinction, and historical prototype link. | A new visitor can describe the request, retrieved course evidence, and chosen teaching move. D1 shows an approved artifact and scoped test results. An authored illustration is labeled; no software test or participant count is presented as a learning gain. |
| **3 · Continuity** | Remove the competing teal K identity and inconsistent styling. A compact workspace header/home link is sufficient; do not add the whole marketing navigation to every working screen. | Home → dashboard → Home reads as one product. Labels, focus, forms, sample entry, and role actions remain usable. Account/course logic is unchanged by this styling batch. |
| **4 · Reflections** | Prefer a slightly smaller desktop cloud/quote composition. Alternative: an adjacent quote on wide screens, stacked on mobile. No dropdown, modal, theme menu, automatic page jump, or moved keyboard focus. | All 40 words select the matching quotation/source; one word is selected; the quote begins within sight of the desktop cloud. Keyboard activation/live announcement remain. No overlapping words or horizontal overflow at desktop and mobile sizes. Access labels are visible and accurate. |
| **5 · Handoff** | Replace scattered status strings and placeholders with supplied facts. Reuse Capstone/footer space. Preserve original portraits; request a better matching photo only where cropping cannot help. | Six complete supplied bios; consistent verified stage/review date; real milestone owner and working contact. “Last updated” tracks substantive review, not the current date on every page load. Keep Deliverables 1, 2, 3. |

## Keep, add, and remove at a glance

| Keep | Add or finish | Remove or replace |
| --- | --- | --- |
| PSU masthead, chosen KELVIN wordmark, automatic flames, reduced-motion behavior, nonsticky header | One representative teaching example and one compact evaluation artifact | Repeated abstract explanation before a visitor has seen the product |
| Student/professor learning loop and explicit course grounding | Clear course-connection sequence and discoverable existing sample view | Nested setup detours and the separate-looking dashboard identity |
| All 40 cloud words, exact title, selected quote, no theme menu | Better quote proximity and visible source-access labels | Redundant UI around the cloud; do not restore the removed selector |
| Research depth, denominators, study limits, historical record, six creators | Missing bio, verified status/next milestone, maintained contact | Stale or conflicting status text and placeholders once real content is supplied |

## Suggested order

Start with connection clarity and reflection/source clarity. Then build the single reusable demonstration and evaluation preview, followed by dashboard styling. Complete the creator/status/contact inputs before publication.

An optional later performance pass can convert the existing full TTF fonts to appropriately subsetted WOFF2 and provide responsive image exports while preserving originals. The current portraits already use lazy loading; this review did not measure a page-speed failure, so treat asset work as measured optimization rather than a demonstrated blocker.

The decisions needed before implementation are the release’s recommended course endpoint, the approved example/evaluation artifact, Austen’s final bio, and the long-term maintainer/contact. These are content and release inputs, not reasons to redesign the established visual identity.
