// Lesson:  AUC-725 - Track cycle time with the Control Chart
//          https://community.atlassian.com/learning/lesson/track-cycle-time-with-the-control-chart
// Image:   #1, section "What is the Control Chart?" (Control Chart: date range, average, median, min and max time,
//          work item count, legend, chart, Time scale / Refine report / Viewing options)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/6hfn0vp6mxuk6pf7h2g17wvi0j6101f3
// Recipe:  public.screenshot_recipes where asset_id = '6hfn0vp6mxuk6pf7h2g17wvi0j6101f3'
// Opens the Control Chart of the PLAT board (board 1, Platform Development). Its default range (past 3 months) has no
// resolved work on the test site, so the timeframe is set to "Past year" ("All time" crashes the page) (view only, nothing saved).
// "How to read this chart" is closed as in the lesson. Statistics and the chart change with the data, so they are
// masked.

import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { controlChecks, openControlChart, reportTweaks } from "../lib/b5-jreports";

runRecipe({
  file: "AUC-725-1",
  assetId: "6hfn0vp6mxuk6pf7h2g17wvi0j6101f3",
  title: "AUC-725 #1 - Control Chart",
  product: "jira",

  async navigate(page, s) {
    await openControlChart(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
  },

  mask: (page) => [main(page).locator("svg").first()],

  async checks(page, c) {
    await controlChecks(page, c);
  },
});
