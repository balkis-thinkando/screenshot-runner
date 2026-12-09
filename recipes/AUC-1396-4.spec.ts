// Lesson:  AUC-1396 - Link a Confluence page to a Jira work item
//          https://community.atlassian.com/learning/lesson/link-confluence-page-to-jira-ticket
// Image:   #4, section "Use a macro to link Jira work items on pages" (a page, sidebar closed, with a Jira work items
//          macro table: Type, Key, Summary, Assignee, Priority, Status; the table outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT130G.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT130G'
// Opens "Mobile app launch requirements (test)" in SyncUp (batch 5 test data, 8 Dec 2026) and scrolls to its Jira work
// items macro (JQL project = SYNC). The sidebar stays open: hiding it display-only breaks the sticky page header once
// the page is scrolled. Assignees are fake names; statuses are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, headerTexts, openB5Page, scrollToTop } from "../lib/b5-conf";

const heading = (page: Page) => page.getByRole("heading", { name: "Work items", exact: true }).first();
/** The macro's table: the first table after the "Work items" heading. */
const table = (page: Page) => heading(page).locator("xpath=following::table[1]");
runRecipe({
  file: "AUC-1396-4",
  assetId: "AT130G",
  title: "AUC-1396 #4 - Jira work items macro on a page",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.requirements);
    await scrollToTop(page, heading(page), 70);
    await table(page).waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [table(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [table(page).locator("td:last-child")],

  async checks(page, c) {
    await c.check("Columns: Type, Key, Summary, Assignee, Priority, Status", async () => {
      const have = await headerTexts(table(page));
      const want = ["Key", "Summary", "Assignee", "Status"];
      const missing = want.filter((w) => !have.includes(w));
      const type = have.includes("Type");
      const prio = have.includes("Priority");
      return {
        pass: !missing.length && type && prio,
        detail: `Columns: ${have.join(", ")}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}${!type || !prio ? ". Type and Priority are shown as T and P" : ""}`,
      };
    });

    await c.check("Rows link to work items (key and summary links)", async () => {
      const keys = await table(page).getByRole("link", { name: /^[A-Z][A-Z0-9]+-\d+$/ }).count();
      return { pass: keys >= 5, detail: `${keys} work item keys` };
    });

    await c.check("Type and priority icons in each row", async () => {
      const rows = await table(page).locator("tr").filter({ has: page.locator("td") }).count();
      const icons = await table(page).locator("tr td:first-child img, tr td:first-child svg").count();
      return { pass: rows > 0 && icons >= rows, detail: `${rows} rows, ${icons} type icons` };
    });

    await c.check("Status lozenges", async () => {
      const t = (await table(page).locator("td:last-child").allInnerTexts()).map((x) => x.trim()).filter(Boolean);
      return { pass: t.length >= 5 && t.every((x) => /^[A-Z ]+$/.test(x)), detail: `Statuses: ${Array.from(new Set(t)).join(", ")}` };
    });
  },
});
