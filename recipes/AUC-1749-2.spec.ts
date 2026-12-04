// Lesson:  AUC-1749 - Monitor and manage space and site data in Confluence
//          https://community.atlassian.com/learning/lesson/monitor-and-manage-space-and-site-data-in-confluence
// Image:   #2, Macro usage page (All macros list and the Macro usage sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/71ydi76fl31475bh2k7tpva6gqv821aa.png
// Recipe:  public.screenshot_recipes where asset_id = '71ydi76fl31475bh2k7tpva6gqv821aa'
// Opens Confluence administration > Settings > Data management > Macro usage. The macro names and counts are site
// data, so they are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { adminLink, expandAdminGroup, hideRolesBanners, openSitePath, scrollSidebarTo, texts } from "../lib/b4-cadmin";
import { anonymize, renameOrg, spotlightAreas } from "../lib/tweaks";

const main = (page: Page) => page.locator("#AkMainContent");
// The page lists "Unused macros" first, then "All macros" (the lesson shows the second list)
const table = (page: Page) => page.locator('[data-testid="used-macros-table-test-id--table"]');
const allMacros = (page: Page) => main(page).getByText("All macros", { exact: true }).first();

runRecipe({
  file: "AUC-1749-2",
  assetId: "71ydi76fl31475bh2k7tpva6gqv821aa",
  title: "AUC-1749 #2 - Macro usage",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/admin/macro-usage", allMacros(page), "Macro usage");
    await table(page).locator("tbody tr").first().waitFor({ timeout: 30_000 });
    await expandAdminGroup(page, "Data management");
    // The lesson shows the All macros list at the top of the page
    await allMacros(page).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.mouse.wheel(0, -24);
    await page.waitForTimeout(800);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await renameOrg(page, s.test_org, s.display_org_name);
    await anonymize(page);
    await scrollSidebarTo(page, adminLink(page, "pluginUsage"), 572);
    await spotlightAreas(page, [adminLink(page, "pluginUsage"), [allMacros(page), table(page)]]);
  },

  // Which macros are used, and how often, is site data
  mask: (page) => [table(page).locator("tbody"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("'All macros' list at the top of the page", async () => {
      const top = await main(page).getByText(/^(Macro usage|Unused macros|All macros)$/).evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.trim()));
      const pass = top[0] === "All macros";
      return { pass, detail: `Headings in page order: ${top.join(", ")}` };
    });

    await c.check("Description: how often each macro is used, organised by the app that provides it", async () => {
      const t = await main(page).getByText(/how often each macro is used in your site/i).first().isVisible();
      return { pass: t, detail: t ? "Same text" : "Text changed or missing" };
    });

    await c.check("Table columns: App name, Number of content items", async () => {
      const heads = await texts(table(page).locator("th"));
      const pass = heads[0] === "App name" && heads[1] === "Number of content items";
      return { pass, detail: `Now: ${heads.join(", ") || "no table"}` };
    });

    await c.check("Macros listed under each app with their counts, e.g. 'toc (25)'", async () => {
      const items = await texts(table(page).locator("li"));
      const pass = items.length > 0 && items.every((t) => /\(\d+\)$/.test(t));
      return { pass, detail: `${items.length} macro links${items.length ? `, first: ${items[0]}` : ""}` };
    });

    await c.check("Sidebar: Data management lists Macro usage (selected), Space reports, Backup manager, Import spaces, Trashed spaces", async () => {
      const current = await adminLink(page, "pluginUsage").getAttribute("aria-current");
      const labels = await texts(page.locator('[data-testid="app-navigation-admin-container"] a'));
      const want = ["Macro usage", "Space reports", "Backup manager", "Import spaces", "Trashed spaces"];
      const at = labels.indexOf("Macro usage");
      const got = at >= 0 ? labels.slice(at, at + 5) : [];
      const pass = current === "page" && JSON.stringify(got) === JSON.stringify(want);
      return { pass, detail: `aria-current=${current}; Now: ${got.join(", ")}` };
    });
  },
});
