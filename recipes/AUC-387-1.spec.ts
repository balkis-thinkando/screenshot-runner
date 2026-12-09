// Lesson:  AUC-387 - How to create a Jira dashboard
//          https://community.atlassian.com/learning/lesson/how-to-create-a-jira-dashboard
// Image:   #1, section "What is a dashboard?" (the Default dashboard with Pie Chart, Assigned to Me, Watched Items and
//          Recently Created Chart gadgets; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/772638xnq85ev6880wjqf4nj045r20i5.webp
// Recipe:  public.screenshot_recipes where asset_id = '772638xnq85ev6880wjqf4nj045r20i5'
// Opens the system Default dashboard (DASHBOARDS.default). Its gadgets differ in order and filters from the lesson's
// (a pie chart of all open work by type, Assigned to me, Activity stream, Watched issues, Recently created chart
// further down). Gadget contents change with the site data, so the gadget columns are masked. People in gadgets are
// faked. Nothing is saved; Edit is never clicked.

import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { DASHBOARDS, dashboardHeaderChecks, dashboardTweaks, firstRowGadgets, gadgetChecks, openDashboard } from "../lib/b5-jreports";

const D = DASHBOARDS.default;

runRecipe({
  file: "AUC-387-1",
  assetId: "772638xnq85ev6880wjqf4nj045r20i5",
  title: "AUC-387 #1 - Default dashboard",
  product: "jira",

  async navigate(page, s) {
    await openDashboard(page, s, D);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await dashboardTweaks(page, s);
  },

  mask: (page) => [main(page).locator('[data-testid="dashboard-internal-common.ui.dashboard-content.layout.column"]')],

  async checks(page, c) {
    await dashboardHeaderChecks(page, c, D.name);
    await gadgetChecks(page, c, "Gadgets: Pie Chart, Assigned to me, Watched, Recently created chart", [/^Pie Chart/i, /^Assigned to me/i, /^Watched/i, /^Recently Created Chart/i]);
    await c.check("First row: Pie Chart, Assigned to me, Watched (lesson order)", async () => {
      const t = await firstRowGadgets(page);
      const ok = /^Pie Chart/i.test(t[0] ?? "") && /^Assigned to me/i.test(t[1] ?? "") && /^Watched/i.test(t[2] ?? "");
      return { pass: ok, detail: `First row: ${t.join(", ")}` };
    });
  },
});
