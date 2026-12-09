// Lesson:  AUC-724 - Track a projected release with the Release Burndown
//          https://community.atlassian.com/learning/lesson/track-a-projected-release-with-the-release-burndown
// Image:   #1, section "What is the Release Burndown report?" (Release Burndown of a version: version picker,
//          unestimated and completed story points, legend, sprint bars, "No forecast available yet", Viewing options)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/f07t13ad3mstym30g14s3s11su5l78ks
// Recipe:  public.screenshot_recipes where asset_id = 'f07t13ad3mstym30g14s3s11su5l78ks'
// Opens the Release Burndown of the PLAT board (board 1) for version Gamma (RELEASE). Stand-in: the lesson's
// "Community & Learning" space and version "CAL: Q2 FY25" do not exist on the test site. "How to read this chart" is
// closed as in the lesson. The bars and totals change with the PLAT data, so the chart is masked. Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { openReleaseBurndown, releaseChecks, reportTweaks } from "../lib/b5-jreports";

runRecipe({
  file: "AUC-724-1",
  assetId: "f07t13ad3mstym30g14s3s11su5l78ks",
  title: "AUC-724 #1 - Release Burndown",
  product: "jira",

  async navigate(page, s) {
    await openReleaseBurndown(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
  },

  mask: (page) => [main(page).getByText(/completed \(story points\)/).first()],

  async checks(page, c) {
    await releaseChecks(page, c);
  },
});
