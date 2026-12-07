// Lesson:  AUC-941 - Use reports for knowledge base management
//          https://community.atlassian.com/learning/lesson/use-reports-for-knowledge-base-management
// Image:   #2 (IT Operations > Reports > Requests deflected: Export CSV, Show (Past 7 days), totals Requests deflected in
//          portal and Article views from portal, line chart, date table; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/gxhdq7325jsu64i2f3a06tv86reu2um0.png
// Recipe:  public.screenshot_recipes where asset_id = 'gxhdq7325jsu64i2f3a06tv86reu2um0'
// Opens the IT Support (ITS) Requests deflected report (stand-in: the test account is not an ITO agent). Numbers,
// chart and table are masked. Nothing is exported.

import { runRecipe } from "../lib/recipe";
import { checkControl } from "../lib/b3-jsm";
import { openReport, reportChecks, reportMask, REPORTS, settingsTweaks } from "../lib/b4-jsm";

runRecipe({
  file: "AUC-941-2",
  assetId: "gxhdq7325jsu64i2f3a06tv86reu2um0",
  title: "AUC-941 #2 - Requests deflected report",
  product: "jira",

  navigate: (page, s) => openReport(page, s, REPORTS.requestsDeflected, "Requests deflected"),
  mask: reportMask,
  tweak: (page, s) => settingsTweaks(page, s),

  async checks(page, c) {
    await checkControl(c, "'Export CSV' button", page, "Export CSV");
    const totals = ["Requests deflected in portal", "Article views from portal"];
    await reportChecks(c, page, "Requests deflected", totals, ["Date", ...totals]);
  },
});
