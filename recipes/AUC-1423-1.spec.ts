// Lesson:  AUC-1423 - Maintain pages in a Confluence space
//          https://community.atlassian.com/learning/lesson/maintain-pages-in-a-confluence-space
// Image:   #1, section "Restore deleted content" (Space settings > Content > Trash with a deleted page and its
//          Restore and Purge links; the list and the sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/326y843785oq02u76q4770itp6h645h5.png
// Recipe:  public.screenshot_recipes where asset_id = '326y843785oq02u76q4770itp6h645h5'
// Opens the Trash of SyncUp and expands the Content group of the sidebar (display state). The trash holds "Old campaign
// notes (test)" (batch 5 test data, 8 Dec 2026) and older items; Restore, Purge and Purge All are never clicked. The
// rows other than the test page are masked (other trashed items come and go).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas, navLink } from "../lib/b3-conf";
import { navSelected, openSettingsPath } from "../lib/b4-cspace";
import { B5, confPeopleTweaks, SETTINGS_PATHS, failFast } from "../lib/b5-conf";

/** Classic space settings pages put their content in #main, not #AkMainContent. */
const main = (page: Page) => page.locator("#main");
const table = (page: Page) => main(page).locator("table").first();
const row = (page: Page) => table(page).locator("tr").filter({ hasText: B5.trashed.title }).first();
const box = (page: Page) => main(page).locator('[data-screenshot-area="trash"]');

runRecipe({
  file: "AUC-1423-1",
  assetId: "326y843785oq02u76q4770itp6h645h5",
  title: "AUC-1423 #1 - Space Trash with a deleted page",
  product: "confluence",

  async navigate(page, s) {
    failFast(page);
    await openSettingsPath(page, s, SETTINGS_PATHS.trash, "Trash", "Content");
    await table(page).waitFor({ timeout: 30_000 });
    await navLink(page, "Trash").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await main(page).locator("h1, h2").filter({ hasText: /^\s*Trash\s*$/ }).first().evaluate((h) => {
      let el: HTMLElement | null = h as HTMLElement;
      while (el && !el.querySelector("table")) el = el.parentElement;
      el?.setAttribute("data-screenshot-area", "trash");
    });
    await dimAreas(page, [box(page), navLink(page, "Trash")]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [table(page).locator("tr").filter({ has: page.locator("td") }).filter({ hasNotText: B5.trashed.title })],

  async checks(page, c) {
    await c.check("Explanation and Purge All link", async () => {
      const text = await main(page).getByText(/The trash stores all deleted items/).isVisible().catch(() => false);
      const all = await main(page).getByRole("link", { name: "Purge All" }).isVisible().catch(() => false);
      return { pass: text && all, detail: `Explanation: ${text}; Purge All: ${all}` };
    });

    await c.check("Columns: Title (Space), Operations", async () => {
      const t = (await table(page).locator("th").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim());
      return { pass: t.includes("Title (Space)") && t.includes("Operations"), detail: `Columns: ${t.join(", ")}` };
    });

    await c.check("Deleted page listed with Restore and Purge", async () => {
      const v = await row(page).isVisible().catch(() => false);
      const restore = await row(page).getByRole("link", { name: "Restore" }).isVisible().catch(() => false);
      const purge = await row(page).getByRole("link", { name: "Purge" }).isVisible().catch(() => false);
      return { pass: v && restore && purge, detail: v ? `Restore: ${restore}; Purge: ${purge}` : `"${B5.trashed.title}" not in the trash` };
    });

    await c.check("Trash selected under Content in the sidebar", async () => navSelected(page, "Trash"));
  },
});
