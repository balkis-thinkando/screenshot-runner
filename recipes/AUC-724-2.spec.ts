// Lesson:  AUC-724 - Track a projected release with the Release Burndown
//          https://community.atlassian.com/learning/lesson/track-a-projected-release-with-the-release-burndown
// Image:   #2, section "Explore the Release Burndown report" (same report as #1 with hotspot markers on the version
//          picker, three sprint bar segments and the "No forecast available yet" panel)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/nj84y2c5o2600f2y33m5k4ycb620py86
// Recipe:  public.screenshot_recipes where asset_id = 'nj84y2c5o2600f2y33m5k4ycb620py86'
// Opens the Release Burndown of the PLAT board for version Gamma, as in AUC-724-1, and adds the lesson's markers.
// The bar segments the lesson marks (work completed, remaining, added) get their markers on the legend entries, as
// the PLAT bars differ from the lesson's. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { markOn, openReleaseBurndown, RELEASE, releaseChecks, reportTweaks } from "../lib/b5-jreports";

const text = (page: Page, t: string | RegExp) => main(page).getByText(t, { exact: typeof t === "string" }).first();

runRecipe({
  file: "AUC-724-2",
  assetId: "nj84y2c5o2600f2y33m5k4ycb620py86",
  title: "AUC-724 #2 - Release Burndown with markers",
  product: "jira",

  async navigate(page, s) {
    await openReleaseBurndown(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
    await markOn(page, text(page, RELEASE.label), "after", "right", 160);
    await markOn(page, text(page, "Work completed"), "after", "up", 40);
    await markOn(page, text(page, "Work remaining"), "after", "up", 40);
    await markOn(page, text(page, "Work added"), "after", "up", 40);
    await markOn(page, text(page, /No forecast available/), "after", "up", 110);
  },

  mask: (page) => [main(page).getByText(/completed \(story points\)/).first()],

  async checks(page, c) {
    await releaseChecks(page, c);
  },
});
