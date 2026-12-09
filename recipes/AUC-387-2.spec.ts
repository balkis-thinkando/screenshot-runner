// Lesson:  AUC-387 - How to create a Jira dashboard
//          https://community.atlassian.com/learning/lesson/how-to-create-a-jira-dashboard
// Image:   #2, section "What is a dashboard?" (a personal dashboard with Work Item Statistics and Two Dimensional
//          Filter Statistics gadgets; the Assigned to Me gadget outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/2n23a6yismxqeeg1nq1n1h3e36qfddm1
// Recipe:  public.screenshot_recipes where asset_id = '2n23a6yismxqeeg1nq1n1h3e36qfddm1'
// Opens the "Service Desk Dashboard" (DASHBOARDS.serviceDesk), which has work item statistics, two dimensional filter
// statistics and Assigned to me gadgets like the lesson's "Sal's Dashboard" (not on the test site), scrolls the
// Assigned to me gadget into view and outlines it. The test account has no work assigned, so the gadget shows its
// empty message. Gadget contents are masked. Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { DASHBOARDS, dashboardHeaderChecks, dashboardTweaks, gadget, gadgetChecks, openDashboard, scrollToTop } from "../lib/b5-jreports";

const D = DASHBOARDS.serviceDesk;
const ASSIGNED = 10038; // "Assigned to me" gadget of dashboard 10002

runRecipe({
  file: "AUC-387-2",
  assetId: "2n23a6yismxqeeg1nq1n1h3e36qfddm1",
  title: "AUC-387 #2 - Dashboard with Assigned to me outlined",
  product: "jira",

  async navigate(page, s) {
    await openDashboard(page, s, D);
    const box = await gadget(page, ASSIGNED).boundingBox();
    if (box && box.y + box.height > 780) await scrollToTop(page, gadget(page, ASSIGNED), 300);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await dashboardTweaks(page, s);
    await spotlight(page, gadget(page, ASSIGNED), { markers: false });
  },

  mask: (page) => [page.locator('[data-testid="dashboard-internal-common.ui.dashboard-content.layout.column"]')],

  async checks(page, c) {
    await dashboardHeaderChecks(page, c, D.name, false);
    await gadgetChecks(page, c, "Gadgets: Work item statistics, Two Dimensional Filter Statistics, Assigned to me", [/^(Work Item|Issue) Statistics/i, /^Two Dimensional/i, /^Assigned to me/i]);
    await c.check("Assigned to me gadget lists work items", async () => {
      const t = await gadget(page, ASSIGNED).innerText().catch(() => "");
      const empty = /no (issues|work items) assigned/i.test(t);
      return { pass: !empty && /\d+[–-]\d+ of \d+/.test(t), detail: empty ? "Needs test data: no work assigned to the test account (empty message shown)" : "Items listed" };
    });
  },
});
