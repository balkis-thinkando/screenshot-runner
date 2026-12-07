import { Locator, Page, test } from "@playwright/test";
import { Blocked } from "./recipe";
import { Settings } from "./supabase";
import { adminNav } from "./confluence";

// Shared steps for the batch 4 Confluence administration and Rovo recipes (AUC-1430, AUC-1431, AUC-1496,
// AUC-1512, AUC-1708, AUC-1748, AUC-1749, AUC-339, AUC-497, AUC-498). Everything here only opens pages,
// menus and dialogs: nothing is saved, created or changed on the site.

/** A Confluence administration page link in the admin sidebar, by its data-testid (e.g. "pluginUsage"). */
export const adminLink = (page: Page, testId: string) => page.locator(`${adminNav} a[data-testid="${testId}"]`).first();

/**
 * Opens a page of the test site (path under the site, e.g. "/wiki/admin/macro-usage") through Atlassian sign-in and
 * waits for `ready`. Confluence administration pages sometimes stay on the loading logo for minutes; a reload fixes
 * it, so the page is reloaded up to twice.
 */
export async function openSitePath(page: Page, s: Settings, path: string, ready: Locator, what: string) {
  slowTest();
  await page.goto(`https://id.atlassian.com/login?continue=${encodeURIComponent(s.test_site + path)}`, { waitUntil: "commit" });
  let ok = false;
  for (let i = 0; i < 3 && !ok; i++) {
    ok = await ready.waitFor({ timeout: 45_000 }).then(() => true, () => false);
    if (new URL(page.url()).hostname === "id.atlassian.com") throw new Blocked("Session expired: redirected to sign-in");
    if (!ok) {
      const denied = await page.getByText(/don't have (permission|access)|not authorized/i).first().isVisible().catch(() => false);
      if (denied) throw new Blocked(`The test account cannot open ${what}`);
      if (i < 2) await page.goto(s.test_site + path, { waitUntil: "commit", timeout: 30_000 }).catch(() => {});
    }
  }
  if (!ok) throw new Error(`${what} did not load`);
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
  await closeDialogs(page);
}

/** These pages can take minutes to load: give the test 8 minutes instead of 2. */
export function slowTest() {
  try {
    test.info().setTimeout(480_000);
  } catch {
    // not inside a test (probe scripts)
  }
}

/** Closes pop-ups that opened on their own (tours, "what's new"); hiding them can leave the page dimmed. */
export async function closeDialogs(page: Page) {
  const popup = page.locator('[role="dialog"]');
  if (await popup.first().isVisible().catch(() => false)) {
    await page.keyboard.press("Escape");
    await popup.first().waitFor({ state: "hidden", timeout: 5_000 }).catch(() => {});
  }
}

/** Opens a Confluence administration page by path and waits for its h1. */
export async function openAdminPath(page: Page, s: Settings, path: string, title: RegExp | string) {
  const h1 = page.locator("h1").filter({ hasText: title }).first();
  await openSitePath(page, s, `/wiki${path}`, h1, `Confluence administration "${title}"`);
  await page.locator(adminNav).waitFor({ timeout: 30_000 });
}

/** Expands a collapsed group of the admin sidebar ("Permissions", "Data management"); display state only. */
export async function expandAdminGroup(page: Page, name: string) {
  const b = page.locator(`${adminNav} [data-testid="${name}"]`).first();
  if ((await b.getAttribute("aria-expanded").catch(() => null)) === "false") {
    await b.click();
    await page.waitForTimeout(800);
  }
}

/** Scrolls the admin sidebar so the element's top sits at the given height in the window. */
export async function scrollSidebarTo(page: Page, target: Locator, top: number) {
  await target.first().evaluate((el, top) => {
    let box = el.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (box) box.scrollTop += el.getBoundingClientRect().top - top;
  }, top);
  await page.waitForTimeout(400);
}

/** Hides the roles promotion banners ("Your site now has roles", "Roles are now available"); display-only. */
export async function hideRolesBanners(page: Page) {
  await page.evaluate(() => {
    const re = /^(Your site now (has|uses) roles|Roles are now available)/;
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("#AkMainContent *, main *"))) {
      const t = (el.innerText || "").trim();
      if (!re.test(t) || t.length > 600) continue;
      let box: HTMLElement = el;
      while (box.parentElement && box.parentElement.getBoundingClientRect().height < 260 && !box.parentElement.querySelector("h1")) box = box.parentElement;
      box.style.display = "none";
    }
  });
  await page.waitForTimeout(500);
}

/** Visible texts, trimmed, without empty lines or anything with an "@". */
export async function texts(loc: Locator) {
  return (await loc.allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).filter((t) => t && !t.includes("@"));
}

/** Check helper: which of `want` are missing from `have` (exact or prefix match). */
export const missing = (have: string[], want: string[]) => want.filter((w) => !have.some((h) => h === w || h.startsWith(w)));

/** Replaces every text in the given cells with a fake name, the same name for the same person. */
export async function fakeCells(cells: Locator, people: string[]) {
  await cells.evaluateAll((els, people) => {
    const map = new Map<string, string>();
    for (const el of els as HTMLElement[]) {
      const real = (el.innerText || "").trim();
      if (!real || /^(System|Unavailable|Atlassian app|Confluence)$/.test(real)) continue;
      if (!map.has(real)) map.set(real, people[map.size % people.length]);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let first = true;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.nodeValue?.trim()) continue;
        n.nodeValue = first ? map.get(real)! : "";
        first = false;
      }
    }
  }, people);
}

/**
 * Agent cards ("Agents for every team") show who made each agent in small text under its name: replace those people
 * with fake names, the same name for the same person. "Atlassian" stays. Call before anonymize().
 */
export async function fakeAgentCreators(page: Page, people: string[]) {
  await page.evaluate((people) => {
    const map = new Map<string, string>();
    const dialog = document.querySelector('[data-testid="modal-dialog"]') ?? document.body;
    const person = /^\p{Lu}[\p{L}'-]+(\s\p{Lu}[\p{L}'-]+){1,2}$/u;
    for (const el of Array.from(dialog.querySelectorAll<HTMLElement>("*"))) {
      if (el.children.length) continue;
      const real = (el.innerText || "").trim();
      if (!real || real === "Atlassian" || !person.test(real)) continue;
      if (parseFloat(getComputedStyle(el).fontSize) > 12.5) continue; // agent names and headings are larger
      if (!map.has(real)) map.set(real, people[map.size % people.length]);
      el.innerText = map.get(real)!;
    }
  }, people);
}
