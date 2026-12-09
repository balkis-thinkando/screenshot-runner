// Lesson:  AUC-1744 - Grant and remove access to Confluence spaces
//          https://community.atlassian.com/learning/lesson/grant-and-remove-access-to-confluence-spaces
// Image:   #5, section "View all restricted content in a space" (Space settings > Content > Restricted: the report of
//          restricted pages with Type, Permitted User/Group, Creator, Created, Operations; the report and the sidebar
//          link outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT138V.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT138V'
// Opens the Restricted report of SyncUp (lists "Restricted budget notes (test)", batch 5 test data, 8 Dec 2026) and
// expands the Content group of the sidebar (display state). Nothing is unlocked. Names are fake, dates masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas, expandNavGroup, navLink } from "../lib/b3-conf";
import { navSelected, openSettingsPath } from "../lib/b4-cspace";
import { B5, confPeopleTweaks, SETTINGS_PATHS, failFast } from "../lib/b5-conf";

/** Classic space settings pages put their content in #main, not #AkMainContent. */
const main = (page: Page) => page.locator("#main");
const table = (page: Page) => main(page).locator("table").first();
const box = (page: Page) => main(page).locator('[data-screenshot-area="restricted-report"]');

runRecipe({
  file: "AUC-1744-5",
  assetId: "AT138V",
  title: "AUC-1744 #5 - Space Restricted report",
  product: "confluence",

  async navigate(page, s) {
    failFast(page);
    await openSettingsPath(page, s, SETTINGS_PATHS.restricted, "Restricted", "Content");
    await table(page).waitFor({ timeout: 30_000 });
    await navLink(page, "Restricted").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await main(page).locator("h1, h2").filter({ hasText: /^\s*Restricted\s*$/ }).first().evaluate((h) => {
      let el: HTMLElement | null = h as HTMLElement;
      while (el && !el.querySelector("table")) el = el.parentElement;
      el?.setAttribute("data-screenshot-area", "restricted-report");
    });
    await dimAreas(page, [box(page), navLink(page, "Restricted")]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [table(page).getByText(/^\w{3} \d{2}, \d{4}$/)],

  async checks(page, c) {
    await c.check("Explanation: pages and live docs restricted to specific groups or users", async () => {
      const v = await main(page).getByText(/This report shows all the pages and live docs where access is restricted/).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing or reworded" };
    });

    await c.check("Columns: Title (Space), Type, Permitted User/Group, Creator, Created, Operations", async () => {
      const t = (await table(page).locator("th").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim());
      const want = ["Title (Space)", "Type", "Permitted User/Group", "Creator", "Created", "Operations"];
      const missing = want.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: `Columns: ${t.join(", ")}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}` };
    });

    await c.check("Restricted page listed with View and Edit rows and an unlock icon", async () => {
      const t = (await table(page).innerText()).replace(/\s+/g, " ");
      const listed = t.includes(B5.restricted.title);
      const both = /View/.test(t) && /Edit/.test(t);
      const icons = await table(page).locator("td:last-child a, td:last-child img, td:last-child span[class*=icon], td:last-child svg").count();
      return { pass: listed && both && icons > 0, detail: `Page listed: ${listed}; View and Edit: ${both}; operation icons: ${icons}` };
    });

    await c.check("Restricted selected under Content in the sidebar", async () => {
      const r = await navSelected(page, "Restricted");
      const sibs = [];
      for (const n of ["Reorder", "Hidden", "Undefined", "Attachments", "Trash", "Archived"]) if (await navLink(page, n).isVisible().catch(() => false)) sibs.push(n);
      return { pass: r.pass && sibs.length === 6, detail: `${r.detail}; Content links: ${sibs.join(", ")}` };
    });
  },
});
