// Lesson:  AUC-723 - Estimate workload with the Velocity Chart
//          https://community.atlassian.com/learning/lesson/estimate-workload-with-the-velocity-chart
// Image:   #1, section "What is the Velocity Chart?" (Velocity report of a space; the report area outlined, an arrow
//          from the sidebar)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q59.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q59'
// Opens the Velocity report of the PLAT board (board 1, Platform Development) and outlines the report area. Stand-in:
// the lesson's "Community & Learning" space does not exist on the test site. The PLAT test sprints commit 20 points
// and complete none, so there are no green bars (reported by a check). Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { main } from "../lib/b4-jspaces";
import { openVelocity, reportTweaks, velocityChecks } from "../lib/b5-jreports";

runRecipe({
  file: "AUC-723-1",
  assetId: "AT14Q59",
  title: "AUC-723 #1 - Velocity report",
  product: "jira",

  async navigate(page, s) {
    await openVelocity(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
    await spotlight(page, main(page), { markers: false });
  },

  async checks(page, c) {
    await velocityChecks(page, c);
  },
});
