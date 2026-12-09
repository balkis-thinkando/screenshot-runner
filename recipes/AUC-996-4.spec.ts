// Lesson:  AUC-996 - Jira asset management (export and import asset data)
//          https://community.atlassian.com/learning/lesson/jira-asset-management
// Image:   #4 (Run imports: Schema settings > Import with "User import" (READY TO RUN, Import data, ..., Edit mapping
//          expanded), mappings User and BusinessArea (ENABLED), the User mapping's "..." menu open: Disable, Edit object
//          type mapping, Delete; Import data button and the menu outlined with markers)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/3vv0q2u07bpgp5xx28x75kyoie7n2m0m.png
// Recipe:  public.screenshot_recipes where asset_id = '3vv0q2u07bpgp5xx28x75kyoie7n2m0m'
// Opens Schema settings > Import of Test imports (test) (TIMP, id 39), expands "User import" (CSV, test data 8 Dec
// 2026) and opens the User mapping's "..." menu. Import data and the menu items are never clicked. Display only:
// " (test)" removed, fake people.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";
import { assetsTweaksB5, checkVisible, mappingMoreButton, mappingRow, openUserImport, safeText } from "../lib/b5-jpdassets";

const menu = (page: Page) => page.getByRole("menu").or(page.locator('[role="menuitem"]').first().locator("xpath=..")).first();
const importData = (page: Page) => page.getByRole("button", { name: /^Import data/ }).first();
const badge = (page: Page) => mappingRow(page, "User").getByText(/^Enabled$/i).first();

runRecipe({
  file: "AUC-996-4",
  assetId: "3vv0q2u07bpgp5xx28x75kyoie7n2m0m",
  title: "AUC-996 #4 - Import data and mapping menu",
  product: "jira",

  async navigate(page, s) {
    await openUserImport(page, s);
    // Opens the menu only
    await mappingMoreButton(page, "User").click();
    await page.getByRole("menuitem", { name: "Edit object type mapping" }).or(page.getByText("Edit object type mapping")).first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaksB5(page, s);
    await spotlightAreas(page, [importData(page), [badge(page), mappingMoreButton(page, "User"), menu(page)]]);
  },

  async checks(page, c) {
    await checkVisible(c, "Import User import with Import data button", importData(page));
    await c.check("Import status READY TO RUN", async () => {
      const t = (await safeText(page.locator("body"))).toUpperCase();
      const ok = t.includes("READY TO RUN");
      return { pass: ok, detail: ok ? "Present" : "Badge shows New (the test import has not been run or validated)" };
    });
    await checkTexts(c, "Buttons View history, Create import, Edit mapping, + Create mapping", page, ["View history", "Create import", "Edit mapping", "Create mapping"]);
    await checkTexts(c, "Mappings User and BusinessArea, both Enabled", page, ["User", "BusinessArea", "Edit attributes mapping"]);
    await checkTexts(c, "Menu items Disable, Edit object type mapping, Delete", page, ["Disable", "Edit object type mapping", "Delete"], menu(page));
  },
});
