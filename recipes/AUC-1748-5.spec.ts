// Lesson:  AUC-1748 - Use mission control to analyze and respond to Confluence site activity
//          https://community.atlassian.com/learning/lesson/use-confluence-mission-control
// Image:   #5, site analytics "Feature usage" page (Searches, Most searched terms, Search click-through rate,
//          Review these terms; no annotations)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/30n1f0068g5r88xaxme8ukl3o11dic1g.png
// Recipe:  public.screenshot_recipes where asset_id = '30n1f0068g5r88xaxme8ukl3o11dic1g'
// Site analytics no longer has a Feature usage page: search data now sits on the Search tab of Site analytics
// (Confluence administration > Analytics). The recipe opens that tab, the closest screen, and the checks report
// what changed. Search terms and counts are site data, so they are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, renameOrg } from "../lib/tweaks";

const main = (page: Page) => page.locator("#AkMainContent").or(page.locator("main")).first();

runRecipe({
  file: "AUC-1748-5",
  assetId: "30n1f0068g5r88xaxme8ukl3o11dic1g",
  title: "AUC-1748 #5 - Site analytics, search usage",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/analytics/search", page.locator("h1", { hasText: /Site analytics|Feature usage/ }).first(), "Site analytics");
    await main(page).locator("table, [role=table], [role=grid]").first().waitFor({ timeout: 45_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
  },

  mask: (page) => [main(page).locator("table, [role=table], [role=grid], svg"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Page title 'Feature usage'", async () => {
      const h = await texts(page.locator("h1, h2").filter({ hasText: /\w/ }));
      const pass = h.includes("Feature usage");
      return { pass, detail: pass ? "Present" : `Not found. Headings now: ${h.slice(0, 5).join(", ")}` };
    });

    await c.check("Searches card with a daily count and a chart", async () => {
      const v = await main(page).locator("h2, h3").filter({ hasText: /^\s*Searches\s*$/ }).first().isVisible().catch(() => false);
      const cols = await texts(main(page).locator("th, [role=columnheader]"));
      return { pass: v, detail: v ? "Present" : `No Searches card; Search tab table columns now: ${cols.join(", ")}` };
    });

    await c.check("'Most searched terms' list with a View all link", async () => {
      const v = await main(page).getByText("Most searched terms", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing (terms are now rows of the Search activity table)" };
    });

    await c.check("'Search click-through rate' card", async () => {
      const v = await main(page).getByText("Search click-through rate", { exact: true }).first().isVisible().catch(() => false);
      const col = await main(page).getByText("Click-through rate", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : `Missing${col ? " (now a Click-through rate column)" : ""}` };
    });

    await c.check("'Review these terms' list (terms with no clicks)", async () => {
      const v = await main(page).getByText("Review these terms", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
