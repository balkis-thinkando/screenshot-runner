// Lesson:  AUC-941 - Use reports for knowledge base management
//          https://community.atlassian.com/learning/lesson/use-reports-for-knowledge-base-management
// Image:   #1 (IT Operations > Reports > Requests resolved: Export CSV, Show (Past 7 days), totals Requests resolved with
//          an article / without an article / deflected in portal, line chart, date table; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/i3423n31iyau58c2j0jj5ry632e4sc0n.png
// Recipe:  public.screenshot_recipes where asset_id = 'i3423n31iyau58c2j0jj5ry632e4sc0n'
// Opens the IT Support (ITS) Requests resolved report (stand-in: the test account is not an ITO agent). Numbers, chart
// and table are masked. Nothing is exported.

import { runRecipe } from "../lib/recipe";
import { checkControl } from "../lib/b3-jsm";
import { openReport, reportChecks, reportMask, REPORTS, settingsTweaks } from "../lib/b4-jsm";

runRecipe({
  file: "AUC-941-1",
  assetId: "i3423n31iyau58c2j0jj5ry632e4sc0n",
  title: "AUC-941 #1 - Requests resolved report",
  product: "jira",

  navigate: (page, s) => openReport(page, s, REPORTS.requestsResolved, "Requests resolved"),
  mask: reportMask,
  tweak: (page, s) => settingsTweaks(page, s),

  async checks(page, c) {
    await checkControl(c, "'Export CSV' button", page, "Export CSV");
    const totals = ["Requests resolved with an article", "Requests resolved without an article", "Requests deflected in portal"];
    await reportChecks(c, page, "Requests resolved", totals, ["Date", ...totals]);
  },
});
