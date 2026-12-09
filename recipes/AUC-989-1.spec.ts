// Lesson:  AUC-989 - What is Jira Service Management Assets
//          https://community.atlassian.com/learning/lesson/what-is-jira-service-management-assets
// Image:   #1 (Asset Dashboards: Assets dashboard "Employee laptops" with the bar chart "Laptop status" (count of
//          objects by status: Active, In Stock, Ready for pickup, Retired, Support Requested, On Order); no outline)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14AF3.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14AF3'
// Opens the test dashboard "Employee laptops (test)" in schema Test imports (test) (TIMP, test data 8 Dec 2026) and
// closes the feature tours. Display only: " (test)" is removed from names, people get fake names. The dashboard
// also shows a "Laptop model" chart, a table and filter pills that the lesson image does not show.

import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openAndWait, settle } from "../lib/b3-jsm";
import { moreTime } from "../lib/b4-assets";
import { assetsTweaksB5, checkVisible, closeDialogs, TIMP } from "../lib/b5-jpdassets";

runRecipe({
  file: "AUC-989-1",
  assetId: "AT14AF3",
  title: "AUC-989 #1 - Assets dashboard Employee laptops",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, TIMP.dashboard, (p) => p.getByText("Laptop status", { exact: true }), 180_000);
    await closeDialogs(page);
    await settle(page, 2_000);
  },

  async tweak(page, s) {
    await assetsTweaksB5(page, s);
  },

  async checks(page, c) {
    await checkVisible(c, "Dashboard title Employee laptops", page.getByRole("heading", { name: "Employee laptops" }));
    await checkTexts(c, "Assets sidebar: For you, Recent, Schemas, Dashboards, Reports (Legacy)", page, ["For you", "Recent", "Schemas", "Dashboards", "Reports (Legacy)"]);
    await checkVisible(c, "Edit button", page.getByRole("button", { name: "Edit", exact: true }));
    await checkTexts(c, "Chart Laptop status with its description", page, ["Laptop status", "Dashboard with Count of objects metric can be used to investigate how specific objects and attributes relate to each other"], mainArea(page));
    await c.check("Chart bars by Laptop Status (Active first)", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      const ok = t.includes("Laptop Status") && t.includes("Active") && t.includes("Object count");
      return { pass: ok, detail: ok ? "Axis Laptop Status with categories (labels truncated in the narrower card)" : "Chart axis or categories missing" };
    });
  },

  mask: (page) => [page.locator("table")],
});
