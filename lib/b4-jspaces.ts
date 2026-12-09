import { Locator, Page, test } from "@playwright/test";
import { Blocked, Checks } from "./recipe";
import { Settings } from "./supabase";
import { openSignedIn } from "./jira";
import { closeTours } from "./b2-jira";

// Helpers for the batch 4 "jspaces" recipes: Jira spaces (work types and fields in space settings, forms, space menus,
// boards, reports, space templates). Everything here only opens pages, menus and dialogs; nothing is saved.

/** Spaces used by this group on the test site (Dec 2026). */
export const EO = { key: "EO", id: 10022, name: "Employee Onboarding" }; // team-managed business space
export const SYNC = { key: "SYNC", name: "M0080 - SyncUp Platform", board: 368 }; // team-managed software space
export const PLAT = { key: "PLAT", name: "Platform Development", board: 1 }; // company-managed software (scrum)
export const MOBL = { key: "MOBL", name: "Mobile Dev", board: 2, boardName: "MOBL Cowboys" }; // company-managed software
export const MC = { key: "MC", name: "Marketing Content" }; // company-managed business space
export const HR = { key: "HR", name: "Human Resources" }; // service space
export const EO_BOARD = "/jira/core/projects/EO/board";

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Opens a site page signed in and waits for `ready` (settings pages are slow on the test site), then for the network
 * to settle, and closes feature tours. A denied or missing page is reported as blocked (test data or access).
 */
export async function openAndWait(page: Page, s: Settings, path: string, ready: (p: Page) => Locator, what: string) {
  // Never lowers a longer limit set by the recipe (e.g. for two page loads)
  test.setTimeout(Math.max(test.info().timeout, 300_000));
  await openSignedIn(page, s, path);
  try {
    await ready(page).first().waitFor({ timeout: 150_000 });
  } catch {
    const denied = await page.getByText(/don.t have (access|permission)|can.t find|isn.t available|page not found/i).first().isVisible().catch(() => false);
    if (denied) throw new Blocked(`Test data or access: ${what} is not available to the test account`);
    throw new Error(`${what} did not load`);
  }
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
  await closeTours(page);
  page.setDefaultTimeout(15_000);
}

/** Visible text of a locator as trimmed lines, lines with an "@" dropped (never report an email). */
export async function lines(l: Locator) {
  const t = await l.first().innerText({ timeout: 5_000 }).catch(() => "");
  return t.split("\n").map((x) => x.trim()).filter((x) => x && !x.includes("@"));
}

/** Check that each text appears (as a whole line, or anywhere with `loose`) in the scope. */
export async function checkLines(c: Checks, name: string, scope: Locator, want: string[], why = "", loose = false) {
  await c.check(name, async () => {
    const have = await lines(scope);
    const joined = have.join("\n");
    const missing = want.filter((w) => (loose ? !joined.includes(w) : !have.includes(w)));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}${why ? ` (${why})` : ""}` : "All present" };
  });
}

/** A visible element whose own text is exactly `text` (buttons, labels, headings). */
export const exactText = (scope: Page | Locator, text: string) =>
  scope.locator("*:visible").filter({ hasText: new RegExp(`^\\s*${esc(text)}\\s*$`) }).last();

/** The space settings sidebar. */
export const settingsNav = (page: Page) => page.locator('[data-testid="page-layout.sidebar"]').first();

/** The main area (outside the sidebars). */
export const main = (page: Page) => page.locator("main, [role=main]").first();

/** The open dropdown menu: the outermost menu around the first visible menu item. */
export const openMenu = (page: Page) =>
  page.locator('[role="menuitem"]:visible').first().locator("xpath=ancestor::*[@role='menu'][last()]");

/** Texts of the visible menu items (first line only). */
export async function visibleMenuItems(page: Page) {
  const t = await page.locator('[role="menuitem"]:visible, [role="menuitemcheckbox"]:visible').allInnerTexts();
  return t.map((x) => x.split("\n")[0].trim()).filter((x) => x && !x.includes("@"));
}

// ---------------------------------------------------------------------------------------------------------------
// Work item dialog over the Employee Onboarding board (AUC-13154 #1, AUC-13858 #1 and #2)

/** The work item dialog (modal) opened from a board. */
export const itemModal = (page: Page) =>
  page.locator('[role="dialog"]').filter({ has: page.locator(':is([data-testid="issue.views.issue-base.foundation.summary.heading"], [data-testid="work.item.summary.heading"])') }).first();
/** Checks shared by the work item dialog recipes: breadcrumb, title, sections, status and the Details panel. */
export async function itemModalChecks(page: Page, c: Checks, key: string, summary: string, parent: string) {
  const modal = itemModal(page);
  await c.check(`Breadcrumb '${parent} / ${key}'`, async () => {
    const t = (await lines(modal)).slice(0, 6).join(" ");
    const ok = t.includes(parent) && t.includes(key);
    return { pass: ok, detail: ok ? "Present" : `Top of the dialog: ${t.slice(0, 100)}` };
  });
  await c.check(`Title '${summary}'`, async () => {
    const t = (await modal.locator(':is([data-testid="issue.views.issue-base.foundation.summary.heading"], [data-testid="work.item.summary.heading"])').first().innerText().catch(() => "")).trim();
    return { pass: t === summary, detail: `Title: "${t.slice(0, 80)}"` };
  });
  await c.check("Sections Description, Linked work items, Agents", async () => {
    // Section titles (some are headings, some are collapsible buttons): match whole lines
    const heads = await lines(modal);
    // "Agents" is also a button label in the header now, so the renamed section is checked by its new name
    const missing = ["Description", "Linked work items", "Agents"].filter((h) => !heads.includes(h) || (h === "Agents" && heads.includes("Agent sessions")));
    const renamed = missing.includes("Agents") && heads.includes("Agent sessions") ? " (UI change: the 'Agents' section is now 'Agent sessions')" : "";
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}${renamed}` : "All present" };
  });
  await c.check("Description has text", async () => {
    const empty = await modal.getByText("Add a description...").first().isVisible().catch(() => false);
    return { pass: !empty, detail: empty ? "Test data: the description is empty (lesson shows a paragraph)" : "Present" };
  });
  await c.check("Linked work items table: Relationship, Work, Priority, Assignee", async () => {
    const have = await lines(modal);
    const missing = ["Relationship", "Work"].filter((w) => !have.includes(w));
    const none = have.includes("Add linked work item");
    return {
      pass: !missing.length,
      detail: !missing.length ? "Present" : none ? "Test data: the item has no linked work items (lesson shows three)"
        : "UI change: linked work items are a list grouped by link type (e.g. 'blocks'), not a table with column headers",
    };
  });
  await c.check("Status button (lesson: In Progress)", async () => {
    const t = (await modal.locator('[data-testid="issue-field-status.ui.status-view.status-button.status-button"], button[data-testid^="issue.fields.status.common.ui.status-lozenge."]').first().innerText().catch(() => "")).trim();
    return { pass: t === "In Progress", detail: t ? `Status: "${t}"${t !== "In Progress" ? " (test data: the item's status differs from the lesson)" : ""}` : "No status button" };
  });
  await c.check("Details and Automation tabs", async () => {
    const tabs = (await modal.getByRole("tab").allInnerTexts()).map((t) => t.trim().split("\n")[0]);
    const ok = tabs.includes("Details") && tabs.includes("Automation");
    const sections = (await lines(modal)).filter((l) => l === "Details" || l === "Automation");
    return { pass: ok, detail: ok ? "Present" : sections.length ? "UI change: Details and Automation are collapsible sections, not tabs" : "Missing" };
  });
  await checkLines(c, "Details fields: Assignee, Reporter, Labels, Category, Due date, Start date, Priority", modal,
    ["Assignee", "Reporter", "Labels", "Category", "Due date", "Start date", "Priority"]);
}

/**
 * Hides the left sidebar as if collapsed (display only; the real toggle is a saved preference, so it is not clicked).
 * The page layout keeps the sidebar's width in a CSS variable; setting it to 0 lets the main area fill the window.
 */
export async function hideSidebar(page: Page) {
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.setAttribute("data-screenshot-tweak", "sidebar");
    style.textContent =
      '[data-testid="page-layout.sidebar"], [data-testid="side-nav-view"] { display: none !important; } ' +
      ":root, body { --leftSidebarWidth: 0px !important; --n_sNvlw: 0px !important; }";
    document.head.appendChild(style);
  });
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------------------------------------------
// Space actions menu ("..." next to the space name, or next to a space in the sidebar)

/** The open space actions menu: the popup holding Archive space, Space settings and the space type footer. */
export const spaceMenu = (page: Page) =>
  page.getByText("Archive space", { exact: true }).first()
    .locator("xpath=ancestor::*[.//*[normalize-space(text())='Space settings']][.//*[contains(text(),'managed')]][1]");

/** The menu's item labels (its items are buttons in a list, not menu items), footer excluded. */
export async function spaceMenuItems(page: Page) {
  const items = await spaceMenu(page).locator("li button, li a, [role=menuitem]").allInnerTexts();
  return items.map((t) => t.split("\n")[0].trim()).filter((t) => t && !t.includes("@"));
}

/** Compares the space menu with the lesson's items; extra items are reported as a UI change, not a failure. */
export async function checkSpaceMenu(c: Checks, page: Page, footer: [string, string]) {
  const want = ["Add to starred", "Add people", "Save as template", "Set space background", "Space settings", "Archive space", "Delete space"];
  await c.check(`Menu items: ${want.join(", ")}`, async () => {
    const items = await spaceMenuItems(page);
    const missing = want.filter((w) => !items.some((i) => i === w || (w === "Add to starred" && i === "Remove from starred")));
    const extra = items.filter((i) => !want.includes(i) && i !== "Remove from starred" && !/managed$|space$/.test(i));
    return {
      pass: !missing.length,
      detail: `${missing.length ? `Missing: ${missing.join(", ")}` : "All present"}${extra.length ? `; new items (UI change): ${extra.join(", ")}` : ""}`,
    };
  });
  await c.check(`Menu footer '${footer[0]}, ${footer[1]}'`, async () => {
    const t = (await lines(spaceMenu(page))).join(" | ");
    const ok = t.includes(footer[0]) && t.includes(footer[1]);
    return { pass: ok, detail: ok ? "Present" : `Menu ends: ${t.slice(-80)}` };
  });
}

/** Moves a popup up (display only) so its bottom edge is inside the window, as in the lesson image. */
export async function fitInWindow(l: Locator, margin = 8) {
  await l.first().evaluate((el, margin) => {
    // Move the popup's outermost positioned box (moving an inner box would clip its top inside the popup)
    let box = el as HTMLElement;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const pos = getComputedStyle(a).position;
      if (pos === "fixed" || pos === "absolute") box = a;
    }
    const r = (el as HTMLElement).getBoundingClientRect();
    const over = r.bottom - (window.innerHeight - margin);
    // Popups are placed with a transform already: add the lift to it
    const placed = getComputedStyle(box).transform;
    if (over > 0) box.style.transform = `${placed === "none" ? "" : placed} translateY(-${Math.min(over, r.top - margin)}px)`;
  }, margin);
  await l.first().page().waitForTimeout(300);
}

/** Marks space (project) icons so anonymize() and fakeBoardAvatars() leave them alone: they are not people. */
export async function keepSpaceIcons(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
      const src = img.getAttribute("src") ?? "";
      if (/projectavatar|avatarType=project|\/type\/project\/|project\/avatar|avatar\/project/i.test(src)) {
        const span = document.createElement("span");
        span.setAttribute("data-screenshot-keep", "space-icon");
        span.style.display = "contents";
        img.replaceWith(span);
        span.appendChild(img);
      }
    });
  });
}

/** Opens a work item in the dialog over a board and waits for its title (the test site can take minutes). */
export async function openItemOverBoard(page: Page, s: Settings, boardPath: string, key: string, summary: string) {
  test.setTimeout(360_000);
  await openSignedIn(page, s, `${boardPath}?selectedIssue=${key}`);
  const heading = page.locator(':is([data-testid="issue.views.issue-base.foundation.summary.heading"], [data-testid="work.item.summary.heading"]):visible').first();
  try {
    await heading.waitFor({ timeout: 180_000 });
  } catch {
    if (await page.getByText(/can.t find|isn.t available|don.t have permission/i).first().isVisible().catch(() => false))
      throw new Blocked(`Test data: the test account cannot open work item ${key}`);
    throw new Error(`Work item ${key} did not open over the board`);
  }
  const title = (await heading.innerText()).trim();
  if (title !== summary) throw new Blocked(`Test data: ${key} is now "${title.slice(0, 60)}", expected "${summary}"`);
  await page.locator('[data-testid="issue.watchers.action-button.root"]').first().waitFor({ timeout: 60_000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
  page.setDefaultTimeout(15_000);
}
