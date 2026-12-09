import { Locator, Page, test } from "@playwright/test";
import { openSignedIn } from "./jira";
import { Blocked, Checks } from "./recipe";
import { Settings } from "./supabase";
import { closeTours, hideTips, jiraPeopleTweaks, openWorkItem } from "./b2-jira";
import { basicTweaks, protectFieldLabels } from "./b3-jreports";
import { fakeGadgetPeople } from "./b3-jadmin";
import { FAKE_PEOPLE, fakeSignedInUser } from "./tweaks";
import { hideSidebarAd } from "./b3-jboards";
import { lines, main, openAndWait } from "./b4-jspaces";

// Helpers for the batch 5 "jreports" recipes: Agile reports (AUC-721 to AUC-725), dashboards (AUC-387, AUC-727),
// Sprint insights (AUC-726), work item sections (AUC-383, AUC-1698, AUC-657) and saved filters (AUC-1727).
// Everything here only opens pages, menus, panels and dialogs; nothing is saved.

/** PLAT board (board 1, Platform Development): about 2,600 closed 12-hour sprints and versions Alpha, Beta, Gamma. */
export const PLAT_BOARD = { key: "PLAT", id: 1, space: "Platform Development", board: "PLAT board" };
export const PLAT_REPORTS = `/jira/software/c/projects/${PLAT_BOARD.key}/boards/${PLAT_BOARD.id}/reports`;
/** The last closed sprint of board 1 (Dec 2026); the Sprint Report and Burndown Chart open on it. */
export const PLAT_SPRINT = { id: 5173, name: "Sprint 2025-04-18H00" };
/** Board 324 (LSS29, Nebula Software Squad) with the active test sprint "Sprint 1 (test)" (id 5278, 8 to 22 Dec 2026). */
export const INSIGHTS_BOARD = { key: "LSS29", id: 324, name: "Nebula Software Squad", space: "M0029 - Launch Squad Space", sprint: "Sprint 1 (test)" };

/** A report page title (h1), e.g. "Sprint Report". */
export const reportTitle = (page: Page, title: string) => main(page).getByRole("heading", { name: title, exact: true }).first();

/**
 * Opens a board report and waits for its title. The first visit opens "How to read this chart"; the lessons show it
 * closed, so it is closed again (display state only).
 */
export async function openReport(page: Page, s: Settings, path: string, title: string, ready?: (p: Page) => Locator) {
  test.setTimeout(Math.max(test.info().timeout, 600_000));
  // Report pages sometimes stay on their loading skeleton when opened straight after sign-in: reload once
  await openSignedIn(page, s, path);
  const loaded = await reportTitle(page, title).waitFor({ timeout: 75_000 }).then(() => true, () => false);
  if (!loaded) {
    await page.reload({ waitUntil: "commit" });
    const again = await reportTitle(page, title).waitFor({ timeout: 150_000 }).then(() => true, () => false);
    if (!again) {
      const denied = await page.getByText(/don.t have (access|permission)|can.t find|isn.t available|page not found/i).first().isVisible().catch(() => false);
      if (denied) throw new Blocked(`Test data or access: ${title} is not available to the test account`);
      throw new Error(`${title} did not load (also after a reload)`);
    }
  }
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
  await closeTours(page);
  page.setDefaultTimeout(15_000);
  if (ready) await ready(page).first().waitFor({ timeout: 180_000 });
  await closeHowToRead(page);
  await page.waitForTimeout(1_500);
}

/** Closes the "How to read this chart" panel when it is open (its toggle is a link-style button above the chart). */
export async function closeHowToRead(page: Page) {
  const panel = main(page).locator("h2, h3").filter({ hasText: /^How to read this (chart|report)$/ }).first();
  if (await panel.isVisible().catch(() => false)) {
    await main(page).getByRole("button", { name: /How to read this (chart|report)/ }).first().click().catch(() => {});
    await panel.waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
  }
}

/** Org name, sidebar ad, signed-in user, people with profile cards, avatars. */
export async function reportTweaks(page: Page, s: Settings) {
  await hideSidebarAd(page);
  await basicTweaks(page, s);
}

/** Checks the breadcrumb (space, optional board, Reports) and the report title. */
export async function reportHeaderChecks(page: Page, c: Checks, title: string, crumbs = [PLAT_BOARD.space, PLAT_BOARD.board, "Reports"]) {
  await c.check(`Breadcrumb Spaces / ${crumbs.join(" / ")}`, async () => {
    const t = (await lines(main(page))).slice(0, 8);
    const missing = ["Spaces", ...crumbs].filter((x) => !t.includes(x));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (lesson: Projects / <space> / Reports)` : "Present" };
  });
  await c.check(`Title '${title}'`, async () => {
    const v = await reportTitle(page, title).isVisible().catch(() => false);
    return { pass: v, detail: v ? "Present" : `Title is "${(await main(page).getByRole("heading").first().innerText().catch(() => "")).trim()}"` };
  });
}

/** Checks that each text is visible somewhere in the main area (whole line, or inside a line with `loose`). */
export async function checkTexts(c: Checks, name: string, scope: Locator, want: (string | RegExp)[], why = "") {
  await c.check(name, async () => {
    const have = await lines(scope);
    const joined = have.join("\n");
    const missing = want.filter((w) => (typeof w === "string" ? !have.includes(w) : !w.test(joined))).map(String);
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}${why ? ` (${why})` : ""}` : "All present" };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Lesson-style hotspot markers at any point (the lessons put them on chart areas, not only on labels)

export type Dir = "left" | "right" | "up" | "down";

/** Draws an orange dot at (x, y) with a line running `dir` for `length` px (display only). */
export async function dotAt(page: Page, x: number, y: number, dir: Dir, length = 120) {
  await page.evaluate(
    ([x, y, dir, length]) => {
      const orange = "#FCA700";
      const add = (css: string) => {
        const d = document.createElement("div");
        d.setAttribute("data-screenshot-tweak", "markers");
        d.style.cssText = `position:fixed;pointer-events:none;z-index:2147483647;${css}`;
        document.body.appendChild(d);
      };
      if (dir === "left") add(`left:${x - length}px;top:${y - 1.5}px;width:${length}px;height:3px;background:${orange}`);
      if (dir === "right") add(`left:${x}px;top:${y - 1.5}px;width:${length}px;height:3px;background:${orange}`);
      if (dir === "up") add(`left:${x - 1.5}px;top:${y - length}px;width:3px;height:${length}px;background:${orange}`);
      if (dir === "down") add(`left:${x - 1.5}px;top:${y}px;width:3px;height:${length}px;background:${orange}`);
      add(`left:${x - 6}px;top:${y - 6}px;width:12px;height:12px;border-radius:50%;background:${orange};box-shadow:0 0 0 2px #fff`);
    },
    [x, y, dir, length] as const,
  );
}

/**
 * A marker on an element: `at` "before" puts the dot just left of its text with the line running left, "after" just
 * right of its text, "center" on the middle of the element's box. Returns false when the element is not visible.
 */
export async function markOn(page: Page, el: Locator, at: "before" | "after" | "center", dir: Dir, length = 120) {
  const r = await el
    .evaluate((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const t = range.getBoundingClientRect();
      const b = e.getBoundingClientRect();
      return t.width > 0 ? { t: { x: t.x, y: t.y, w: t.width, h: t.height }, b: { x: b.x, y: b.y, w: b.width, h: b.height } } : null;
    })
    .catch(() => null);
  if (!r) return false;
  const y = r.t.y + r.t.h / 2;
  if (at === "before") await dotAt(page, r.t.x - 10, y, dir, length);
  if (at === "after") await dotAt(page, r.t.x + r.t.w + 10, y, dir, length);
  if (at === "center") await dotAt(page, r.b.x + r.b.w / 2, r.b.y + r.b.h / 2, dir, length);
  return true;
}

/** Scrolls the main area so that `el` sits `top` px below the top of the window. */
export async function scrollToTop(page: Page, el: Locator, top: number) {
  await el.evaluate((e, top) => {
    let s: HTMLElement | null = e.parentElement;
    while (s && !(s.scrollHeight > s.clientHeight + 10 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
    const target = s ?? document.scrollingElement!;
    target.scrollTop += e.getBoundingClientRect().top - top;
  }, top);
  await page.waitForTimeout(800);
}

/** Lets a fresh page settle and closes tours (used after in-page changes such as a select). */
export async function settle(page: Page, ms = 2_000) {
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(ms);
  await closeTours(page);
}

// ---------------------------------------------------------------------------------------------------------------
// Release Burndown (AUC-724) and Control Chart (AUC-725)

/** Release Burndown of the PLAT board on version Gamma (PLAT versions: Alpha, Beta, Gamma; none released). */
export const RELEASE = { id: 10002, label: "PLAT: Gamma" };
export const RELEASE_PATH = `${PLAT_REPORTS}/release-burndown?version=${RELEASE.id}`;

export async function openReleaseBurndown(page: Page, s: Settings) {
  await openReport(page, s, RELEASE_PATH, "Release Burndown", (p) => main(p).getByText(/completed \(story points\)/));
}

export async function releaseChecks(page: Page, c: Checks) {
  await reportHeaderChecks(page, c, "Release Burndown");
  await checkTexts(c, "Version picker", main(page), [RELEASE.label]);
  await checkTexts(c, "Unestimated work items and completed story points", main(page), [/unestimated (work items|issues)/, /[\d,]+ of [\d,]+ completed \(story points\)/]);
  await checkTexts(c, "Legend: Work completed, Work forecast, Work remaining, Work added", main(page), ["Work completed", "Work forecast", "Work remaining", "Work added"]);
  await checkTexts(c, "'No forecast available yet' panel with Learn more", main(page), [/No forecast available yet/, /A forecast cannot be shown until/]);
  await c.check("Sprint bars along the axis (Original estimate at start, then sprints)", async () => {
    const t = (await main(page).innerText()).replace(/\s+/g, " ");
    const original = /Original estimate at start/.test(t);
    const sprints = (t.match(/Sprint \d{4}-\d\d-\d\dH\d\d/g) ?? []).length;
    return { pass: original && sprints > 0, detail: `Original estimate bar: ${original}; sprint bars: ${sprints}${sprints ? "" : " (needs test data: Gamma work items in sprints)"}` };
  });
  await checkTexts(c, "Viewing options with 'Align sprints at the base of the chart'", main(page), ["Viewing options", /Align sprints at the base of the chart/], "below the fold or removed");
}

export const CONTROL_PATH = `${PLAT_REPORTS}/control-chart`;
/** The Timeframe select of the Control Chart ("Past 3 Months" by default). */
export const timeframe = (page: Page) => main(page).locator("select").filter({ has: page.locator("option", { hasText: /Past 2 Weeks|Past Month/ }) }).first();

/**
 * Opens the Control Chart of the PLAT board. Its default range (past 3 months) has no resolved work on the test site,
 * so the timeframe is set to "Past year" ("All time" crashes the page) (view setting of the report, kept in the URL; nothing saved).
 */
export async function openControlChart(page: Page, s: Settings) {
  await openReport(page, s, CONTROL_PATH, "Control Chart", (p) => main(p).getByText(/Past 3 Months|Past \d+ (Weeks|Months)|All time/i));
  const sel = timeframe(page);
  if (await sel.isVisible().catch(() => false)) {
    const options = await sel.locator("option").allInnerTexts();
    // "All time" covers about 2,600 sprints and crashes the page, so prefer the widest range below it
    const pick = options.find((o) => /year/i.test(o)) ?? options.find((o) => /6 months/i.test(o)) ?? options.find((o) => /all time/i.test(o));
    // The native select can sit under a styled control, so force it and fall back to a change event
    if (pick) await sel.selectOption({ label: pick.trim() }, { force: true, timeout: 10_000 }).catch(() =>
      sel.evaluate((e: HTMLSelectElement, label) => {
        const o = Array.from(e.options).find((x) => x.text.trim() === label);
        if (o) { e.value = o.value; e.dispatchEvent(new Event("change", { bubbles: true })); }
      }, pick.trim()));
    await settle(page, 6_000);
    await closeHowToRead(page);
  }
}

export async function controlChecks(page: Page, c: Checks) {
  await reportHeaderChecks(page, c, "Control Chart");
  await c.check("Date range with timeframe, then average, median, min time, max time, work item count", async () => {
    const t = (await main(page).innerText()).replace(/\s+/g, " ");
    const want = [/\(Past [^)]+\)|\(All Time\)/i, /average/, /median/, /min time/, /max time/, /\d+ (issues|work items)/];
    const missing = want.filter((w) => !w.test(t)).map(String);
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
  await checkTexts(c, "Legend: Issue, Cluster of issues, Average, Rolling average, Standard deviation", main(page), [/^(Issue|Work item)$/m, /Cluster of (issues|work items)/, "Average", /Rolling average/, "Standard deviation"]);
  await c.check("Chart is displayed (not 'This chart cannot be displayed')", async () => {
    const empty = await main(page).getByText("This chart cannot be displayed").first().isVisible().catch(() => false);
    return { pass: !empty, detail: empty ? "Needs test data: no resolved work items on the PLAT board in any timeframe offered" : "Chart shown" };
  });
  await checkTexts(c, "Time scale, Refine report and Viewing options panels", main(page), ["Time scale", "Refine report", "Viewing options", "Timeframe", "Columns", /Include non-working days in calculations/]);
}

// ---------------------------------------------------------------------------------------------------------------
// Dashboards (AUC-387, AUC-727)

/** Dashboards on the test site (Dec 2026). Only the system Default dashboard is editable by the test account. */
export const DASHBOARDS = {
  default: { id: 10000, name: "Default dashboard" }, // pie chart, filter counts, assigned to me, watched, activity...
  serviceDesk: { id: 10002, name: "Service Desk Dashboard" }, // pie chart, statistics, two-dimensional, assigned to me
  platform: { id: 10003, name: "Platform Development" }, // created vs resolved, pie chart, recently created, heat maps
};

/** A gadget by its id (the gadget's outer box carries the id). */
export const gadget = (page: Page, id: number) => page.locator(`div[id="${id}"]`).first();
/** Gadget titles in page order. */
export async function gadgetTitles(page: Page) {
  return (await page.locator('[data-testid="dashboard-internal-common.ui.gadget.title-readonly.title-inner"]').allInnerTexts()).map((t) => t.trim());
}
export const dashboardActions = (page: Page) => page.locator('[data-testid="dashboard-internal-common.ui.dashboard-content.header.action-dropdown.dropdown-menu--trigger"]').first();
export const dashboardRefresh = (page: Page) => page.locator('[data-testid="dashboard-internal-common.ui.dashboard-refresh-button.dashboard-refresh-button"]').first();
export const dashboardEdit = (page: Page) => page.getByRole("button", { name: /^Edit( dashboard)?$/ }).first();

/** Titles of the gadgets at the top of each column (the first row), left to right. */
export async function firstRowGadgets(page: Page) {
  const boxes = await page.locator('[data-testid="dashboard-internal-common.ui.gadget.title-readonly.title-inner"]').evaluateAll((els) =>
    els.map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent ?? "").trim(), x: r.x, y: r.y }; }).filter((b) => b.t),
  );
  if (!boxes.length) return [];
  const top = Math.min(...boxes.map((b) => b.y));
  return boxes.filter((b) => b.y - top < 40).sort((a, b) => a.x - b.x).map((b) => b.t);
}

/** Opens a dashboard and waits for its gadgets to render ("Last refreshed" footers). */
export async function openDashboard(page: Page, s: Settings, d: { id: number; name: string }) {
  await openAndWait(page, s, `/jira/dashboards/${d.id}`, (p) => p.getByText(/Last refreshed/), `dashboard ${d.name}`);
  await page.waitForTimeout(4_000);
}

/** Org name, signed-in user, people printed in gadgets (statistics rows, activity stream, leads), avatars. */
export async function dashboardTweaks(page: Page, s: Settings) {
  await hideSidebarAd(page);
  // The signed-in user first, so that its activity keeps the usual fake name (Kevin Campbell)
  await fakeSignedInUser(page, FAKE_PEOPLE[5]);
  await fakeGadgetPeople(page, FAKE_PEOPLE.slice(6));
  // Activity stream: people are links to their profile; assignee columns print names as plain text
  await page.evaluate((people) => {
    const isName = (t: string) => /^[A-Z][\w'.-]+( [A-Z][\w'.-]+){1,2}$/.test(t);
    const found = new Set<string>();
    document.querySelectorAll<HTMLAnchorElement>("a").forEach((a) => {
      const t = (a.textContent ?? "").trim();
      if (isName(t) && /people|profile|user|ViewProfile/i.test(a.getAttribute("href") ?? "")) found.add(t);
    });
    const map = new Map(Array.from(found).filter((n) => !people.includes(n)).map((n, i) => [n, people[i % people.length]]));
    const swap = (v: string) => { for (const [n, f] of map) v = v.split(n).join(f); return v; };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue) n.nodeValue = swap(n.nodeValue);
  }, FAKE_PEOPLE.slice(0, 6));
  await basicTweaks(page, s);
}

/** Checks the dashboard header: title and the star, copy link, Refresh, (Edit) and more actions buttons. */
export async function dashboardHeaderChecks(page: Page, c: Checks, name: string, edit = true) {
  await c.check(`Dashboard title '${name}'`, async () => {
    const v = await page.getByRole("heading", { name, exact: true }).first().isVisible().catch(() => false);
    return { pass: v, detail: v ? "Present" : "Missing" };
  });
  await c.check(`Header buttons: star, copy link, Refresh${edit ? ", Edit" : ""}, more actions`, async () => {
    const star = await page.getByRole("button", { name: new RegExp(`^(Star|Unstar) ${name}`) }).first().isVisible().catch(() => false);
    const refresh = await dashboardRefresh(page).isVisible().catch(() => false);
    const more = await dashboardActions(page).isVisible().catch(() => false);
    const ed = await dashboardEdit(page).isVisible().catch(() => false);
    const pass = star && refresh && more && (!edit || ed);
    return { pass, detail: `Star: ${star}; Refresh: ${refresh}; more: ${more}; Edit: ${ed}${edit && !ed ? " (test account cannot edit this dashboard)" : ""}` };
  });
}

/** Checks that gadgets with these titles (start of title, case-insensitive) are on the dashboard. */
export async function gadgetChecks(page: Page, c: Checks, name: string, want: RegExp[], why = "") {
  await c.check(name, async () => {
    const have = await gadgetTitles(page);
    const missing = want.filter((w) => !have.some((h) => w.test(h))).map(String);
    return { pass: !missing.length, detail: `${missing.length ? `Missing: ${missing.join(", ")}${why ? ` (${why})` : ""}; ` : ""}gadgets: ${have.join(", ").slice(0, 300)}` };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Sprint insights (AUC-726)

export const insightsButton = (page: Page) => page.locator('[data-testid="insights-show-insights-button.ui.insights-button"]').first();

/** Marks the Sprint insights side panel (from its title up to the box that holds the whole panel). */
export async function markInsightsPanel(page: Page) {
  await page.evaluate(() => {
    const t = Array.from(document.querySelectorAll<HTMLElement>("h1, h2, h3, h4, span, div")).find(
      (e) => e.childElementCount === 0 && (e.textContent ?? "").trim() === "Sprint insights" && e.getBoundingClientRect().width > 0,
    );
    let a: HTMLElement | null = t ?? null;
    while (a && a.parentElement && a.getBoundingClientRect().height < 450) a = a.parentElement;
    a?.setAttribute("data-screenshot-area", "insights-panel");
  });
  return page.locator('[data-screenshot-area="insights-panel"]');
}

/** Opens board 324's active sprint with the Sprint insights panel open. */
export async function openInsights(page: Page, s: Settings) {
  const B = INSIGHTS_BOARD;
  await openAndWait(page, s, `/jira/software/c/projects/${B.key}/boards/${B.id}`, (p) => insightsButton(p), `board ${B.id}`);
  await page.locator('[data-testid="software-board.board-area"]').waitFor({ timeout: 60_000 }).catch(() => {});
  if (!(await page.getByText("View your sprint health", { exact: false }).first().isVisible().catch(() => false))) await insightsButton(page).click();
  await page.getByText("View your sprint health", { exact: false }).first().waitFor({ timeout: 60_000 });
  await settle(page, 4_000);
}

export async function insightsChecks(page: Page, c: Checks, panel: Locator) {
  await checkTexts(c, "Panel 'Sprint insights' with its description and the sprint", panel, ["Sprint insights", "View your sprint health and progress towards your goals.", /Sprint:?\s*Sprint 1 \(test\)/]);
  await checkTexts(c, "Insights: Work items for attention, Sprint progress, Sprint burndown, Epic progress", panel, ["Work items for attention", "Sprint progress", "Sprint burndown", "Epic progress"], "below the fold or removed");
  await c.check("Sprint progress bar with Done, In progress, Not started percentages", async () => {
    const t = await panel.innerText().catch(() => "");
    const ok = /Done\s+In progress\s+Not started/.test(t) || (/% done/.test(t) && /Not started/.test(t));
    return { pass: ok, detail: ok ? "Present" : /Add estimates/.test(t) ? "Needs test data: the test sprint has no estimates ('Add estimates to track your progress')" : "Missing" };
  });
  await c.check("Board columns with the sprint's cards", async () => {
    const cards = await page.locator('[data-testid="platform-board-kit.ui.card.card"], [data-testid^="platform-card.ui.card"]').count();
    return { pass: cards > 0, detail: cards ? `${cards} cards` : "Needs test data: the sprint's work items are not shown on board 324" };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Work item sections and fields (AUC-383, AUC-1698, AUC-657)

/** Work items used by this group (Dec 2026). */
export const ITEMS = {
  // Attachments (2: a .doc file and a Confluence link) and time tracking: 3d original estimate, 1d 2h logged
  timeAndFiles: { key: "M0003-1", summary: "Update Event Registration Page Copy" },
  // Attachments (1 Confluence page) and Linked work items (is blocked by MOBL-4, MOBL-12)
  filesAndLinks: { key: "MOBL-8", summary: "Password security update" },
  // Development data: JQL development[commits] > 0
  dev: { key: "MOBL-12", summary: "Read handwriting on signature screen" },
};

/**
 * Marks a block of the work item view: the visible element whose own text is `label`, grown to the smallest ancestor
 * whose text matches `until` and that is at most `maxHeight` px high. Returns its locator (data-screenshot-area).
 */
export async function markBlock(page: Page, label: string, until: RegExp, name: string, maxHeight = 700) {
  await page.evaluate(
    ([label, src, flags, name, maxHeight]) => {
      const until = new RegExp(src, flags);
      const els = Array.from(document.querySelectorAll<HTMLElement>("h2, h3, span, div, label, button, strong"))
        .filter((e) => (e.textContent ?? "").trim() === label && e.getBoundingClientRect().width > 0 && !e.closest("[data-screenshot-tweak]"));
      for (const el of els) {
        for (let a: HTMLElement | null = el; a && a !== document.body; a = a.parentElement) {
          const r = a.getBoundingClientRect();
          if (r.height > maxHeight) break;
          // Skip wrappers that draw no box of their own (display: contents)
          if (r.width > 0 && r.height > 0 && until.test(a.innerText ?? "")) {
            a.setAttribute("data-screenshot-area", name);
            return;
          }
        }
      }
    },
    [label, until.source, until.flags, name, maxHeight] as const,
  );
  return page.locator(`[data-screenshot-area="${name}"]`).first();
}

/** Scrolls the left column of the work item view so that `el` sits `top` px from the top of the window. */
export const scrollItemTo = (page: Page, el: Locator, top: number) => scrollToTop(page, el, top);

/** openWorkItem() with a longer test limit (work item pages take up to 90 s on the test site). */
export async function openItem(page: Page, s: Settings, item: { key: string; summary: string }) {
  test.setTimeout(Math.max(test.info().timeout, 600_000));
  await openWorkItem(page, s, item.key, item.summary);
}

/** Work item tweaks: sidebar ad, tips, field labels protected from the people faking, org, people, avatars. */
export async function itemTweaks(page: Page, s: Settings) {
  await hideSidebarAd(page);
  await hideTips(page);
  await protectFieldLabels(page);
  await jiraPeopleTweaks(page, s);
}

// ---------------------------------------------------------------------------------------------------------------
// Velocity report (AUC-723)

export const VELOCITY_PATH = `${PLAT_REPORTS}/velocity`;
export const velocityLegend = (page: Page, t: string) => main(page).getByText(t, { exact: true }).first();

/** Opens the Velocity report of the PLAT board and waits for the sprint table. */
export async function openVelocity(page: Page, s: Settings) {
  await openReport(page, s, VELOCITY_PATH, "Velocity report", (p) => main(p).locator("table, [role=table]").first());
}

/** Checks shared by the Velocity report recipes. */
export async function velocityChecks(page: Page, c: Checks) {
  await reportHeaderChecks(page, c, "Velocity report", [PLAT_BOARD.space, "Reports"]);
  await checkTexts(c, "'How to read this report' link", main(page), ["How to read this report"]);
  await checkTexts(c, "Legend: Commitment, Completed, Average with descriptions", main(page), [
    "Commitment", "Completed", "Average",
    "The amount of work in the sprint when it began.", "The amount of work done during the sprint.", /The amount of work done on average in all shown sprints/,
  ]);
  await c.check("Story point axis and average line label", async () => {
    // Chart labels are SVG text, which innerText leaves out
    const t = (await main(page).evaluate((e) => e.textContent ?? "")).replace(/\s+/g, " ");
    const missing = [/Story point/, /Average: ?[\d.]+/].filter((r) => !r.test(t)).map(String);
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Present" };
  });
  await c.check("Sprint table: Sprint, Commitment, Completed", async () => {
    const t = await main(page).innerText();
    const ok = /Sprint\s+Commitment\s+Completed/.test(t);
    return { pass: ok, detail: ok ? "Present" : "Columns not found" };
  });
  await c.check("Sprints with completed work (green bars)", async () => {
    const rows = await main(page).locator("table tbody tr, [role=table] [role=row]").allInnerTexts();
    const done = rows.filter((r) => { const n = r.trim().split(/\s+/); return Number(n[n.length - 1]) > 0; }).length;
    return { pass: done > 0, detail: done ? `${done} sprints with completed work` : `Needs test data: none of the ${rows.length} PLAT sprints shown has completed work (Average: 0)` };
  });
}
