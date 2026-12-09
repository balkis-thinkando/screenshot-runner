// Lesson:  AUC-1398 - Share Jira reports in Confluence
//          https://community.atlassian.com/learning/lesson/share-jira-reports-in-confluence
// Image:   #5, section "Use the Page Properties Report macro" (a Page Properties Report table: Title, Designer,
//          Document owner, Document status, Epic with a Jira work item; the table outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT137M.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT137M'
// Opens "Product requirements report (test)" in SyncUp (batch 5 test data, 8 Dec 2026), whose Page Properties Report
// lists "Mobile app launch requirements (test)". The lesson shows the Epic as a Jira work items table; the test page
// has a single Jira link (SYNC-1), which the Epic check reports.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, headerTexts, openB5Page, scrollToTop } from "../lib/b5-conf";

const report = (page: Page) => page.locator("#AkMainContent table").filter({ hasText: "Document status" }).first();
const row = (page: Page) => report(page).locator("tr").filter({ hasText: B5.requirements.title }).first();

runRecipe({
  file: "AUC-1398-5",
  assetId: "AT137M",
  title: "AUC-1398 #5 - Page Properties Report table",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.report);
    await row(page).waitFor({ timeout: 60_000 });
    await scrollToTop(page, report(page), 200);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [report(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [row(page).locator("td").last()],

  async checks(page, c) {
    await c.check("Columns: Title, Designer, Document owner, Document status, Epic", async () => {
      const have = await headerTexts(report(page));
      const want = ["Title", "Designer", "Document owner", "Document status", "Epic"];
      const missing = want.filter((w) => !have.includes(w));
      return { pass: !missing.length, detail: `Columns: ${have.join(", ")}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}` };
    });

    await c.check("Title links to the requirements page", async () => {
      const v = await row(page).getByRole("link", { name: B5.requirements.title }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Linked" : "No link to the requirements page" };
    });

    await c.check("Designer and Document owner filled", async () => {
      const cells = (await row(page).locator("td").allInnerTexts()).map((t) => t.trim());
      return { pass: !!cells[1] && !!cells[2], detail: `Designer: ${cells[1] ? "set" : "empty"}; Document owner: ${cells[2] ? "set" : "empty"}` };
    });

    await c.check("Document status DRAFT lozenge", async () => {
      const v = await row(page).getByText("DRAFT", { exact: true }).isVisible().catch(() => false);
      return { pass: v, detail: v ? "DRAFT" : "No DRAFT lozenge" };
    });

    await c.check("Epic shows a Jira work items table (lesson)", async () => {
      const cell = row(page).locator("td").last();
      const table = await cell.locator("table").count();
      const link = (await cell.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: table > 0, detail: table ? "Jira table in the Epic cell" : `Needs test data: the Epic cell is a single Jira link (${link.slice(0, 50)}), not a Jira work items table` };
    });
  },
});
