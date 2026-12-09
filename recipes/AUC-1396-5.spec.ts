// Lesson:  AUC-1396 - Link a Confluence page to a Jira work item
//          https://community.atlassian.com/learning/lesson/link-confluence-page-to-jira-ticket
// Image:   #5, section "Use smart links to quickly preview content" (a page table whose cells hold inline Jira smart
//          links with a status lozenge; the first one outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT130Y.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT130Y'
// Opens "Mobile app launch requirements (test)" in SyncUp (batch 5 test data, 8 Dec 2026) and scrolls to its
// Requirements table, whose last column has inline smart links to SYNC-5, 6, 7 and 4. Statuses are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, headerTexts, openB5Page, scrollToTop } from "../lib/b5-conf";

const heading = (page: Page) => page.getByRole("heading", { name: "Requirements", exact: true }).first();
const linkName = /^[A-Z][A-Z0-9]+-\d+: /;
/** The Requirements table (Confluence may also render a header-only copy of a table, so pick the one with links). */
const table = (page: Page) => page.locator("#AkMainContent table").filter({ hasText: "Importance" }).filter({ has: page.getByRole("link", { name: linkName }) }).first();
const smartLinks = (page: Page) => table(page).getByRole("link", { name: linkName });

runRecipe({
  file: "AUC-1396-5",
  assetId: "AT130Y",
  title: "AUC-1396 #5 - Inline Jira smart links in a page table",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.requirements);
    // Smart links render once they scroll into view
    await scrollToTop(page, heading(page), 70);
    await smartLinks(page).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [smartLinks(page).first()]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [table(page).getByText(/^(To Do|In Progress|Done)$/)],

  async checks(page, c) {
    await c.check("Table with a column of Jira work items", async () => {
      const have = await headerTexts(table(page));
      return { pass: have.some((h) => /Jira/.test(h)), detail: `Columns: ${have.join(", ")}` };
    });

    await c.check("Inline smart links show key and summary", async () => {
      const names = (await smartLinks(page).allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
      return { pass: names.length >= 4, detail: `${names.length} smart links, first: ${names[0]?.slice(0, 60) ?? "none"}` };
    });

    await c.check("Each smart link has a work type icon and a status lozenge", async () => {
      const first = smartLinks(page).first();
      const icon = await first.locator("img, svg").count();
      const status = (await first.innerText()).trim().split("\n").pop()?.trim() ?? "";
      const lozenge = /^(To Do|In Progress|Done|[A-Z][a-z ]+)$/.test(status) && status.length < 20;
      return { pass: icon > 0 && lozenge, detail: `Icon: ${icon > 0}; status: ${status}` };
    });
  },
});
