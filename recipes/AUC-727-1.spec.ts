// Lesson:  AUC-727 - Configure advanced Jira dashboards
//          https://community.atlassian.com/learning/lesson/configure-advanced-jira-dashboards
// Image:   #1, section "Edit a dashboard" (dashboard "Acme new product launch" with Created vs. resolved, Status pie
//          chart and Stories by priority gadgets; the Edit button outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/mg35f153owrddb7q727463cx5odt88p5
// Recipe:  public.screenshot_recipes where asset_id = 'mg35f153owrddb7q727463cx5odt88p5'
// Opens the "Platform Development" dashboard (DASHBOARDS.platform), which has Created vs. resolved and pie chart
// gadgets like the lesson's dashboard (not on the test site), and outlines the Edit button. The test account cannot
// edit this dashboard, so Edit is missing and the dashboard header is outlined instead (reported by a check). Gadget
// contents are masked. Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { DASHBOARDS, dashboardActions, dashboardEdit, dashboardHeaderChecks, dashboardRefresh, dashboardTweaks, gadgetChecks, openDashboard } from "../lib/b5-jreports";

const D = DASHBOARDS.platform;

runRecipe({
  file: "AUC-727-1",
  assetId: "mg35f153owrddb7q727463cx5odt88p5",
  title: "AUC-727 #1 - Dashboard Edit button",
  product: "jira",

  async navigate(page, s) {
    await openDashboard(page, s, D);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await dashboardTweaks(page, s);
    if (await dashboardEdit(page).isVisible().catch(() => false)) await spotlight(page, dashboardEdit(page), { markers: false });
    else await spotlight(page, dashboardRefresh(page).or(dashboardActions(page)), { markers: false });
  },

  mask: (page) => [page.locator('[data-testid="dashboard-internal-common.ui.dashboard-content.layout.column"]')],

  async checks(page, c) {
    await dashboardHeaderChecks(page, c, D.name, true);
    await gadgetChecks(page, c, "Gadgets: Created vs. resolved, pie chart, statistics by priority", [/^Created vs\.? resolved/i, /^Pie Chart/i, /Statistics|by priority/i], "lesson: Stories by priority");
    await c.check("Refresh and more actions next to Edit", async () => {
      const ok = (await dashboardRefresh(page).isVisible().catch(() => false)) && (await dashboardActions(page).isVisible().catch(() => false));
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
  },
});
