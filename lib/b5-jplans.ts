import { Page } from "@playwright/test";
import { Blocked, Checks } from "./recipe";
import { FAKE_PEOPLE, hideFloatingButtons } from "./tweaks";
import { Settings } from "./supabase";
import { basicTweaks, hidePlansWelcome, openPage, planUi } from "./b3-jreports";
import { Board, boardPath, columns, selectedTab } from "./b3-jboards";
import { lines } from "./b4-jspaces";

// Helpers for the batch 5 "jplans" recipes: Jira plans (timeline, dependencies, releases, scenarios, views), board
// settings and custom filters of board 324, and the SYNC "Bug report" form. Everything here only opens pages, menus,
// panels and dialogs; nothing is saved (never Save changes, Save view, or a board setting).

// ---------------------------------------------------------------------------------------------------------------
// Plans

/**
 * Test plan made for batch 5 (8 Dec 2026): source space PLAT, plan-only dates on PLAT-33255, PLAT-9, PLAT-2754 and
 * PLAT-2762, dependencies PLAT-33255 blocks PLAT-9 blocks PLAT-2754, release "Alpha Release (test)", team
 * "Platform Dev", scenario "Faster delivery (test)". None of it is saved to Jira: the Initial Scenario shows
 * Unsaved changes 6.
 */
export const PLAN79 = {
  id: 79,
  name: "Platform delivery plan (test)",
  initial: { id: 79, name: "Initial Scenario" },
  faster: { id: 80, name: "Faster delivery (test)" },
  release: "Alpha Release (test)",
};

/** Saved views of plan 79 (vid). 137 is the timeline view made for these recipes; 135 is a list view. */
export const VIEWS = { releasePlanning: 137, dependencies: 135, basic: 134, capacity: 133, topLevel: 136 };
export const VIEW_NAMES = ["Release planning view (test)", "Capacity view", "Basic view", "Dependencies", "Top-level view"];

const PP = "portfolio-3-portfolio.app-simple-plans";
export const plan5Ui = {
  ...planUi,
  viewSwitcher: `[data-testid="${PP}.top.view-bar.saved-view-switcher.dropdown-menu--trigger"]`,
  viewMenu: `[data-testid="${PP}.top.view-bar.saved-view-switcher.dropdown-menu--content"]`,
  changeCount: `[data-testid="${PP}.top.title-bar.update-jira.review-changes-button-wrapper.review-changes-button.change-count"]`,
  changeIndicator: '[data-testid="portfolio-3-portfolio.common.change-indicator"]',
  releaseMarker: `[data-testid="${PP}.main.tabs.roadmap.timeline.release-bar.marker.icon"]`,
  dependencyLine: '[data-testid="aais-dependency-lines-overlay.common.ui.line.dependency-line"]',
  depGraph: `[data-testid="${PP}.main.tabs.dependencies.dependencies-graph"]`,
  groupHeader: `[data-testid="${PP}.main.tabs.roadmap.scope.issues.group.group-header"]`,
  reviewDialog: `[data-testid="${PP}.top.title-bar.update-jira.review-changes-dialog-content"]`,
};

/** Work item ids on the test site (plan rows and cells use them). */
export const ISSUE_IDS = { "PLAT-1": 10551, "PLAT-9": 10559, "PLAT-33255": 64094, "PLAT-2754": 15153, "PLAT-2762": 15161 };

/**
 * Opens plan 79 at a tab of a scenario, in a saved view (the URL picks the view, so the plan does not depend on the
 * view a previous visit left open). Waits for the timeline/list table, or the dependencies graph.
 */
export async function openPlan79(page: Page, s: Settings, opts: { scenario?: number; vid?: number; tab?: "timeline" | "dependencies" } = {}) {
  const scenario = opts.scenario ?? PLAN79.initial.id;
  const tab = opts.tab ?? "timeline";
  const vid = opts.vid ?? VIEWS.releasePlanning;
  const ready = (p: Page) => (tab === "dependencies" ? p.locator(plan5Ui.depGraph) : p.locator(planUi.table));
  await openPage(page, s, `/jira/plans/${PLAN79.id}/scenarios/${scenario}/${tab}?vid=${vid}`, ready, `Plan "${PLAN79.name}"`, { closeTours: false });
  const title = await page.getByText(PLAN79.name, { exact: true }).first().isVisible().catch(() => false);
  if (!title) throw new Blocked(`Test data: plan ${PLAN79.id} is no longer "${PLAN79.name}"`);
  if (tab === "timeline") await page.locator(planUi.rows).first().waitFor({ timeout: 60_000 }).catch(() => {});
  // The welcome pop-up can appear a few seconds after the plan
  await page.getByText("Welcome to Plans").first().waitFor({ timeout: 8_000 }).catch(() => {});
  await hidePlansWelcome(page);
  await page.waitForTimeout(1_500);
}

/** Org name, people and the sidebar's "Your team is using..." card (display only). */
export async function planTweaks(page: Page, s: Settings) {
  await basicTweaks(page, s);
  await hidePlansWelcome(page);
  // The Rovo button can render after the runner's own pass
  await hideFloatingButtons(page);
}

/** The Plans section of the sidebar (heading, Recent, plans, View all plans). */
export const sidebarPlans = (page: Page) => {
  const nav = page.locator('[data-testid="page-layout.sidebar"]').first();
  return [
    nav.getByText("Plans", { exact: true }).first().locator("xpath=ancestor::*[.//*[name()='svg']][1]"),
    nav.getByText("View all plans", { exact: true }).first(),
  ];
};

/** The plan page under the top bar: header, tabs, toolbar and table. */
export const planMain = (page: Page) => page.locator('[data-testid="page-layout.main"]').first();

/** The plan tabs row (Summary ... Dependencies). */
export const planTabs = (page: Page) =>
  planMain(page).getByRole("link", { name: "Summary", exact: true }).or(planMain(page).getByRole("tab", { name: "Summary" })).first();

export const tabByName = (page: Page, name: string) =>
  planMain(page).getByRole("link", { name, exact: true }).or(planMain(page).getByRole("tab", { name })).first();

/** The scenario selector button next to the plan name. */
export const scenarioButton = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name.replace(/[()]/g, "\\$&")}`) }).first();

/** Checks shared by the plan recipes: plan name, scenario, Unsaved changes with its count, tabs. */
export async function plan79HeaderChecks(page: Page, c: Checks, scenario = PLAN79.initial.name) {
  await c.check(`Plan header: 'Plans', plan name, scenario "${scenario}", Unsaved changes with a count`, async () => {
    const main = await lines(planMain(page));
    const name = main.includes(PLAN79.name);
    const plans = main.includes("Plans");
    const scen = main.includes(scenario);
    const review = (await page.locator(planUi.reviewChanges).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
    return { pass: name && plans && scen && /^Unsaved changes \d+$/.test(review), detail: `Name: ${name}; Plans: ${plans}; scenario: ${scen}; review button: "${review}"` };
  });
  await c.check("Plan tabs: Summary, Timeline, Program, Calendar, Teams, Releases, Dependencies", async () => {
    const main = await lines(planMain(page));
    const missing = ["Summary", "Timeline", "Program", "Calendar", "Teams", "Releases", "Dependencies"].filter((t) => !main.includes(t));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
}

/** Toolbar checks: Search timeline, Filter, saved view switcher, Timeline / List, view settings. */
export async function plan79ToolbarChecks(page: Page, c: Checks, view: string) {
  await c.check(`Toolbar: Search timeline, Filter, view "${view}", Timeline / List, view settings`, async () => {
    const search = await page.locator('[data-testid="searchfield"]').first().isVisible().catch(() => false);
    const filter = await planMain(page).getByRole("button", { name: /^Filter/ }).first().isVisible().catch(() => false);
    const v = (await page.locator(plan5Ui.viewSwitcher).innerText().catch(() => "")).trim();
    const toggles = (await page.locator(planUi.timelineToggle).isVisible().catch(() => false)) && (await page.locator(planUi.listToggle).isVisible().catch(() => false));
    const settings = await page.locator(planUi.viewSettings).isVisible().catch(() => false);
    return {
      pass: search && filter && v.startsWith(view) && toggles && settings,
      detail: `Search: ${search}; Filter: ${filter}; view: "${v}"; toggle: ${toggles}; view settings: ${settings}`,
    };
  });
}

/** The plan row of a work item. */
export const row = (page: Page, key: string) =>
  key in ISSUE_IDS
    ? page.locator(`${planUi.rows}[data-issue="${ISSUE_IDS[key as keyof typeof ISSUE_IDS]}"]`).first()
    : page.locator(planUi.rows).filter({ hasText: new RegExp(`\\b${key}\\b(?!\\d)`) }).first();

/** Dependency lines drawn on the timeline. */
export const dependencyLines = (page: Page) => page.locator(`${plan5Ui.dependencyLine}:visible`);

// ---------------------------------------------------------------------------------------------------------------
// Board 324 (LSS29)

/**
 * Company-managed scrum board set up for batch 5: swimlanes by Assignee (unassigned below), card colors by Priority,
 * card layout extra fields Due date and Start date, active sprint "Sprint 1 (test)" with 5 work items, custom filters
 * Mobile (336), Low priority (337), Highest priority (338). Nothing on it may be changed by a recipe.
 */
export const BOARD324: Board = { key: "LSS29", id: 324, name: "Nebula Software Squad", space: "M0029 - Launch Squad Space" };
export const SPRINT = { id: 5278, name: "Sprint 1 (test)" };
export const CUSTOM_FILTERS = { mobile: 336, low: 337, highest: 338 };

/** Opens board 324 (Active sprints) and waits for its columns. `query` is added to the URL (e.g. customFilter). */
export async function openBoard324(page: Page, s: Settings, query = "") {
  await openPage(page, s, boardPath(BOARD324, query), (p) => columns(p), `Board ${BOARD324.id}`);
  // Cards load after the columns
  await page.locator('[data-testid="platform-board-kit.ui.card.card"]').first().waitFor({ timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(1_500);
}

/** Opens a page of board 324's settings (e.g. "swimlanes", "cardColors") and waits for its heading. */
export async function openBoardSettings(page: Page, s: Settings, section: string, heading: string) {
  await openPage(page, s, boardPath(BOARD324, `/settings/${section}`), (p) => p.getByRole("heading", { name: heading, exact: true }), `Board ${BOARD324.id} settings`);
  await page.getByText("Select method", { exact: true }).first().waitFor({ timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1_000);
}

export const settingsSidebar = (page: Page) => page.locator('[data-testid="page-layout.sidebar"]').first();
export const settingsNavItem = (page: Page, name: string) => settingsSidebar(page).getByText(name, { exact: true }).first();
export const contentArea = (page: Page) => page.locator("main, [role=main]").first();

/** The "Select method" control of a board settings page (its value is the current setting). */
export const methodControl = (page: Page) =>
  contentArea(page).getByText("Select method", { exact: true }).first().locator("xpath=following::*[contains(@class,'-control') or @role='combobox' or self::button][1]");

/** Current value of "Select method", read from the text right after the label. */
export async function methodValue(page: Page) {
  const t = await lines(contentArea(page));
  const i = t.indexOf("Select method");
  return i >= 0 ? t[i + 1] ?? "" : "";
}

/** Checks shared by board settings pages: sidebar "Board settings" with the board name and items, page title. */
export async function boardSettingsChecks(page: Page, c: Checks, selected: string) {
  await c.check(`Board settings sidebar: board name, Details, Columns, Swimlanes, Card colors, Card layout (${selected} selected)`, async () => {
    const nav = await lines(settingsSidebar(page));
    const missing = ["Board settings", BOARD324.name, "Details", "Columns", "Swimlanes", "Card colors", "Card layout"].filter((t) => !nav.includes(t));
    const current = await settingsNavItem(page, selected).evaluate((el) => {
      const a = el.closest("a,[aria-current]");
      return a?.getAttribute("aria-current") === "page" || a?.getAttribute("aria-current") === "true";
    }).catch(() => false);
    return { pass: !missing.length && current, detail: `${missing.length ? `Missing: ${missing.join(", ")}; ` : ""}${selected} selected: ${current}` };
  });
  await c.check("Board settings sidebar: 'Layout' group (Columns, Swimlanes, Card colors, Card layout, Quick filters)", async () => {
    const nav = await lines(settingsSidebar(page));
    const layout = nav.includes("Layout");
    const quick = nav.includes("Quick filters");
    return {
      pass: layout && quick,
      detail: `${layout ? "Layout group present" : "UI change: no 'Layout' group, the items are listed directly"}; ${quick ? "Quick filters present" : nav.includes("Custom filters") ? "UI change: 'Quick filters' is now 'Custom filters'" : "no Quick filters item"}`,
    };
  });
  await c.check(`Breadcrumb 'Spaces / ${BOARD324.space} / ${BOARD324.name}', title 'Settings for ${BOARD324.name}', Back to board`, async () => {
    const t = await lines(contentArea(page));
    const crumbs = t.includes("Spaces") && t.includes(BOARD324.space);
    const title = t.includes(`Settings for ${BOARD324.name}`);
    const back = t.some((l) => /Back to board/.test(l));
    return { pass: crumbs && title && back, detail: `Breadcrumb: ${crumbs}; title: ${title}; Back to board: ${back}` };
  });
}

/** Board cards (active sprint). */
export const cards = (page: Page) => page.locator('[data-testid="platform-board-kit.ui.card.card"]');

/** The test data note used when the active sprint board shows no cards. */
export const NO_CARDS =
  "test data: the active sprint board shows no cards (board data returns 0 work items although Sprint 1 (test) holds 5)";

// ---------------------------------------------------------------------------------------------------------------
// Forms (SYNC)

/** The "Bug report" form in M0080 - SyncUp Platform (SYNC), made from the Bug report template. */
export const FORM = { id: 10100, name: "Bug report", space: "M0080 - SyncUp Platform", builder: "/jira/software/projects/SYNC/form/10100/builder", view: "/jira/software/projects/SYNC/form/10100" };
export const FORM_FIELDS = ["Bug Title", "Bug Overview", "Due Date", "Attachments"];
export const FIELD_PANEL = ["Assignee", "Labels", "Parent", "Sprint", "Start date", "Story point estimate", "Team"];

/** Opens the form builder (opening it changes nothing; it only saves when the form is edited). */
export async function openFormBuilder(page: Page, s: Settings) {
  await openPage(page, s, FORM.builder, (p) => p.getByText("Drag fields to build your custom form", { exact: false }), `Form ${FORM.id} builder`);
  await page.getByText(FORM_FIELDS[0], { exact: true }).first().waitFor({ timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1_500);
}

/** The Fields panel on the right of the builder. */
export const fieldsPanel = (page: Page) =>
  page.getByText("Drag fields to build your custom form", { exact: false }).first().locator("xpath=ancestor::*[.//*[normalize-space(text())='Create new field']][1]");

/** Builder header buttons (lock, share, open/preview, more). */
export const builderButton = (page: Page, name: RegExp) => contentArea(page).getByRole("button", { name }).or(contentArea(page).getByRole("link", { name })).first();

/** Checks shared by the form builder recipes. */
export async function builderChecks(page: Page, c: Checks) {
  await c.check("Forms tab selected, Back button", async () => {
    const back = await contentArea(page).getByRole("link", { name: "Back" }).or(contentArea(page).getByRole("button", { name: "Back" })).first().isVisible().catch(() => false);
    const tab = await selectedTab(page);
    return { pass: back && tab === "Forms", detail: `Back: ${back}; selected tab: "${tab}"` };
  });
  await c.check("Form header: work type Bug, 'All changes saved', title 'Bug report' and its description", async () => {
    const t = await lines(contentArea(page));
    const bug = t.includes("Bug");
    const saved = t.includes("All changes saved");
    const title = t.includes(FORM.name);
    const desc = t.some((l) => l.startsWith("Use this form to request a report of software bugs or defects."));
    return { pass: bug && saved && title && desc, detail: `Bug: ${bug}; All changes saved: ${saved}; title: ${title}; description: ${desc}` };
  });
  await c.check(`Form fields: ${FORM_FIELDS.join(", ")} (with their Jira fields)`, async () => {
    const t = (await lines(contentArea(page))).join("\n");
    const missing = FORM_FIELDS.filter((f) => !t.includes(f));
    const mapped = ["Summary", "Description", "Due date", "Attachment"].filter((f) => !t.includes(f));
    return { pass: !missing.length && !mapped.length, detail: missing.length || mapped.length ? `Missing: ${[...missing, ...mapped].join(", ")}` : "All present" };
  });
  await c.check(`Fields panel: 'Drag fields to build your custom form.', Manage your form fields, ${FIELD_PANEL.join(", ")}, Create new field`, async () => {
    const t = await lines(contentArea(page));
    const missing = [...FIELD_PANEL, "Create new field"].filter((f) => !t.includes(f));
    const manage = t.some((l) => l.includes("Manage your form fields"));
    return { pass: !missing.length && manage, detail: `${missing.length ? `Missing: ${missing.join(", ")}` : "Fields all present"}; Manage your form fields: ${manage}` };
  });
}


// ---------------------------------------------------------------------------------------------------------------
// Outlines for areas that are not single elements

type Rect = { x: number; y: number; width: number; height: number };

/** Like spotlightAreas() (lib/tweaks.ts), but for rectangles in page coordinates (display only). */
export async function spotlightRects(page: Page, rects: Rect[]) {
  await page.evaluate((rects) => {
    const pad = 2;
    const radius = 10;
    const boxes = rects.map((r) => ({ x: r.x - pad, y: r.y - pad, w: r.width + pad * 2, h: r.height + pad * 2 }));
    const round = (b: { x: number; y: number; w: number; h: number }) =>
      `M${b.x + radius},${b.y} h${b.w - 2 * radius} a${radius},${radius} 0 0 1 ${radius},${radius} v${b.h - 2 * radius} ` +
      `a${radius},${radius} 0 0 1 -${radius},${radius} h-${b.w - 2 * radius} a${radius},${radius} 0 0 1 -${radius},-${radius} ` +
      `v-${b.h - 2 * radius} a${radius},${radius} 0 0 1 ${radius},-${radius} Z`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("data-screenshot-tweak", "spotlight");
    svg.setAttribute("style", "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646");
    svg.innerHTML =
      `<path fill-rule="evenodd" fill="rgba(0,0,0,.5)" d="M0,0 H${innerWidth} V${innerHeight} H0 Z ${boxes.map(round).join(" ")}"/>` +
      boxes.map((b) => `<path d="${round(b)}" fill="none" stroke="#FCA700" stroke-width="3"/>`).join("");
    document.body.appendChild(svg);
  }, rects);
}

/** Box of a locator, or an error naming it. */
export async function box(l: import("@playwright/test").Locator, what: string): Promise<Rect> {
  const b = await l.boundingBox();
  if (!b) throw new Error(`${what} is not visible`);
  return b;
}

/**
 * The plan table's three sections (work items, fields, timeline) as rectangles clipped to the window, from the
 * table wrapper's top to the window's bottom edge (less `bottomGap`).
 */
export async function planSections(page: Page, bottomGap = 6) {
  const vp = page.viewportSize() ?? { width: 1280, height: 800 };
  const wrap = await box(page.locator(planUi.table), "Plan table");
  const scope = await box(page.locator("th#plan-table-scope-header"), "Work item column");
  const fields = await box(page.locator("th#plan-table-fields-header"), "Fields column");
  const top = wrap.y + 2;
  const bottom = vp.height - bottomGap;
  const right = Math.min(wrap.x + wrap.width, vp.width) - 6;
  const sec = (x: number, r: number): Rect => ({ x: x + 3, y: top, width: r - x - 6, height: bottom - top });
  return {
    workItems: sec(scope.x, scope.x + scope.width),
    fields: sec(fields.x, fields.x + fields.width),
    timeline: sec(fields.x + fields.width, right),
    all: { x: scope.x + 2, y: top, width: right - scope.x - 2, height: bottom - top },
  };
}

/** Box of an element's text (not the full width of a block element), in page coordinates. */
export async function textBox(l: import("@playwright/test").Locator, what: string): Promise<Rect> {
  const r = await l.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const b = range.getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  }).catch(() => null);
  if (!r || !r.width) throw new Error(`${what} is not visible`);
  return r;
}

/** One rectangle around all the given rectangles, with a margin. */
export function around(rects: Rect[], margin = 12): Rect {
  const x = Math.min(...rects.map((r) => r.x)) - margin;
  const y = Math.min(...rects.map((r) => r.y)) - margin;
  return { x, y, width: Math.max(...rects.map((r) => r.x + r.width)) - x + margin, height: Math.max(...rects.map((r) => r.y + r.height)) - y + margin };
}

/** Board 324 swimlane headers (Group: Assignee) show assignee names with no profile card, so fakeProfileNames()
 *  misses them. Reads the board's assignees in the page and swaps each name that is not already fake for a fake
 *  name, in text and in aria-label/title/alt. Names never leave the page. */
export async function fakeBoardAssignees(page: Page, boardId = BOARD324.id) {
  await page.evaluate(async ([boardId, fake]) => {
    const r = await fetch(`/rest/agile/1.0/board/${boardId}/issue?fields=assignee&maxResults=200`, { headers: { Accept: "application/json" } });
    if (!r.ok) return;
    const issues: { fields: { assignee?: { displayName?: string } } }[] = (await r.json()).issues ?? [];
    const real = Array.from(new Set(issues.map((i) => i.fields.assignee?.displayName ?? "").filter((n) => n && !fake.includes(n))));
    const free = fake.filter((f) => !document.body.innerText.includes(f));
    const names = new Map(real.map((n, i) => [n, (free.length ? free : fake)[i % (free.length || fake.length)]]));
    const swap = (v: string) => { for (const [n, f] of names) v = v.replaceAll(n, f); return v; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue) n.nodeValue = swap(n.nodeValue);
    document.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
      for (const a of ["aria-label", "title", "alt"]) { const v = el.getAttribute(a); if (v) el.setAttribute(a, swap(v)); }
    });
  }, [boardId, FAKE_PEOPLE] as const);
}
