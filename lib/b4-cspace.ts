import { Locator, Page, test } from "@playwright/test";
import { Blocked } from "./recipe";
import { Settings } from "./supabase";
import { closePopups, dimAreas, expandNavGroup, navLink } from "./b3-conf";

// Shared steps for the batch 4 Confluence space and page recipes (AUC-1397, AUC-1401, AUC-1423, AUC-1426,
// AUC-1511, AUC-402, AUC-408, AUC-409, AUC-411). Everything here only opens pages, menus, panels and dialogs:
// nothing is saved, created, shared, exported or published. Most lessons use a "Marketing" space; the recipes use
// the SyncUp course space (the test account is a space admin), and NimbusStack (MPA) where SyncUp has no data.

/** A second team space for "another space" shots and the attachments list (SyncUp has no attachments). */
export const OTHER_SPACE = { key: "MPA", name: "M0012-17 - NimbusStack" };

/**
 * Like openWikiPath() (lib/b3-conf.ts), for pages the site sometimes leaves on the Confluence loading logo: when
 * `ready` has not shown after 75 s the page is loaded again once. Gives the test more time, as two loads can be slow.
 */
export async function openWikiPath(page: Page, s: Settings, path: string, ready: Locator, what: string) {
  test.setTimeout(600_000);
  const url = `${s.test_site}/wiki${path}`;
  const signIn = `https://id.atlassian.com/login?continue=${encodeURIComponent(url)}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    // A load that never starts would otherwise wait until the test times out
    await page.goto(signIn, { waitUntil: "commit", timeout: 60_000 }).catch(() => {});
    await ready.waitFor({ timeout: attempt ? 90_000 : 75_000 }).catch(() => {});
    if (await ready.isVisible().catch(() => false)) break;
    console.log(`${what}: not loaded after attempt ${attempt + 1}, loading again`);
  }
  if (new URL(page.url()).hostname === "id.atlassian.com") throw new Blocked("Session expired: redirected to sign-in");
  if (!(await ready.isVisible().catch(() => false))) {
    const denied = await page.getByText(/don't have (permission|access)|not authorized/i).first().isVisible().catch(() => false);
    if (denied) throw new Blocked(`The test account cannot open ${what}`);
    throw new Error(`${what} did not load`);
  }
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
}

/** Opens a space settings page of any space by path (e.g. "/spaces/SyncUp/bulktools") and waits for its heading. */
export async function openSettingsPath(page: Page, s: Settings, path: string, title: string, group?: string) {
  await openWikiPath(page, s, path, page.locator("h1, h2").filter({ hasText: new RegExp(`^\\s*${title}\\s*$`) }).first(), `"${title}"`);
  await closePopups(page);
  if (group) await expandNavGroup(page, group);
}

/** Visible text labels of the elements, one line each. */
export async function labels(loc: Locator) {
  return (await loc.allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Check result: every wanted label is present (exact match). */
export function allPresent(have: string[], want: string[], what = "Items") {
  const missing = want.filter((w) => !have.includes(w));
  const added = have.filter((h) => !want.includes(h));
  return {
    pass: !missing.length,
    detail: `${what}: ${have.join(", ") || "none"}${missing.length ? `. Missing or renamed: ${missing.join(", ")}` : ""}${added.length ? `. Not in the lesson: ${added.join(", ")}` : ""}`,
  };
}

/** Marks the smallest element that contains all the given locators, so it can be outlined. Returns it. */
export async function markCommonBox(page: Page, parts: Locator[], name: string) {
  const handles = [];
  for (const p of parts) handles.push(await p.elementHandle());
  await page.evaluate(
    ([els, name]) => {
      const list = (els as Element[]).filter(Boolean);
      let box: Element | null = list[0];
      while (box && !list.every((e) => box!.contains(e))) box = box.parentElement;
      box?.setAttribute("data-screenshot-area", name as string);
    },
    [handles, name] as const,
  );
  return page.locator(`[data-screenshot-area="${name}"]`).first();
}

/**
 * Dims the page except `holes` (kept bright, no outline) and draws the lesson's orange outline around `outlined`
 * (also bright). For menus where the lesson outlines only one item.
 */
export async function dimWithOutline(page: Page, holes: Locator[], outlined: Locator[]) {
  // dimAreas() outlines every area: draw them all, then drop the outlines of the holes (drawn first, in order)
  await dimAreas(page, [...holes, ...outlined]);
  await page.evaluate((n) => {
    const outlines = Array.from(document.querySelectorAll('div[data-screenshot-tweak="spotlight"]'));
    outlines.slice(0, n).forEach((d) => d.remove());
  }, holes.length);
}

/**
 * Lesson-style callout: a white pill with an orange border and a label, joined by orange lines to a dot on each
 * target (as in the labelled graphic of AUC-402 #6). `at` is the pill's left/top in the window.
 */
export async function callout(page: Page, targets: Locator[], text: string, at: { x: number; y: number }) {
  const dots = [];
  for (const t of targets) {
    const b = await t.boundingBox();
    if (b) dots.push({ x: b.x + b.width - 14, y: b.y + b.height / 2 });
  }
  await page.evaluate(
    ([dots, text, at]) => {
      const orange = "#FCA700";
      const add = (css: string, html = "") => {
        const d = document.createElement("div");
        d.setAttribute("data-screenshot-tweak", "callout");
        d.style.cssText = `position:fixed;pointer-events:none;z-index:2147483647;${css}`;
        d.innerHTML = html;
        document.body.appendChild(d);
        return d;
      };
      const pill = add(
        `left:${at.x}px;top:${at.y}px;padding:6px 16px;background:#fff;border:3px solid ${orange};border-radius:20px;` +
          "font:600 16px/20px -apple-system,'Segoe UI',sans-serif;color:#000;white-space:nowrap",
        text,
      );
      const midY = at.y + pill.getBoundingClientRect().height / 2;
      for (const d of dots) {
        add(`left:${d.x}px;top:${midY - 1.5}px;width:${Math.max(0, at.x - d.x)}px;height:3px;background:${orange}`);
        if (Math.abs(d.y - midY) > 2) add(`left:${d.x - 1.5}px;top:${Math.min(d.y, midY)}px;width:3px;height:${Math.abs(d.y - midY)}px;background:${orange}`);
        add(`left:${d.x - 6}px;top:${d.y - 6}px;width:12px;height:12px;border-radius:50%;background:${orange};box-shadow:0 0 0 2px #fff`);
      }
      // Keep the pill above its lines
      document.body.appendChild(pill);
    },
    [dots, text, at] as const,
  );
}

/** A space settings sidebar link is the current page. */
export async function navSelected(page: Page, name: string) {
  const cur = await navLink(page, name).getAttribute("aria-current").catch(() => null);
  return { pass: cur === "page", detail: cur === "page" ? `${name} selected` : `${name} link aria-current: ${cur}` };
}

// ---------- Space home and page tree (AUC-402) ----------

/** The space name row at the top of the space part of the sidebar. */
export const spaceNameRow = (page: Page) => page.locator('[data-testid="app-navigation-space-container"] [data-testid="hover-preloader"]').first();

/** A page tree link of the sidebar by its exact title. */
export const treeLink = (page: Page, title: string) =>
  page.locator("#side-navigation a").filter({ hasText: new RegExp(`^\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`) }).first();

/** Opens a space home (overview) of any space and waits for its title and the space sidebar. */
export async function openSpaceHomeOf(page: Page, s: Settings, key: string) {
  await openWikiPath(page, s, `/spaces/${key}/overview`, page.locator('[data-testid="title-text"], h1').first(), `the ${key} space home`);
  await spaceNameRow(page).waitFor({ timeout: 30_000 }).catch(() => {});
  await closePopups(page);
}

/** Hides the page comment / details buttons on the right and the floating Rovo button (not in the lessons). */
export async function hideSideButtons(page: Page) {
  await page.locator('[data-testid="object-sidebar-container"], [data-testid="platform-ai-button"]').evaluateAll((els) =>
    els.forEach((el) => ((el as HTMLElement).style.visibility = "hidden")),
  );
}

/** A page of the test site (default: the SyncUp "Engineering onboarding guide"), ready once its title shows. */
export async function openPageOf(page: Page, s: Settings, p: { space: string; id: string } = { space: "SyncUp", id: "2097247" }) {
  await openWikiPath(page, s, `/spaces/${p.space}/pages/${p.id}`, page.locator('[data-testid="title-text"]').first(), `page ${p.id}`);
  await closePopups(page);
}

// ---------- Create Jira work items from a page selection (AUC-1397) ----------

/** The Create Jira work item(s) panel on the right (marked by openCreateJiraFromSelection). */
export const jiraPanel = (page: Page) => page.locator('[data-screenshot-area="jira-panel"]').first();
/** The panel's title. */
export const jiraPanelTitle = (page: Page) => page.getByRole("heading", { name: /Create Jira work items?/ }).last();
/** The work item form inside the panel: an embedded Jira create form (an iframe). */
export const jiraForm = (page: Page) => page.frameLocator('iframe[title*="Global Issue Create"]').first();

/** Marks the panel: the title's closest ancestor that also holds the embedded form. Run again after re-renders. */
export async function markJiraPanel(page: Page) {
  await jiraPanelTitle(page).evaluate((h) => {
    let el: HTMLElement | null = h as HTMLElement;
    while (el && !el.querySelector("iframe")) el = el.parentElement;
    el?.setAttribute("data-screenshot-area", "jira-panel");
  });
}

/**
 * Selects content of the page in view mode (a drag, nothing typed), opens the selection toolbar's More (...) menu
 * and picks "Create Jira work item". This only opens the panel: nothing is created until its Create button.
 */
export async function openCreateJiraFromSelection(page: Page, target: Locator) {
  const t0 = Date.now();
  const log = (m: string) => console.log(`jira panel: ${m} after ${Math.round((Date.now() - t0) / 1000)} s`);
  await target.scrollIntoViewIfNeeded({ timeout: 30_000 }).catch(() => {});
  const b = await target.boundingBox({ timeout: 30_000 });
  log("selection target found");
  if (!b) throw new Error("Nothing to select on the page");
  await page.mouse.move(b.x + 3, b.y + 6);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 3, b.y + b.height - 6, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(2_500);
  // The More (...) button right after Comment on the selection toolbar
  const comment = page.locator('button:has-text("Comment")').last();
  await comment.waitFor({ timeout: 15_000 });
  const cb = (await comment.boundingBox())!;
  await page.mouse.click(cb.x + cb.width + 22, cb.y + cb.height / 2);
  const item = page.getByRole("menuitem", { name: /Create Jira work item/ }).first();
  await item.waitFor({ timeout: 10_000 });
  log("menu item shown");
  await item.click();
  await jiraPanelTitle(page).waitFor({ timeout: 30_000 });
  log("panel title shown");
  await markJiraPanel(page);
  // The embedded form loads and Rovo drafts the summary: let it finish
  await page.waitForTimeout(12_000);
  log("waited for the form");
}
