// Lesson:  AUC-720 - Reporting for DevOps
//          https://community.atlassian.com/learning/lesson/reporting-for-dev-ops
// Image:   #1 (the Reports page of the MOBL Cowboys board listing the Agile reports)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/645lt33ywad47jt87i8b04ooi50a2j6w.png
// Recipe:  public.screenshot_recipes where asset_id = '645lt33ywad47jt87i8b04ooi50a2j6w'
// Opens the Reports tab of MOBL Cowboys (Mobile Dev; same board as the lesson) and its "More reports" dialog. Since late 2026
// the Reports tab opens a reports overview with gadgets and the Agile cards moved into that dialog; a check reports
// it. The overview behind the dialog (people in gadget legends) is covered with a blank panel. Read only: no report
// is opened.

import { runRecipe } from "../lib/recipe";
import { boardTweaks } from "../lib/b3-jboards";
import { agileReportsChecks, blankReportsOverview, openAgileReports } from "../lib/b4-jadmin";

runRecipe({
  file: "AUC-720-1",
  assetId: "645lt33ywad47jt87i8b04ooi50a2j6w",
  title: "AUC-720 #1 - Agile reports",
  product: "jira",

  async navigate(page, s) {
    await openAgileReports(page, s, "MOBL", 2);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await blankReportsOverview(page);
    await boardTweaks(page, s);
  },

  async checks(page, c) {
    await c.check("Board title 'MOBL Cowboys' in the header", async () => {
      const v = await page.getByRole("heading", { name: "MOBL Cowboys" }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await agileReportsChecks(page, c);
  },
});
