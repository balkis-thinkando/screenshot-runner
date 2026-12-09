// Lesson:  AUC-723 - Estimate workload with the Velocity Chart
//          https://community.atlassian.com/learning/lesson/estimate-workload-with-the-velocity-chart
// Image:   #2, section "Explore the Velocity Chart" (same report as #1 with hotspot markers on Commitment, Completed,
//          the Story point axis, the Sprint column and the Completed column)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q46.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q46'
// Opens the Velocity report of the PLAT board (board 1, Platform Development), as in AUC-723-1, and adds the
// lesson's markers. The PLAT test sprints complete no work, so there are no green bars. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { markOn, openVelocity, reportTweaks, velocityChecks, velocityLegend } from "../lib/b5-jreports";

const header = (page: Page, t: string) => main(page).locator("th, [role=columnheader]").filter({ hasText: new RegExp(`^\\s*${t}\\s*$`) }).first();

runRecipe({
  file: "AUC-723-2",
  assetId: "AT14Q46",
  title: "AUC-723 #2 - Velocity report with markers",
  product: "jira",

  async navigate(page, s) {
    await openVelocity(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
    await markOn(page, velocityLegend(page, "Commitment"), "before", "left", 60);
    await markOn(page, velocityLegend(page, "Completed"), "before", "left", 40);
    await markOn(page, main(page).getByText("Story point", { exact: true }).first(), "center", "left", 110);
    await markOn(page, header(page, "Sprint"), "before", "left", 110);
    await markOn(page, header(page, "Completed"), "after", "right", 30);
  },

  async checks(page, c) {
    await velocityChecks(page, c);
  },
});
