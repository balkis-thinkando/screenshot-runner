// Lesson:  AUC-3534 - Jira Product Discovery insights
//          https://community.atlassian.com/learning/lesson/jira-product-discovery-insights
// Image:   #5 (Filter ideas by insights: "All ideas" view with the Filters panel open: "Add a filter to control which
//          ideas show in this view", filter "Insights created within the last 7 days", Add a filter, Clear all; toolbar
//          Filter 1; the list shows 1 idea with Insights 1; no outline)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/b31ctr3bck2mjvsc7enka413y0xw8126.png
// Recipe:  public.screenshot_recipes where asset_id = 'b31ctr3bck2mjvsc7enka413y0xw8126'
// Opens the "All Ideas" view of the JPD space Mobile Application (MOB) and its Filters panel (opens the panel only; no
// filter is added, as adding one would change the view). The JQL tip in the panel is hidden (display only). No idea
// has insights, so the Insights filter row and an idea with insights are missing ("needs test data").

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { checkVisible, JPD, jpdMain, jpdTweaks, openJpd, safeText, viewButton } from "../lib/b5-jpdassets";

const filtersPanel = (page: Page) => page.getByText("Filters", { exact: true }).last().locator("xpath=ancestor::*[.//button[contains(., 'Add filter') or contains(., 'Add a filter')]][1]");

runRecipe({
  file: "AUC-3534-5",
  assetId: "b31ctr3bck2mjvsc7enka413y0xw8126",
  title: "AUC-3534 #5 - JPD Filters panel",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, JPD.allIdeas, (p) => p.getByText(JPD.ideaName).first());
    // Opens the panel only
    await viewButton(page, /^Filter/).click();
    await page.getByRole("button", { name: /Add (a )?filter/ }).first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
  },

  async checks(page, c) {
    await checkVisible(c, "Filters panel open", filtersPanel(page));
    await checkTexts(c, "Panel text: which ideas show in this view", page, ["ideas show in this view"], filtersPanel(page));
    await checkVisible(c, "Add a filter button", page.getByRole("button", { name: /Add (a )?filter/ }));
    await c.check("Filter Insights created within the last 7 days", async () => {
      const t = await safeText(filtersPanel(page));
      const ok = /Insights created/i.test(t);
      return { pass: ok, detail: ok ? "Present" : `Not set: panel shows "${t.replace(/\s+/g, " ").slice(0, 80)}" (needs test data: an idea with a recent insight and a view with that filter; not added, read-only)` };
    });
    await checkVisible(c, "Clear all", page.getByRole("button", { name: "Clear all" }), "shown only when a filter is set");
    await c.check("Idea with Insights 1 in the list", async () => {
      const t = await page.locator('[data-testid$="data-grid-scrollable-area"]').first().innerText().catch(() => "");
      const ok = /(^|\n)\s*[1-9]\d*\s*(\n|$)/.test(t);
      return { pass: ok, detail: ok ? "Present" : "No idea shows an insight count (needs test data: an insight)" };
    });
    await checkVisible(c, "Toolbar Filter and Sort", jpdMain(page).getByRole("button", { name: /^Sort/ }));
  },
});
