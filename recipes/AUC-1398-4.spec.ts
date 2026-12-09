// Lesson:  AUC-1398 - Share Jira reports in Confluence
//          https://community.atlassian.com/learning/lesson/share-jira-reports-in-confluence
// Image:   #4, section "Use the Product Requirements blueprint" (the Product requirements index page with its Page
//          Properties Report; the sidebar shortcut to it outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT135O.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT135O'
// Opens "Product requirements report (test)" in SyncUp (batch 5 test data, 8 Dec 2026: a Page Properties Report on
// label product-requirements-test, and a sidebar shortcut) and scrolls the sidebar to its Shortcuts. The page was made
// by hand, not by the blueprint, so it has no "Add Product requirements" button (check fails: needs test data).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, headerTexts, openB5Page, shortcutLink, shortcutsButton, sidebarToTop } from "../lib/b5-conf";

const report = (page: Page) => page.locator("#AkMainContent table").filter({ hasText: "Document status" }).first();

runRecipe({
  file: "AUC-1398-4",
  assetId: "AT135O",
  title: "AUC-1398 #4 - Product requirements report with a sidebar shortcut",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.report);
    await report(page).waitFor({ timeout: 60_000 });
    await sidebarToTop(page);
    await shortcutsButton(page).waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [[shortcutsButton(page), shortcutLink(page, B5.report.title)]]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Sidebar Shortcuts lists the report page", async () => {
      const v = await shortcutLink(page, B5.report.title).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Shortcut present" : "No shortcut to the report page under Shortcuts" };
    });

    await c.check("Add shortcut (+) next to Shortcuts", async () => {
      const v = await page.locator("#side-navigation").getByRole("button", { name: "Add shortcut" }).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Add Product requirements button (blueprint index page)", async () => {
      const v = await page.getByRole("button", { name: /Add Product requirements/ }).or(page.getByRole("link", { name: /Add Product requirements/ })).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing: needs test data (the report page was not created from the Product requirements blueprint)" };
    });

    await c.check("Report columns: Title, Designer, Document owner, Document status, Epic", async () => {
      const have = await headerTexts(report(page));
      const want = ["Title", "Designer", "Document owner", "Document status", "Epic"];
      const missing = want.filter((w) => !have.includes(w));
      return { pass: !missing.length, detail: `Columns: ${have.join(", ")}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}` };
    });

    await c.check("Report row: requirements page, status lozenge, Jira epic", async () => {
      const row = report(page).locator("tr").filter({ hasText: B5.requirements.title }).first();
      const t = (await row.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      const ok = /DRAFT/.test(t) && /SYNC-1/.test(t);
      return { pass: ok, detail: t ? `Row: ${t.slice(0, 140)}` : "No row for the requirements page" };
    });
  },
});
