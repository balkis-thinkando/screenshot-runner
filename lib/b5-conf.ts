import { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { Settings } from "./supabase";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "./tweaks";
import { closePopups } from "./b3-conf";
import { openWikiPath } from "./b4-cspace";
import { hideBackToTop } from "./b2-editor";

// Shared steps for the batch 5 Confluence recipes (AUC-1396, AUC-1398, AUC-403 #5/#6, AUC-1424 #1-#3, AUC-1744 #3-#5,
// AUC-406, AUC-1423 #1, AUC-1425 #2). Test data in the SyncUp space (and SYNC in Jira) made for batch 5 on 8 Dec 2026
// with the owner's OK. Everything here only opens pages, panels, dialogs and views: nothing is saved, published,
// restored, purged or changed. The draft is opened in the editor but nothing is typed into its body.

/** The signed-in user is shown as this fake person (the lessons show Emma Rose). */
export const ME = FAKE_PEOPLE[4];

/** Batch 5 test pages in SyncUp. */
export const B5 = {
  space: "SyncUp",
  /** Page Properties table (Epic = SYNC-1), Jira work items macro, Jira chart macro, Requirements table with smart links. */
  requirements: { id: "21004289", title: "Mobile app launch requirements (test)" },
  /** Page Properties Report macro (label product-requirements-test) and a sidebar shortcut to this page. */
  report: { id: "20971522", title: "Product requirements report (test)" },
  /** A never-published blank draft with only its title. */
  draft: { id: "21037060", title: "Team kickoff (test)" },
  /** View and edit restricted to the test account; label "audit". */
  restricted: { id: "20938754", title: "Restricted budget notes (test)" },
  /** Made from the Meeting notes template. */
  meeting: { id: "21299201", title: "Weekly sync 8 Dec (test)" },
  /** The Meeting notes blueprint index page (also a sidebar shortcut). */
  meetingIndex: { id: "21364738", title: "Meeting notes in space" },
  /** Database from the "Product requirements" template: views "All requirements" (table), "Newly created" (board). */
  database: { id: "21528577", title: "Requirements database (test)" },
  /** A page moved to the trash. */
  trashed: { title: "Old campaign notes (test)" },
};

/** The Jira work item that shows the requirements page under Attachments (link made by the page's smart links). */
export const SYNC_ITEM = { key: "SYNC-5", summary: "Filter dashboard metrics by date range" };

/** Waits until web fonts have loaded: page.screenshot() waits for them too and can time out on these pages. */
export async function fontsReady(page: Page) {
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 20_000))])).catch(() => {});
}

/** Makes a missing element fail a step after 45 s instead of waiting for the whole test timeout (10 min on these pages). */
export function failFast(page: Page) {
  page.setDefaultTimeout(45_000);
}

/** Opens a SyncUp page in view mode (through sign-in, with one reload if it stays on the loading logo). */
export async function openB5Page(page: Page, s: Settings, p: { id: string; title: string }) {
  failFast(page);
  await openWikiPath(page, s, `/spaces/${B5.space}/pages/${p.id}`, page.locator('[data-testid="title-text"]').first(), `page "${p.title}"`);
  await closePopups(page);
  await fontsReady(page);
}

/**
 * Like fakeSignedInUser() (lib/tweaks.ts), with the name read once through the browser context (with retries) instead
 * of a fetch inside the page, which sometimes fails and leaves the name to the generic people tweaks. Never printed.
 */
export async function fakeMe(target: Page | Frame, page: Page, s: Settings) {
  let name: string | undefined;
  for (let i = 0; i < 3 && !name; i++) {
    const r = await page.request.get(`${s.test_site}/gateway/api/me`).catch(() => null);
    if (r?.ok()) name = (await r.json().catch(() => null))?.name;
    if (!name) await page.waitForTimeout(2_000);
  }
  if (!name) return;
  await target.evaluate(
    ([name, fake]) => {
      const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const v = n.nodeValue;
        if (!v) continue;
        if (v.includes(name)) n.nodeValue = v.replaceAll(name, fake);
        else if (v.trim() === initials(name)) n.nodeValue = v.replace(initials(name), initials(fake));
      }
      document.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
        for (const a of ["aria-label", "title", "alt"]) {
          const v = el.getAttribute(a);
          if (v?.includes(name)) el.setAttribute(a, v.replaceAll(name, fake));
        }
      });
      document.querySelectorAll<HTMLInputElement>("input").forEach((i) => {
        if (i.value.includes(name)) i.value = i.value.replaceAll(name, fake);
      });
    },
    [name, ME] as const,
  );
}

/**
 * Like fakePeopleLinks() (lib/b3-conf.ts), but it leaves the fake signed-in user alone and only swaps names (first line
 * of each profile link or card), so a profile card's other lines ("Owner") and hidden labels stay.
 */
export async function fakeLinkedPeople(page: Page, people: string[], keep: string[]) {
  await page.evaluate(
    ([people, keep]) => {
      const map = new Map<string, string>();
      const links = Array.from(document.querySelectorAll<HTMLElement>('a[href*="/people/"], a[href*="/wiki/display/~"], [data-testid="user-profile-card-trigger-wrapper"]'));
      for (const a of links) {
        const real = (a.innerText || "").split("\n")[0].replace(/\(Unlicensed\)|\(Deactivated\)/g, "").trim();
        if (!real || real.length > 60 || people.includes(real) || keep.includes(real) || map.has(real)) continue;
        map.set(real, people[map.size % people.length]);
      }
      const label = /^More information about (.+)$/;
      document.querySelectorAll("[aria-label]").forEach((el) => {
        const real = label.exec(el.getAttribute("aria-label") ?? "")?.[1]?.trim();
        if (real && !people.includes(real) && !keep.includes(real) && !map.has(real)) map.set(real, people[map.size % people.length]);
      });
      if (!map.size) return;
      const swap = (v: string) => {
        for (const [r, f] of map) v = v.replaceAll(r, f);
        return v;
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue) n.nodeValue = swap(n.nodeValue);
      document.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
        for (const at of ["aria-label", "title", "alt"]) {
          const v = el.getAttribute(at);
          if (v) el.setAttribute(at, swap(v));
        }
      });
    },
    [people, keep] as const,
  );
}

/** The usual Confluence tweaks: org name, signed-in user, other people, avatars, the "Back to top" pill. */
export async function confPeopleTweaks(page: Page, s: Settings) {
  await renameOrg(page, s.test_org, s.display_org_name);
  await fakeMe(page, page, s);
  await fakeSignedInUser(page, ME);
  const others = FAKE_PEOPLE.filter((n) => n !== ME);
  await fakeLinkedPeople(page, others, [ME]);
  // Jira work items macros print assignees as plain text
  const macros = page.locator("#AkMainContent table").filter({ has: page.locator("th", { hasText: /^\s*Assignee\s*$/ }) });
  for (let i = 0; i < (await macros.count()); i++) await fakeColumnNames(macros.nth(i), "Assignee", others);
  await anonymize(page, "ER", FAKE_PEOPLE);
  await hideBackToTop(page);
}

/** The same people tweaks inside a frame (e.g. the Confluence page preview inside Jira); they only use evaluate(). */
export async function framePeopleTweaks(frame: Frame) {
  const f = frame as unknown as Page;
  await fakeSignedInUser(f, ME);
  await fakeLinkedPeople(f, FAKE_PEOPLE.filter((n) => n !== ME), [ME]);
  await anonymize(f, "ER", FAKE_PEOPLE);
}

/** Scrolls an element to the top of the page area (below the sticky page header) and lets lazy content render. */
export async function scrollToTop(page: Page, target: Locator, offset = 90) {
  await target.waitFor({ timeout: 60_000 });
  await target.evaluate((el, offset) => {
    el.scrollIntoView({ block: "start" });
    // Find the element that scrolled and leave some room for the sticky header
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (a.scrollHeight > a.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(a).overflowY)) {
        a.scrollTop -= offset;
        return;
      }
    }
    document.scrollingElement!.scrollTop -= offset;
  }, offset);
  await page.waitForTimeout(3_000);
  await fontsReady(page);
}

/** Scrolls the space part of the sidebar back to its top, so the Shortcuts list shows (Confluence scrolls it to the
 *  current page). */
export async function sidebarToTop(page: Page) {
  await page.evaluate(() => {
    const nav = document.querySelector("#side-navigation");
    if (!nav) return;
    for (const el of Array.from(nav.querySelectorAll<HTMLElement>("*"))) {
      if (el.scrollHeight > el.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = 0;
    }
  });
  await page.waitForTimeout(800);
}

/** The Shortcuts heading of the space sidebar and one shortcut link under it. */
export const shortcutsButton = (page: Page) => page.locator("#side-navigation").getByRole("button", { name: "Shortcuts", exact: true }).first();
export const shortcutLink = (page: Page, title: string) =>
  shortcutsButton(page).locator("xpath=following::a[normalize-space(.)=" + JSON.stringify(title) + "][1]");

/**
 * Replaces the people in one column of a table (by header text) with fake names, the same fake name for the same
 * person. "Unassigned" and empty cells stay. For macros that print names as plain text (Jira work items macro).
 */
export async function fakeColumnNames(table: Locator, header: string, people = FAKE_PEOPLE.filter((n) => n !== ME)) {
  await table.evaluate(
    (t, [header, people]) => {
      const rows = Array.from(t.querySelectorAll("tr"));
      const head = rows.find((r) => r.querySelector("th"));
      if (!head) return;
      const col = Array.from(head.children).findIndex((c) => (c as HTMLElement).innerText.trim() === header);
      if (col < 0) return;
      const map = new Map<string, string>();
      for (const r of rows) {
        const cell = r.children[col] as HTMLElement | undefined;
        if (!cell || cell.tagName === "TH") continue;
        const real = cell.innerText.replace(/\s+/g, " ").trim();
        if (!real || /^Unassigned$/i.test(real)) continue;
        if (!map.has(real)) map.set(real, (people as string[])[map.size % (people as string[]).length]);
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        let first = true;
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!n.nodeValue?.trim()) continue;
          n.nodeValue = first ? map.get(real)! : "";
          first = false;
        }
        cell.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
          for (const a of ["aria-label", "title", "alt"]) if (el.getAttribute(a)) el.setAttribute(a, map.get(real)!);
        });
      }
    },
    [header, people] as const,
  );
}

/** Header texts of a table (th cells), trimmed. */
export async function headerTexts(table: Locator) {
  return (await table.locator("th").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Space settings > Content pages of SyncUp (Trash, Restricted) by their classic paths. */
export const SETTINGS_PATHS = {
  trash: `/pages/viewtrash.action?key=${B5.space}`,
  restricted: `/pages/listpermissionpages.action?key=${B5.space}`,
};

/** The database frame of a Confluence database page. */
export const dbFrame = (page: Page): FrameLocator => page.frameLocator('iframe[name="database-frame"], iframe[src*="/databases/"]').first();

/** Opens the test database, waits for its table, and hides the sidebar as the lessons do (display only). */
export async function openDatabase(page: Page, s: Settings) {
  failFast(page);
  await openWikiPath(page, s, `/spaces/${B5.space}/database/${B5.database.id}`, page.locator('iframe[name="database-frame"], iframe[src*="/databases/"]').first(), "the test database");
  await closePopups(page);
  const f = dbFrame(page);
  await f.getByText("All requirements", { exact: true }).first().waitFor({ timeout: 60_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>("#side-navigation")!.style.display = "none";
    document.querySelector<HTMLElement>("#unsafe-design-system-page-layout-root")!.style.gridTemplateColumns = `0px 0px ${innerWidth}px 0px`;
  });
  // The database reloads for the wider layout
  await page.waitForTimeout(3_000);
  await f.getByText("All requirements", { exact: true }).first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(3_000);
  await fontsReady(page);
}

// ---------- The draft in the editor (AUC-403 #5 and #6, AUC-1424 #1) ----------

/** Opens the never-published draft "Team kickoff (test)" in the editor. Nothing is typed into the page. */
export async function openDraftEditor(page: Page, s: Settings) {
  failFast(page);
  const editorBody = page.locator('.ProseMirror[contenteditable="true"]').first();
  await openWikiPath(page, s, `/spaces/${B5.space}/pages/edit-v2/${B5.draft.id}`, editorBody, `the draft "${B5.draft.title}"`);
  await page.getByRole("button", { name: /^Publish/ }).first().waitFor({ timeout: 30_000 });
  await closePopups(page);
  await fontsReady(page);
}

/** The editor's Templates panel (marked by openTemplatesPanel). */
export const templatesPanel = (page: Page) => page.locator('[data-screenshot-area="templates-panel"]');
/** The panel's search box. */
export const templatesSearch = (page: Page) => page.getByRole("textbox", { name: "Search author, category, topic" }).first();
/** The button under the empty page that opens the panel (lesson: "All templates"). */
export const templatesButton = (page: Page) => page.getByRole("button", { name: /^(All templates|Templates)$/ }).last();

/** Clicks the Templates button under the empty draft (opens the side panel; no template is picked) and marks the panel. */
export async function openTemplatesPanel(page: Page) {
  await templatesButton(page).click();
  await templatesSearch(page).waitFor({ timeout: 30_000 });
  await page.waitForTimeout(3_000);
  // The panel: the search box's ancestor that also holds the panel's close button
  const closeBtn = await page.getByRole("button", { name: /^Close templates?$/ }).first().elementHandle();
  await templatesSearch(page).evaluate((input, close) => {
    let el: HTMLElement | null = input as HTMLElement;
    while (el && !(close ? el.contains(close as Node) : /Sort by/.test(el.innerText))) el = el.parentElement;
    el?.setAttribute("data-screenshot-area", "templates-panel");
  }, closeBtn);
}
