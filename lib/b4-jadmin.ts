import { Locator, Page, test } from "@playwright/test";
import { Blocked, Checks } from "./recipe";
import { Settings } from "./supabase";
import { openSignedIn } from "./jira";
import { closeTours } from "./b2-jira";

// Helpers for the batch 4 "jadmin" recipes (AUC-13028, AUC-1354, AUC-1697, AUC-1797, AUC-388, AUC-550, AUC-603,
// AUC-13457, AUC-1391, AUC-656, AUC-720, AUC-728). Read only: pages, menus and dialogs are opened, nothing is saved.

/** The visible dialog whose text contains `text` (Atlassian modals use role=dialog; some classic ones don't). */
export const dialogWith = (page: Page, text: string | RegExp) =>
  page.locator('[role="dialog"]:visible, section[role="dialog"]:visible, .aui-dialog2:visible, .jira-dialog:visible').filter({ hasText: text }).last();

/** Text of a locator, with lines holding an "@" dropped (never report an email). */
export const safeText = async (l: Locator) =>
  ((await l.innerText({ timeout: 5_000 }).catch(() => "")) ?? "").split("\n").filter((t) => !t.includes("@")).join("\n");

/** Which of `want` are missing from `have` (exact line match, case sensitive). */
export const missingLines = (have: string, want: string[]) => {
  const lines = have.split("\n").map((t) => t.trim());
  return want.filter((w) => !lines.includes(w));
};

/** Check: every text is a line of `scope`'s text; the detail lists what is missing. */
export async function checkLines(c: Checks, name: string, scope: Locator, want: string[]) {
  await c.check(name, async () => {
    const t = await safeText(scope);
    if (!t) return { pass: false, detail: "Not visible" };
    const missing = missingLines(t, want);
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
}

/** The test site can take minutes to load busy pages: give the whole test more time than the default 2 minutes. */
export const slow = () => test.setTimeout(600_000);

/** Opens a page through sign-in and waits for `ready`; a permission or not-found page is reported as blocked. */
export async function openAndWait(page: Page, s: Settings, path: string, ready: Locator, what: string, timeout = 240_000) {
  slow();
  await openSignedIn(page, s, path);
  await ready.first().waitFor({ timeout }).catch(() => {});
  if (!(await ready.first().isVisible().catch(() => false))) {
    const denied = await page.getByText(/don't have (access|permission)|isn't available|can't find|doesn't exist/i).first().isVisible().catch(() => false);
    if (denied) throw new Blocked(`Test data: the test account cannot open ${what}`);
    throw new Error(`${what} did not load`);
  }
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(1_500);
  await closeTours(page);
}

// ---- Space Reports page (AUC-1354, AUC-720) ----

/** The Agile report cards of a software board's Reports page, in lesson order. */
export const AGILE_REPORTS = ["Burndown Chart", "Burnup Chart", "Sprint Report", "Velocity Chart", "Cumulative Flow Diagram", "Version Report"];
export const reportTitle = (page: Page, name: string) => moreReportsDialog(page).getByText(name, { exact: true }).first();
export const moreReportsButton = (page: Page) => page.getByRole("button", { name: "More reports", exact: true }).first();
export const moreReportsDialog = (page: Page) => dialogWith(page, "More reports");

/**
 * Opens a board's Reports tab and its "More reports" dialog, which since late 2026 holds the Agile report cards the
 * lessons show on the Reports page itself (the tab now opens a reports overview with gadgets).
 */
export async function openAgileReports(page: Page, s: Settings, key: string, boardId: number) {
  await openAndWait(page, s, `/jira/software/c/projects/${key}/boards/${boardId}/reports`, moreReportsButton(page), `Reports of board ${boardId}`);
  await moreReportsButton(page).click();
  await reportTitle(page, "Burndown Chart").waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_500);
}

/**
 * The reports overview behind the dialog shows people (gadget legends, assignees) as plain text: cover it with a
 * blank panel below the space tabs (display only; the dialog's dimmed backdrop stays on top).
 */
export async function blankReportsOverview(page: Page) {
  await page.evaluate(() => {
    const main = document.querySelector<HTMLElement>("main, [role=main]");
    const tabs = document.querySelector<HTMLElement>('nav[aria-label="Space navigation"], [data-testid="horizontal-nav.ui.content.horizontal-nav"]');
    if (!main) return;
    const m = main.getBoundingClientRect();
    const top = tabs ? tabs.getBoundingClientRect().bottom + 1 : m.top + 110;
    const d = document.createElement("div");
    d.setAttribute("data-screenshot-tweak", "blank-overview");
    d.style.cssText = `position:fixed;left:${m.left}px;top:${top}px;width:${m.width}px;height:${innerHeight - top}px;background:#fff;z-index:1`;
    document.body.appendChild(d);
  });
}

/** Checks shared by the Agile reports recipes. */
export async function agileReportsChecks(page: Page, c: Checks) {
  await c.check("Reports tab selected", async () => {
    const sel = await page.locator('[data-testid^="navigation-kit-ui-tab.ui"][aria-current="page"], [data-testid="navigation-kit-ui-tab.ui.link-tab.non-interactive-tab"]').first().innerText().catch(() => "");
    return { pass: sel.trim() === "Reports", detail: `Selected tab: "${sel.trim()}"` };
  });
  await c.check("Agile report cards shown on the Reports page", async () => {
    const onPage = await moreReportsButton(page).isVisible().catch(() => false);
    return { pass: !onPage, detail: onPage ? "UI change: the Reports tab opens an overview; the Agile cards are in the 'More reports' dialog" : "On the page" };
  });
  await checkLines(c, "'Agile' heading", moreReportsDialog(page), ["Agile"]);
  await c.check(`Agile cards: ${AGILE_REPORTS.join(", ")}`, async () => {
    const missing: string[] = [];
    for (const r of AGILE_REPORTS) if (!(await reportTitle(page, r).isVisible().catch(() => false))) missing.push(r);
    return { pass: !missing.length, detail: missing.length ? `Missing or below the fold: ${missing.join(", ")}` : "All present" };
  });
  await c.check("Card descriptions (Burndown, Burnup, Sprint Report)", async () => {
    const t = await safeText(moreReportsDialog(page));
    const want = ["Track the total work remaining", "Track the total scope independently", "Understand the work completed or pushed back"];
    const missing = want.filter((w) => !t.includes(w));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join("; ")}` : "All present" };
  });
}

// ---- Workflow diagrams of Space settings > Workflows (AUC-550) ----

/** The diagram dialog opened from a workflow's "View as ... diagram" link. */
export const diagramDialog = (page: Page, title: string) => dialogWith(page, title);

/**
 * Opens Space settings > Workflows of a company-managed space and the diagram of one workflow (the "diagram" link of
 * its row). Read only: Add workflow, Switch scheme, Edit and Remove workflow are not clicked.
 */
export async function openWorkflowDiagram(page: Page, s: Settings, key: string, workflow: string, rowName = workflow) {
  // The workflow's row: its bold name is followed by "(View as text / diagram)"
  const row = page.locator("tr").filter({ hasText: rowName }).filter({ hasText: "diagram" }).first();
  await openAndWait(page, s, `/plugins/servlet/project-config/${key}/workflows`, row, `Workflows of space ${key}`, 360_000);
  await row.getByText("diagram", { exact: true }).first().click();
  const dlg = diagramDialog(page, workflow);
  await dlg.waitFor({ timeout: 60_000 });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(3_000);
  return dlg;
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A status box (or the START node) of a workflow diagram; names are compared ignoring case (the diagram shows capitals). */
export const diagramNode = (dlg: Locator, name: string) => dlg.getByText(new RegExp(`^\\s*${esc(name)}\\s*$`, "i")).first();

/** Check: the diagram shows exactly these statuses (any order, ignoring case), plus the START node. */
export async function checkDiagramStatuses(c: Checks, dlg: Locator, statuses: string[]) {
  await c.check(`Diagram: START and statuses ${statuses.join(", ")}`, async () => {
    const missing: string[] = [];
    for (const n of ["Start", ...statuses]) if (!(await diagramNode(dlg, n).isVisible().catch(() => false))) missing.push(n);
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
}

/** Check: the diagram dialog's title, the zoom slider and the Close button. */
export async function checkDiagramFrame(c: Checks, page: Page, dlg: Locator, title: string) {
  await c.check(`Dialog titled '${title}' with Close (X), zoom slider and Close button`, async () => {
    const t = await safeText(dlg);
    const hasTitle = t.split("\n").some((l) => l.trim() === title);
    const close = await dlg.getByRole("button", { name: /^Close/ }).count();
    const zoom = await dlg.locator('input[type="range"], [role="slider"]').count();
    return { pass: hasTitle && close >= 1 && zoom >= 1, detail: `Title: ${hasTitle}; close buttons: ${close}; zoom slider: ${zoom > 0}` };
  });
}

/**
 * Marks the popup (menu, dropdown) that holds `inside`: the first ancestor at least `minHeight` px tall, or one with a
 * popup role. Returns a locator for it (data-screenshot-area="<name>"), for outlines and scoped checks.
 */
export async function markPopup(page: Page, inside: Locator, name: string, minHeight = 200) {
  await inside.first().evaluate(
    (el, [name, minHeight]) => {
      let p: HTMLElement | null = el as HTMLElement;
      while (p && p !== document.body) {
        const role = p.getAttribute("role");
        if (role === "dialog" || role === "menu" || p.getBoundingClientRect().height >= (minHeight as number)) break;
        p = p.parentElement;
      }
      (p ?? (el as HTMLElement)).setAttribute("data-screenshot-area", name as string);
    },
    [name, minHeight] as const,
  );
  return page.locator(`[data-screenshot-area="${name}"]`).first();
}

/** Visible first lines of the items (links, buttons, menu items) inside `scope`. */
export async function itemLabels(scope: Locator) {
  const t = await scope.locator('a:visible, button:visible, [role="menuitem"]:visible, [role="option"]:visible').allInnerTexts();
  return t.map((x) => x.split("\n")[0].trim()).filter((x) => x && !x.includes("@") && !/^Reorder menu item$/.test(x));
}

/**
 * The drawn box around a diagram status (the label's nearest ancestor with a border or background, a little wider
 * than the label), marked by a placeholder so it can be outlined: data-screenshot-area="status-<i>". Returns their locators.
 */
export async function diagramBoxes(page: Page, dlg: Locator, names: string[]) {
  const out: Locator[] = [];
  for (const [i, n] of names.entries()) {
    await diagramNode(dlg, n).evaluate((el, tag) => {
      const label = el.getBoundingClientRect();
      let p: HTMLElement | null = el as HTMLElement;
      for (let k = 0; k < 6 && p; k++, p = p.parentElement) {
        const st = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        const drawn = (st.borderTopWidth !== "0px" && st.borderTopStyle !== "none") || !/rgba\(0, 0, 0, 0\)|transparent/.test(st.backgroundColor);
        if (drawn && r.width >= label.width + 8 && r.width < 400) break;
      }
      // The diagram re-renders its nodes: mark the box with an invisible fixed placeholder of the same size instead
      const r = (p ?? (el as HTMLElement)).getBoundingClientRect();
      document.querySelectorAll(`[data-screenshot-area="${tag}"]`).forEach((x) => x.remove());
      const d = document.createElement("div");
      d.setAttribute("data-screenshot-area", tag);
      d.setAttribute("data-screenshot-tweak", "placeholder");
      d.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none`;
      document.body.appendChild(d);
    }, `status-${i}`);
    out.push(page.locator(`[data-screenshot-area="status-${i}"]`).first());
  }
  return out;
}

// ---- Atlassian Home (Rovo Home) and the Projects directory (AUC-13457, AUC-1391) ----

/** Opens Atlassian Home (now "Rovo Home") of the test account's organization through sign-in; returns its base URL. */
export async function openHome(page: Page) {
  slow();
  await page.goto(`https://id.atlassian.com/login?continue=${encodeURIComponent("https://home.atlassian.com/")}`, { waitUntil: "commit" });
  await page.waitForURL((u) => u.hostname === "home.atlassian.com" && /\/o\//.test(u.pathname), { timeout: 120_000, waitUntil: "commit" }).catch(() => {});
  if (new URL(page.url()).hostname !== "home.atlassian.com") throw new Blocked("Session expired: stopped at Atlassian sign-in");
  await homeNav(page).getByText("For you", { exact: true }).first().waitFor({ timeout: 180_000 });
  // The page body fills in after the sidebar (prompt box, "Your work" list)
  await page.locator("main, [role=main]").first().getByText(/Your work|Ask anything/).first().waitFor({ timeout: 120_000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(3_000);
  await closeTours(page);
  const u = new URL(page.url());
  return `${u.origin}${u.pathname.replace(/\/$/, "")}`;
}

/** The Home sidebar. */
export const homeNav = (page: Page) => page.locator('nav, [data-testid*="sidebar"], [data-testid*="side-nav"]').filter({ hasText: "For you" }).first();

/** Opens the Projects directory of Atlassian Home. The test account may have no access to Projects: then blocked. */
export async function openProjectsDirectory(page: Page) {
  const base = await openHome(page);
  await page.goto(`${base}/projects${new URL(page.url()).search}`, { waitUntil: "commit" });
  await page.waitForURL((u) => /\/projects/.test(u.pathname) || u.hostname === "id.atlassian.com", { timeout: 120_000, waitUntil: "commit" }).catch(() => {});
  await page.waitForTimeout(3_000);
  if (/join\/user-access|request-access/.test(page.url()) || new URL(page.url()).hostname === "id.atlassian.com")
    throw new Blocked("Test data: the test account has no access to Projects in Atlassian Home (it is sent to the request-access page)");
  await page.getByRole("heading", { name: "Projects" }).first().waitFor({ timeout: 120_000 });
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
}
