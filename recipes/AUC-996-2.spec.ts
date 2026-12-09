// Lesson:  AUC-996 - Jira asset management (export and import asset data)
//          https://community.atlassian.com/learning/lesson/jira-asset-management
// Image:   #2 (Configure object type mapping: Schema settings > Import with "User import" (READY TO RUN, mappings User
//          and BusinessArea) and the "Create object type mapping" dialog: Object Type, Selector, Filter data source by
//          AQL, Identifier case matching, Missing objects = Update, Attribute to edit, New value of attribute to edit,
//          Threshold Number, Missing objects outbound references, Empty values, Unknown values; dialog outlined, markers
//          on Selector, Filter data source by AQL, Identifier case matching, Missing objects, Threshold Number, Empty values)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/b35v543h851kqcgp0xw44kbdi704178w.png
// Recipe:  public.screenshot_recipes where asset_id = 'b35v543h851kqcgp0xw44kbdi704178w'
// Opens Schema settings > Import of the test schema Test imports (test) (TIMP, id 39), expands "User import" (CSV,
// never run, test data 8 Dec 2026), clicks "+ Create mapping" (opens the dialog only) and sets Missing objects to
// Update in the open dialog, as the lesson shows. The dialog's Create button is never clicked. The lesson's import is
// JSON, so it has a Selector field; a CSV import has none. Display only: " (test)" removed, fake people.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { markers, spotlight } from "../lib/tweaks";
import { assetsTweaksB5, checkVisible, openUserImport, safeText } from "../lib/b5-jpdassets";

const dialog = (page: Page) => page.locator('[role="dialog"]').filter({ hasText: "Create object type mapping" }).first();
const fieldLabel = (page: Page, t: string) => dialog(page).locator("label").filter({ hasText: new RegExp(`^\\s*${t}\\s*\\*?\\s*$`) }).first();

runRecipe({
  file: "AUC-996-2",
  assetId: "b35v543h851kqcgp0xw44kbdi704178w",
  title: "AUC-996 #2 - Create object type mapping dialog",
  product: "jira",

  async navigate(page, s) {
    await openUserImport(page, s);
    // Opens the dialog only; nothing is created
    await page.getByRole("button", { name: /Create mapping/ }).first().click();
    await dialog(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    // Missing objects = Update (a choice in the open form; the form is never submitted)
    await dialog(page).locator('input[aria-labelledby^="missingObjectsType"]').click({ force: true });
    await page.locator("[role=option], [id*=option]").filter({ hasText: /^Update$/ }).first().click();
    await fieldLabel(page, "Threshold Number").waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaksB5(page, s);
    await spotlight(page, dialog(page), { markers: false });
    const labels = ["Selector", "Filter data source by AQL", "Identifier case matching", "Missing objects", "Threshold Number", "Empty values"];
    const shown = [];
    for (const t of labels) if (await fieldLabel(page, t).isVisible().catch(() => false)) shown.push(fieldLabel(page, t));
    if (shown.length) await markers(page, shown.reduce((a, b) => a.or(b)), "left", [90]);
  },

  async checks(page, c) {
    await checkVisible(c, "Dialog Create object type mapping", dialog(page));
    await checkTexts(c, "Import User import with mappings User and BusinessArea", page, ["User import", "User", "BusinessArea"]);
    await c.check("Import status READY TO RUN", async () => {
      const t = (await safeText(page.locator("body"))).toUpperCase();
      const ok = t.includes("READY TO RUN");
      return { pass: ok, detail: ok ? "Present" : "Badge shows New (the test import has not been run or validated)" };
    });
    await checkTexts(c, "Fields Object Type, Filter data source by AQL, Identifier case matching, Missing objects, Missing objects outbound references, Empty values, Unknown values", page,
      ["Object Type", "Filter data source by AQL", "Identifier case matching", "Missing objects", "Missing objects outbound references", "Empty values", "Unknown values"], dialog(page));
    await checkVisible(c, "Field Selector", fieldLabel(page, "Selector"), "a CSV import has no Selector (the lesson's import is JSON)");
    await checkTexts(c, "Missing objects = Update shows Attribute to edit, New value of attribute to edit, Threshold Number", page,
      ["Attribute to edit", "New value of attribute to edit", "Threshold Number"], dialog(page));
    await checkTexts(c, "Default values Case sensitive, Ignore, Use default", page, ["Case sensitive", "Ignore", "Use default"], dialog(page));
  },
});
