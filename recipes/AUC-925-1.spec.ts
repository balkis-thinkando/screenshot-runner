// Lesson:  AUC-925 - Learn Jira Service Management reporting
//          https://community.atlassian.com/learning/lesson/learn-jira-service-management-reporting
// Image:   #1 (Engineering Support > Reports > Created vs Resolved: Show (Past 7 days), totals Created and Done, line
//          chart, Date / Created / Done table; the report outlined, Reports selected in the sidebar)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14QEI.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QEI'
// Opens the IT Support (ITS) Created vs Resolved report (stand-in: the test account cannot browse ENGS). The numbers,
// chart and table are masked (they change daily). Nothing is edited.

import { runRecipe } from "../lib/recipe";
import { jsmTweaks } from "../lib/b3-jsm";
import { areaRect, openReport, outlineRects, reportChecks, reportMask, REPORTS, settingsTweaks } from "../lib/b4-jsm";

runRecipe({
  file: "AUC-925-1",
  assetId: "AT14QEI",
  title: "AUC-925 #1 - Created vs Resolved report",
  product: "jira",

  navigate: (page, s) => openReport(page, s, REPORTS.createdVsResolved, "Created vs Resolved"),
  mask: reportMask,

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await outlineRects(page, [await areaRect([page.locator("main").first()])], { pad: -4 });
  },

  async checks(page, c) {
    await reportChecks(c, page, "Created vs Resolved", ["Created"], ["Date", "Created"]);
    await c.check("Second total and table column 'Done'", async () => {
      const t = await page.locator("body").innerText().catch(() => "");
      const done = /\nDone\n/.test(t);
      return { pass: done, detail: done ? "Present" : t.includes("Resolved\n") ? "UI change: the second series is now 'Resolved', not 'Done'" : "Missing" };
    });
  },
});
