// Lesson:  AUC-725 - Track cycle time with the Control Chart
//          https://community.atlassian.com/learning/lesson/track-cycle-time-with-the-control-chart
// Image:   #2, section "Explore the Control Chart" (same chart as #1 with hotspot markers on the max time, chart
//          points and lines, a data point tooltip, Time scale and Refine report; the Timeframe select outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/m2xoq88d3h3va58sfyukv6iql6r14umm
// Recipe:  public.screenshot_recipes where asset_id = 'm2xoq88d3h3va58sfyukv6iql6r14umm'
// Opens the Control Chart of the PLAT board with the "Past year" timeframe, as in AUC-725-1, scrolls the Time scale panel
// into view and adds the lesson's markers. The markers on chart lines go on the legend entries (Issue, Average,
// Rolling average, Standard deviation), as the PLAT chart differs from the lesson's. No tooltip is opened (it depends
// on the data points). Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { controlChecks, markOn, openControlChart, reportTweaks, scrollToTop, timeframe } from "../lib/b5-jreports";

const text = (page: Page, t: string | RegExp) => main(page).getByText(t, { exact: typeof t === "string" }).first();

runRecipe({
  file: "AUC-725-2",
  assetId: "m2xoq88d3h3va58sfyukv6iql6r14umm",
  title: "AUC-725 #2 - Control Chart with markers",
  product: "jira",

  async navigate(page, s) {
    await openControlChart(page, s);
    await scrollToTop(page, text(page, "Control Chart"), 70);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
    await markOn(page, text(page, "max time"), "after", "up", 80);
    for (const t of ["Average", "Standard deviation"]) await markOn(page, text(page, t), "after", "up", 40);
    await markOn(page, text(page, "Time scale"), "after", "right", 110);
    await markOn(page, text(page, "Refine report"), "after", "right", 110);
    // The Timeframe select is outlined in the lesson
    await timeframe(page).evaluate((e) => ((e as HTMLElement).style.outline = "3px solid #0C66E4")).catch(() => {});
  },

  mask: (page) => [main(page).locator("svg").first()],

  async checks(page, c) {
    await controlChecks(page, c);
    await c.check("Time scale panel in view", async () => {
      const box = await timeframe(page).boundingBox();
      return { pass: !!box && box.y + box.height < 800, detail: box ? `Timeframe select at y=${Math.round(box.y)}` : "Timeframe select missing" };
    });
  },
});
