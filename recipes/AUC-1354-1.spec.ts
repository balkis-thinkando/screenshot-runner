// Lesson:  AUC-1354 - Explore how estimation statistics affect Jira reports
//          https://community.atlassian.com/learning/lesson/explore-how-estimation-statistics-affect-jira-reports
// Image:   #1 (the Reports page of a scrum board listing the Agile reports: Burndown, Burnup, Sprint Report and more)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/184n75wqoo5m34pktpx663074401ow6o.png
// Recipe:  public.screenshot_recipes where asset_id = '184n75wqoo5m34pktpx663074401ow6o'
// Opens the Reports tab of TH board (M0004 - Team Horizon; the lesson's AP board of Acme Product is not on the test site) and its "More reports" dialog. Since late 2026
// the Reports tab opens a reports overview with gadgets and the Agile cards moved into that dialog; a check reports
// it. The overview behind the dialog (people in gadget legends) is covered with a blank panel. Read only: no report
// is opened.

import { runRecipe } from "../lib/recipe";
import { boardTweaks } from "../lib/b3-jboards";
import { agileReportsChecks, blankReportsOverview, openAgileReports } from "../lib/b4-jadmin";

runRecipe({
  file: "AUC-1354-1",
  assetId: "184n75wqoo5m34pktpx663074401ow6o",
  title: "AUC-1354 #1 - Agile reports",
  product: "jira",

  async navigate(page, s) {
    await openAgileReports(page, s, "TH", 182);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await blankReportsOverview(page);
    await boardTweaks(page, s);
  },

  async checks(page, c) {
    await c.check("Board title 'TH board' in the header", async () => {
      const v = await page.getByRole("heading", { name: "TH board" }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await agileReportsChecks(page, c);
  },
});
