# Handover: Screenshot freshness monitoring for Atlassian University lessons

Owner: Balkis (balkis@thinkando.co.uk) · Handover date: 5 Nov 2026 · From: Claude (claude.ai session) → Claude Code

This document is the full context for continuing this project in Claude Code. Read it before changing
anything. Everything listed under "What exists" is live.

---

## 0. Status on 10 Nov 2026 (read this first; it overrides older details below)

Sections 1 to 8 are the original 5 Nov handover. This section records what was built and decided since,
in Claude Code sessions with the owner.

**9 Dec 2026, SHOT Epic per lesson:** `create-shot-ticket` v13 creates one Epic per lesson (label
`lesson-<AUC key>`) and one Task per screenshot as its child (Learning Content on the Task; the Epic create
screen has no Learning Content field). A lesson's Epic is reused only while it is in Backlog; otherwise a new
Epic is created. A one-off function (`shot-epic-migrate`, now a 410 stub) created Epics SHOT-174 to SHOT-224
for the 51 lessons with open work items and moved all 93 open Tasks under them. Older lesson tickets that hold
several screenshots (e.g. SHOT-158) stay as one Task under their Epic.

**15 Dec 2026, batch 6:** triage of the last 217 untriaged lesson images found only 4 capturable on the test site
(112 need Trello 49, Loom 24, Compass 23, Forge 11 or another product; 97 are illustrations; 4 duplicates). 4 recipes
(branch `recipes-batch6`: AUC-1358-2, AUC-380-1, AUC-3527-2, AUC-1814-1) and 4 draft rows (393 rows; 392 of 747
lesson images covered). All reach their screen; failed checks are UI changes plus two test-data gaps (ITS queue
names; the test account is in no teams). Further coverage needs Trello, Loom or Compass test accounts.

**9 Dec 2026, batch 5:** 76 recipes (branch `recipes-batch5`, lib/b5-*.ts) and 76 draft rows in
`screenshot_recipes` (389 rows; 388 of 747 lesson images covered). Uses test data made on learning-vkpy on 7 and
8 Dec 2026 (plan 79, board 324 with sprint 5278, SyncUp pages and database, Assets schema TIMP). Dry runs: 71
reach their screen (17 pass every check); 5 do not (724-1/2 Release Burndown never loads, 725-1 Control Chart
did not load, 657-2 and 1698-2 browser closed before capture). Not covered: Goals and Projects (no Home admin
access, 16 images), JPD creator access (7), FAC agent access (997-2), 728-1 (edit mode autosaves), 13079-2 (no
security levels). Board swimlane assignee names are faked by `fakeBoardAssignees` (lib/b5-jplans.ts).

**4 Dec 2026, batch 4:** 104 recipes (branch `recipes-batch4`, lib/b4-*.ts) and 104 draft rows in
`screenshot_recipes` (313 rows in total). Dry runs: 95 reach their screen, 7 blocked by test data (no Projects
access in Home, no guests, no linked knowledge base for ITS, no space calendar, no Smart Button, missing agent
"Decision director"), 2 do not reach it (13456-2 CFD never loads, 1512-1 audit page timeout). Open: AUC-994-3
(existing) shows a demo account's name; 4 new images (AT1ID9I, AT12MRNQ, AT12DO7G, AT14AH3) are covered by
existing scripts under older asset IDs and have no rows yet.

### What works end to end
- Repo on GitHub: `balkis-thinkando/screenshot-runner` (private). Owner approves pushes to `main`.
- Monthly workflow `.github/workflows/monthly-check.yml`: days 1 to 7 at 06:00 UTC, one product per day
  (`schedule.json`: 1 admin, 2 confluence, 3 jira). Manual runs: inputs product (admin/confluence/jira/all),
  update_baselines, ai_dry_run. Retries 1, workers 3.
- AI review in CI (`scripts/ai-review.mjs`): claude-opus-5-5, effort medium, structured output, server-side
  fallbacks "default"; compares lesson image vs capture; verdict + list of every visible UI change; updates
  `recipe_runs`; material/steps_broken are queued for the lesson's SHOT ticket. MAX_REVIEWS=25.
- SHOT tickets, ONE PER LESSON (since 2 Dec 2026, colleague feedback): ai-review, ai-repair and
  manual-tickets only queue items in `results/tickets.jsonl` (`queueTicket` in `scripts/shot.mjs`);
  `scripts/lesson-tickets.mjs` (last CI step) groups them by lesson and sends each lesson to the Supabase Edge
  Function `create-shot-ticket` (v6). One ticket per lesson ("AUC-498: update 3 screenshots (title)"), a
  section per image (heading "Image N: <lesson section>", then "What changed" bullets, or "Capture by hand"
  details), Learning Content set, labels `screenshot-runner`, `lesson-<AUC key>`, `asset-<id>` per image,
  verdicts, `ai-reviewed`/`ai-repaired`; attachments per image: `<AUC key>-image-N-new.png` (branded) +
  `-comparison.png`. If the lesson's ticket is still open, new images are appended as sections to it. A
  screenshot with any open ticket (lesson ticket or an older per-image ticket) is skipped. `issue_key`
  rewrites a per-image ticket's description (refused for lesson tickets); `attach_only` adds images. Callers: `scripts/shot.mjs` (shared),
  `scripts/create-shot-ticket.mjs` (by hand, one-time token from `select public.mint_shot_ticket_token()`).
  The function source lives in the repo but is deployed separately to Supabase (redeploy after edits).
- Branding: `scripts/frame.mjs` (Screenshotter's frame.js + `brand()`, pad 20) turns a 1280x800 capture into
  1322x892, identical to lesson images. Viewport is 1280x800 (the page area inside the lesson frame).
- Secrets on GitHub: SUPABASE_SERVICE_ROLE_KEY, AUTH_STATE_JSON (dedicated test account session),
  ANTHROPIC_API_KEY. SUPABASE_URL is hard-coded in the workflow.

### Owner decisions
- SHOT ticket description template: one ticket per lesson (2 Dec 2026). Intro line, "Lesson URL: <url>",
  then per image a heading "Image N: <section>" and a bullet list of every visible change (not just failed
  checks), plus one "Lesson content to update" bullet for steps_broken. Older per-image tickets (before
  2 Dec 2026) keep the previous template. Concise, no em dashes, no real names.
- Captures are never stored (no Supabase bucket; `recipe-captures` was deleted). Exception: approved
  reference images in `baselines/{platform}/` in the private repo, for comparison only.
- Screenshots never show real people: names become User A/B (`neutralNames`), avatars initials
  (`anonymize`, which keeps work type icons), org shown as Apex (`renameOrg`).
- AI is used only for exceptions; routine runs are deterministic. Script repairs must go through a pull
  request a person merges.

### Screenshots set up (8, plus 1 diagram marked not_applicable)
| Recipe | Lesson / image | Notes |
|---|---|---|
| AUC-330-2, AUC-330-3 | Administer an Atlassian organization | SHOT-1 open for #3 (steps_broken) |
| AUC-1792-1..3 | Navigate Confluence administration | Cosmetic only; #1 test data: account has no recent pages |
| AUC-994-3 | Find your assets with AQL | Needs test data below |
| AUC-16081-1 | Use Rovo across your organization | Page replaced by AI and Rovo > Access; expect steps_broken |
| AUC-1835-1 | Manage global automation settings | More actions menu open; owners neutralized |

### Recipe batches (26 Nov 2026)
- Since then, recipes are written in batches with the `write-recipes` skill. `screenshot_recipes` now has 209
  rows (82 before batch 3).
- Batch 3 (branch `recipes-batch3`): 127 recipes for 50 lessons in Jira boards, search, reports and plans,
  Jira admin, Confluence, JSM and Assets. Helpers are in `lib/b3-*.ts`. Draft rows were inserted on 26 Nov
  2026; each row's notes give the dry-run result.
- Open items from batch 3:
  - AUC-403-4: the Create menu is never opened (clicking Create may create a draft).
  - Test data that needs the owner's OK: a kanban board grouped by assignee, "Show custom filters" on, a
    form in ITS, a service, access to the ITS knowledge base, and a dashboard the test account owns.

### Test site (learning-cuoe since 8 Dec 2026) and test account
- Dedicated test account: org admin, Jira admin, JSM agent licence (needed to edit work items), Assets access.
- Jira pages must be opened through `https://id.atlassian.com/login?continue=...` (`lib/jira.ts`
  `openSignedIn`): anonymous-viewable pages (All work) otherwise browse signed out.
- Navigation waits for page content, not the load event (`waitUntil: "commit"`); admin.atlassian.com may
  never fire load. Pages are slow at times; retries absorb it.
- Test data created for AUC-994-3 (9 Nov 2026): Assets object A_PEOP-3 renamed "Alana Grant"; ITS
  Incidents ITS-6258 "My laptop is not turning on" (Completed) and ITS-6259 "Keyboard is broken" (Work in
  progress), Employee = Alana Grant; test account All work columns Work, Status, Employee, Priority. The
  owner fixed the Employee Assets field configuration. This data was on learning-vkpy; learning-cuoe has
  its own copy (see below).
- Moved to learning-cuoe on 8 Dec 2026. The test account's sign-in works there unchanged; it has a JSM agent
  licence and is an org admin of the learning-cuoe organization (`test_org = learning-cuoe`). Recreated on
  learning-cuoe: DACI Document Assistant and Release Notes Drafter agents, the two PLAT flows (connected
  to Rovo, disabled), the "Product Development and UX Brainstorming Mindmap" whiteboard (4456472), the
  "Campaign brief review" page (4685827) and its Smart Button rule.
- JSM and Assets on learning-cuoe (9 Dec 2026, owner OK): the test account was added to the JSM-Demo-Agents
  group (the agent team of ITS and the other demo service spaces), so it sees the demo data (ITS 6,183 items).
  Added 16 open ITS requests (ITS-6258..6273, several reporters, types, priorities and statuses); ITS-6258 "My
  laptop is not turning on" (Completed) and ITS-6259 "Keyboard is broken" (Work in progress) have Employee =
  A_PEOP-3. The Employee field (customfield_10147) now points at the People schema. The [System] Post-incident
  review work type was added to the ITS work type scheme, with request type "Create a post-incident review"
  (434, no portal group). Assets: 6 organizations (A_EO), 10 people (A_PEOP-1..10, A_PEOP-3 "Alana Grant"),
  4 departments, 3 cost centres, 8 laptops, 4 monitors, 4 phones (A_HA-24..39; MacBook Air M2 = A_HA-27).
  Schema IDs: People 1, Hardware assets 6. Course service spaces (STS, NHS, CIO, MCSUPP, OITS) are empty.
- Other gaps on learning-cuoe: no "Decision director" agent, no SyncUp calendar, no guests, no work items
  created in the last 30 days (AUC-1701), and the Jira Spaces directory shows a "Join a space" onboarding
  page to the test account (AUC-389-1).
- learning-cuoe already has the new work item view (status lozenge, title `work.item.summary.heading`, no
  Share button in the header). Selectors in lib/b2-jira.ts, b3-jreports.ts and b4-jspaces.ts accept both
  designs; AUC-383-4/-1, AUC-384-1..3, AUC-656-1 and AUC-13858-2 still fail on the moved controls.

### Costs agreed with the owner (also on the Confluence page "Screenshots scanning tool")
- One-time setup for about 450 UI screenshots: written recipes about $30; scripts about $1 to $3 each
  ($450 to $1,350); total about $500 to $1,400 via API, or Team-seat limits over several weeks.
- Monthly running: about $5 (at most about $25).

### AI script repair (built 10 Nov 2026 on branch `ai-script-repair`; not yet on main)
- `lib/recipe.ts`: when a step or the capture fails, the run is logged as `unreachable` (Supabase keeps
  verdict needs_review, failed_step starts "Screen not reached:") with a snapshot: URL, error and stack,
  accessibility tree (`navigation-failed.aria.txt`, emails removed) and screenshot (avatars anonymized).
  `scripts/summary.mjs` fails the job for any unreachable screen, repaired or not.
- `scripts/ai-repair.mjs` (CI step after the AI review): claude-opus-5-5, effort high, structured output.
  Gets recipe row, script, imported lib files and snapshot; returns diagnosis, steps_changed and the full
  script. Each script is checked (imports only @playwright/test and ../lib, no process/fs/fetch/eval,
  Atlassian URLs only, same file/assetId/product) and run on the live site without secrets in its env
  (`VERDICTS_FILE`, `RECORD_RUNS=false`). Max 3 attempts (failures go back with the new snapshot), max 5
  per run. The working tree keeps the original script.
- On success: AI review of the new capture (`review()` exported from ai-review.mjs; a changed path bumps
  unchanged/cosmetic to steps_broken), recipe_runs updated, SHOT ticket with `ai_repaired` +
  `steps_changed`, PR on branch `ai-repair/<file>-<run id>`. `ai_dry_run` covers all of it (diff in the
  job summary). `AI_REPAIR_FIXTURE` replays canned answers for local tests (no API key, nothing written).
- Edge Function source updated (label `ai-repaired`, line "The steps to reach this screen have changed:
  ..."); deployed as v6 on 10 Nov 2026 (dry-run call checked labels and description).
- Repo setting needed for PRs: Actions > General > "Allow GitHub Actions to create and approve pull requests".
- Tested 10 Nov locally: AUC-1792-1 broken on purpose (clicks a missing "Home" link); fixture attempts:
  still wrong (retried with new snapshot), rule breaking (rejected), correct (reached the screen, verdict
  steps_broken). CI dry run 10 Nov (run 42800219366, branch `ai-repair-break-test`, product confluence):
  real Claude fixed it on attempt 1 (back to openConfluenceHome; steps unchanged; AI review cosmetic, so
  no ticket); job failed as designed. `ai-repair-break-test` is test only: delete it, never merge.
- Known bug (on main too): a recipe with no baseline is not retried by Playwright, and lib/recipe.ts only
  logs the final retry, so its result is dropped (AUC-1792-2/-3 on Linux in that run). Fix: also log
  when the baseline is missing; regenerate Linux baselines.

Other open items: let runs sign in by themselves (password secrets) so the session cannot expire; treat
failed "Test data:" checks as blocked; regenerate Linux baselines (`product all`, update_baselines) after
the 10 Nov viewport change; sorting pass and a one-product pilot for bulk recipes.

---

## 1. Goal

Keep screenshots in Atlassian University on-demand lessons up to date, with as little human and AI
effort as possible:

1. Know every screenshot in every lesson (inventory).
2. For each UI screenshot, store how to recreate it (a **recipe**).
3. Periodically replay recipes against a test Atlassian site with **Playwright**, apply display
   tweaks, capture, and check.
4. When the UI has materially changed, **create a Jira ticket**. A human updates the image in
   Contentful. Contentful is never written to automatically.

Design principle agreed with the owner: **Playwright does the routine work; AI only handles
exceptions** (drafting recipes/scripts once, judging captures that changed, repairing broken scripts).
An AI agent driving the browser on every run was rejected as too costly.

---

## 2. Systems and identifiers

| System | Detail |
|---|---|
| Atlassian site (AlCat, Jira, Confluence) | `https://atlassiantraining.atlassian.net` |
| AlCat = Atlassian Learning Catalog | Assets object schema **ID 7**, key **AUC** |
| Assets workspace ID | `5f82c31c-7c7d-440b-887a-530eb23c1930` |
| Lesson object type | **80** (Feature = 65) |
| Lesson attribute IDs | Key 544, Name 545, Updated 547, Status 550, Slug **696**, Contentful Identifier **699**, web_url 2248 (only 1 of 412 filled in — not used), Media Count 887 (not maintained — **do not use**) |
| Assets REST API | `https://api.atlassian.com/jsm/assets/workspace/{workspaceId}/v1/object/aql` (POST, Basic auth email:token, body `{"qlQuery":"objectTypeId = 80"}`) |
| Published lesson URL | `https://community.atlassian.com/learning/lesson/{slug}` |
| Lesson images | Hosted on Orange Logic: `https://dam-cdn.atl.orangelogic.com/public/{ID}.png` or `.../AssetLink/{id}[.ext]` (not Contentful) |
| Supabase project | "Atlassian Learning Content", ref **`pduavmiyphkoekslpeld`**, region eu-west-1 |
| Test environment | Site `https://learning-cuoe.atlassian.net` (since 8 Dec 2026; before that learning-vkpy), organization **learning-cuoe** in admin.atlassian.com (read it from `recipe_settings`) (the owner changes this periodically; read it from `recipe_settings`, never hard-code) |
| Jira maintenance project | **PEZ** (content maintenance). Existing work types include On Demand Update (has a "Learning Content" Assets picker) and Product Update (epic). |

Related Confluence pages (atlassiantraining.atlassian.net/wiki):
- AlCat overview: spaces/TA/pages/10804297752
- PEZ project and agent: spaces/maint01/pages/11635982519
- On Demand Update Work Item Specification: spaces/maint01/pages/11619237891
- Product Update Epic Specification: spaces/maint01/pages/11616649350
- SHIFT-7 AI Transformation for Content Maintenance: spaces/~632248a404903f8118c36993/pages/11499143195

---

## 3. What exists in Supabase

Pre-existing tables (owned by other work, e.g. LEARN-28 agent): `lessons` (id = **Contentful entry ID**,
title, url, embedding…), `sections` (lesson_id, title, body = lesson text), plus `ilt_*` tables for
instructor-led training. **Do not modify these.** Supabase is a searchable mirror; it is never the
source of truth for content.

### Tables created for this project (all RLS enabled, no policies → service role only)

**`alcat_lessons`** — one row per AlCat Lesson (412 rows)
`lesson_id text PK → lessons.id` (Contentful ID), `alcat_object_id bigint unique`, `alcat_key text` (e.g. AUC-330),
`slug`, `web_url` (built from slug), `image_count int` (images actually on the page), `scanned_at`.

**`lesson_screenshots`** — one row per image on a published lesson page (756 rows across 272 lessons)
PK `(lesson_id, position)`. `section` (nearest heading above), `asset_id` (Orange Logic ID, last URL segment
without extension), `file_type` (png 508, none 190, svg 49, gif 4, auto 3, webp 2), `image_url`, `alt`, `scanned_at`.
⚠ Rows are **deleted and re-inserted** for each lesson on every scan. Nothing may FK to this table.

**`screenshot_recipes`** — how to recreate a screenshot (2 rows so far, both lesson AUC-330)
`id uuid PK`, `lesson_id → lessons.id`, `image_url`, `asset_id`, unique `(lesson_id, image_url)`,
`image_kind` ∈ ui_screenshot | diagram | illustration | icon | other,
`product`, `required_role`, `preconditions`, `start_url`,
`steps jsonb` (ordered plain-English navigation), `page_tweaks jsonb` (in-page edits before capture),
`capture` (what/size to capture), `must_show jsonb` (checks), `ignore` (allowed differences),
`status` ∈ draft | reviewed | retired | not_applicable, `notes`, `drafted_by`, `reviewed_by`,
`script_path` (Playwright file in this repo), timestamps.
Text fields may contain placeholders `{test_site}`, `{test_org}`, `{display_org_name}`.

**`recipe_settings`** — key/value, edited by the owner in the Supabase Table Editor
`test_site = https://learning-cuoe.atlassian.net`, `test_org = learning-cuoe`, `display_org_name = Apex`.

**`recipe_runs`** — one row per replay
`recipe_id → screenshot_recipes.id (cascade)`, `run_at`, `test_site`, `verdict`, `check_results jsonb`
(`[{check, result, detail}]`), `summary`, `run_by`, `failed_step`, `baseline_match bool`,
`capture_path` (unused: captures are not stored).
Verdicts: `unchanged`, `needs_review`, `cosmetic`, `material`, `steps_broken`, `blocked`
(see section 5).

### Other Supabase objects
- No storage bucket. Captures are never stored in Supabase; they are attached to the SHOT work item only
  (bucket `recipe-captures` deleted 5 Nov 2026).
- **Edge Function `scan-lesson-screenshots`** (v9, source in `supabase/functions/scan-lesson-screenshots/`) — builds the inventory.
  Runs every Monday 05:30 UTC and on day 1 before the monthly check (`screenshot-inventory.yml` →
  `scripts/scan-inventory.mjs`), logged in `health.sync_runs` source `screenshots`; `{"cleanup": true}` removes
  lessons no longer in Assets/`lessons`. Details:
  reads all Lessons from Assets (secrets `ATLASSIAN_API_TOKEN`, `ATLASSIAN_EMAIL`), keeps those whose
  Contentful ID exists in `lessons`, fetches each published page, regex-scans `<main>` for `<img>` on
  dam-cdn/ctfassets and the preceding `<h1-4>`, upserts `alcat_lessons`, replaces `lesson_screenshots`.
  Body `{"offset":0,"limit":50}`; returns `next_offset` (null when done). Also `{"debug_url": "..."}`.
  `verify_jwt` is on; it is invoked with the project's anon key.
- **Edge Function `create-shot-ticket`** (5 Nov 2026): creates a SHOT Task, sets Learning Content
  (customfield_13178) to the lesson's AlCat object and attaches the capture sent in the request
  (never stored). Dedupes on label `asset-<asset_id>`. Auth: service role key, or a one-time token from
  `select public.mint_shot_ticket_token()` (table `shot_ticket_tokens`, 15 min, single use).
  Caller: `scripts/create-shot-ticket.mjs`. Source: `supabase/functions/create-shot-ticket/index.ts`.
- **Extension `pg_net`** enabled (used to call the function from SQL).
- **SQL function `public._scan_batch(p_offset int)`** — calls the Edge Function for one batch via pg_net.
  Execute revoked from anon/authenticated. Contains the (public) anon key.
- Edge Function secrets present: `ATLASSIAN_API_TOKEN`, `ATLASSIAN_EMAIL`.

### Gotchas learned
- **Run scan batches one at a time.** Firing all 9 batches in parallel (~54 concurrent page fetches)
  made community.atlassian.com return pages without lesson content (59 images found instead of ~750).
  Sequential batches of 50 with concurrency 6 are reliable (~40 s each).
- A DOM parser (deno-dom) in the Edge Function hit `WORKER_RESOURCE_LIMIT`; the regex scanner replaced it.
- Supabase flags **RLS disabled on all 13 pre-existing tables** (lessons, sections, ilt_*). Anyone with the
  anon key can read/modify them. The owner has been told; do not enable RLS on them without agreeing
  policies with her (it would break whatever reads them, e.g. the LEARN-28 agent).

---

## 4. The Playwright runner (this repo)

```
lib/recipe.ts      runRecipe(): navigate → tweak → checks → capture → compare to baseline → record
lib/tweaks.ts      renameOrg(from,to), anonymize(), hideMessages([...startsWith])
lib/supabase.ts    service-role client + settings() from recipe_settings
recipes/*.spec.ts  one file per screenshot (navigation, checks, mask)
baselines/*.png    last approved capture per screenshot (committed to the private GitHub repo for comparison only; owner decision 5 Nov 2026)
auth/state.json    saved signed-in session (gitignored; CI secret)
```

Scheduling (5 Nov 2026): `.github/workflows/monthly-check.yml` runs one product per day on days 1-7 of
each month (`schedule.json`: day -> `Recipe.product` tag). Baselines are per OS (`baselines/{platform}/`):
run the workflow by hand once with update_baselines ticked to create the Linux ones. The job fails
(GitHub emails the owner) only when a screenshot is blocked or nothing ran (`scripts/summary.mjs`).
AI review (9 Nov 2026): `scripts/ai-review.mjs` runs after the check in CI. For each needs_review capture,
claude-opus-5-5 (effort medium, server-side fallbacks) compares the lesson image with the capture and returns
verdict + changes (structured output); the run in `recipe_runs` is updated, and material/steps_broken create a
SHOT ticket via `create-shot-ticket` with label `ai-reviewed`. Secret ANTHROPIC_API_KEY; MAX_REVIEWS caps cost;
manual runs can tick ai_dry_run.

Status: **type-checks and lists, but has never been run against Atlassian** (the previous environment
could not reach Atlassian). First job is to run it for real (section 7, task 1).

Config: viewport **1280×800** (page area of the lesson images; framed with scripts/frame.mjs it comes out at the lesson size 1322×892), light mode, en-US, UTC, workers 3, retries 1.
Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optional `RECORD_RUNS=false` for dry runs.

Run flow and verdict logic (`lib/recipe.ts`):
- Navigation throws `Blocked` (session expired → redirected to id.atlassian.com, org not in list) → **blocked**.
- Any other navigation error → **needs_review** with `failed_step`.
- Else tweaks, checks (each recorded pass/fail with detail; never stops early), screenshot, then
  `toHaveScreenshot` against `baselines/{file}.png` with `mask` and `maxDiffPixelRatio 0.002`.
- All checks pass **and** baseline matches → **unchanged** (no AI). Otherwise **needs_review**.
- Records a `recipe_runs` row (`run_by = playwright`) The capture stays in `test-results/` for the SHOT work item.

Selectors confirmed on the live admin page (5 Nov 2026): sidebar `[data-testid="side-nav-view"]`
(nav aria-label "Sidebar"), org switcher `[data-testid="org-selector-dropdown--trigger"]`, charts under
`[data-testid*="chart"]` (masked), page has **no `<main>`**, card titles are `h2`
(text includes the action link, e.g. "Open requests for app accessReview requests"), profile picture
`img[src*="/avatar"]`.

Page tweaks are **display-only DOM edits**. Never change real account or org settings to stage a screenshot.

---

## 5. Verdicts and what happens next

| Verdict | Set by | Meaning | Action |
|---|---|---|---|
| unchanged | Playwright | checks pass + matches baseline | none |
| needs_review | Playwright | check failed / capture differs / step failed | AI review (not built yet) |
| cosmetic | AI review | differs, still accurate | none; optionally refresh baseline |
| material | AI review | labels, layout, options changed | Jira ticket |
| steps_broken | AI review | lesson steps no longer work in product | Jira ticket (+ lesson text) |
| blocked | Playwright | login/permissions/test data problem | fix environment; **never** a ticket |

AI review (to build): input = lesson image (`image_url`), new capture (local file from the run), recipe
`must_show` + `ignore` + `check_results`. Output = verdict + summary, written back to the run.
One vision call per needs_review run. If a script failed because selectors moved but the page is
still correct, the AI should propose a script fix, not a ticket.

---

## 6. The one completed proof of concept

Lesson **AUC-330** "How do you administer an Atlassian organization?"
https://community.atlassian.com/learning/lesson/how-do-you-administer-an-atlassian-organization

- Image 1 (`2wk23ea2uc1438fum0rx10wdmd15mgs4`) is a **diagram** of the fictional Woozlemania org →
  recipe `image_kind=diagram`, `status=not_applicable`; must_show holds facts to verify against docs.
- Image 2 (`5bph3ptlw74w0622n11j2040iotd1ao5`, section "What is Atlassian Administration?") →
  recipe `draft`, script `recipes/AUC-330-2.spec.ts`.
- Replayed manually on 4 Nov 2026 in a browser (not Playwright) → `recipe_runs` verdict **material**:
  sidebar now has Connectors, AI and Rovo, Usage (New); Billing renamed "Billing and subscriptions";
  Monitor cards now Rovo credits usage / Open requests for app access / Active users;
  "Users with access to your apps" removed; Invite users gone from the top bar. 4/7 checks passed.
  Image 3 in the same lesson (sidebar tabs) and the "Administer an organization" text are very likely
  outdated too.
- No Jira ticket created yet.

Expected result when the Playwright script runs today: checks 1, 3 and 6 fail (same as above).

---

## 7. Next tasks (in order)

1. **Run the runner for real.** `npm ci`, `npx playwright install chromium`, `npm run login` (owner signs
   in as the test account; saves `auth/state.json`), set env vars, `RECORD_RUNS=false npx playwright test`
   first. Fix selectors if needed. Confirm checks 1, 3, 6 fail as in section 6. Then
   `npm run update-baselines` and commit the baseline.
   ⚠ A baseline of today's UI is what future runs compare against — it is *not* the lesson image.
2. **Put this in GitHub** and add a scheduled workflow (weekly, plus `workflow_dispatch`). Secrets:
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_STATE_JSON` (written to `auth/state.json`).
   Prefer a dedicated test Atlassian account without SSO/MFA on the test org; sessions expire →
   runs return `blocked`, which should alert the owner rather than fail silently.
3. **Classify all 756 images** → `image_kind` (ui_screenshot / diagram / illustration / icon / other).
   SVG/GIF are almost certainly not UI screenshots. Use a vision model on image + alt + section.
   Store results in `screenshot_recipes` (create rows with `status=not_applicable` for non-UI) or a new
   column on a stable table — remember `lesson_screenshots` is rebuilt every scan.
4. **Draft recipes in bulk** for UI screenshots, one product at a time (pilot: ~40–50 screenshots in one
   product). Sources: image, alt, `sections.body` for the lesson, section heading. Status `draft`; owner reviews.
   Aggregate `preconditions` into a **test-site setup checklist** — test data is expected to be the hardest part.
5. **Generate a Playwright spec per reviewed recipe** following `AUC-330-2.spec.ts`; set `script_path`.
6. **Build the AI review step** for `needs_review` runs (section 5).
7. **Jira tickets** for material / steps_broken. Owner has not decided: new type in **PEZ** (recommended,
   reuses Learning Content Assets field) vs a new space (suggested name "Screenshot Maintenance", key SHOT).
   Proposed fields: Learning Content (Assets), Product (Assets), Lesson URL, Section, Screenshot asset ID,
   Current image URL, New capture (attachment), Verdict, Failed checks, Recipe ID / Run ID,
   "Also update lesson text". Workflow: Detected → Triaged → In progress → In review → Published,
   plus False positive / Won't fix. Dedupe: no new ticket if one is open for the same asset ID.
   On Published: rerun recipe and refresh baseline. On False positive: set recipe back to draft.
8. **Scheduling policy:** run recipes for lessons linked (via AlCat Features) to new PEZ Product Update
   epics, plus a monthly full sweep. Re-scan the inventory (Edge Function) before each sweep.
9. Later: PowerPoint (ILT) screenshots — not covered yet (`ilt_slides` exists in Supabase).

---

## 8. Owner preferences and decisions

- Wants concise answers with a clear recommendation.
- Cost matters: Playwright for routine runs, AI only for exceptions.
- Recipes = data in Supabase; scripts = code in this repo (not stored per row in the DB).
- Test site and display name are variables she changes periodically → always read `recipe_settings`.
- Captures are anonymized and the org is shown as **Apex**.
- Humans update Contentful; automation stops at the Jira ticket.
- Never handle her credentials directly; secrets live in Supabase/CI secret stores.
