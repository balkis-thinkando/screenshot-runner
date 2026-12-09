// Lesson:  AUC-733 - What is a plan in Jira?
//          https://community.atlassian.com/learning/lesson/what-is-a-plan-in-jira
// Image:   #1, section "What are plans?" (Plans in the sidebar with the plan under Recent, and the plan's timeline;
//          both are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/06jov0675e2552m0e2801xtg48374s70
// Recipe:  public.screenshot_recipes where asset_id = '06jov0675e2552m0e2801xtg48374s70'
// Opens "Platform delivery plan (test)" (plan 79, test data made 8 Dec 2026; stand-in for the lesson's "Travel App")
// on its Timeline in the saved view "Release planning view (test)", and outlines the sidebar's Plans section and the
// plan. Nothing is clicked in the plan; its 6 unsaved changes are never saved.

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { lines } from "../lib/b4-jspaces";
import { dependencyLines, openPlan79, plan79HeaderChecks, plan79ToolbarChecks, PLAN79, planMain, planTweaks, plan5Ui, sidebarPlans } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-733-1",
  assetId: "06jov0675e2552m0e2801xtg48374s70",
  title: "AUC-733 #1 - Plans in the sidebar and a plan timeline",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    await spotlightAreas(page, [sidebarPlans(page), planMain(page)]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await c.check("Sidebar: Plans with Recent and the plan, View all plans", async () => {
      const nav = await lines(page.locator('[data-testid="page-layout.sidebar"]').first());
      const i = nav.indexOf("Plans");
      const section = i >= 0 ? nav.slice(i, i + 8) : [];
      const ok = section.includes("Recent") && section.some((l) => PLAN79.name.startsWith(l.replace(/\.{3}|…$/, "").trim())) && section.includes("View all plans");
      return { pass: ok, detail: `Plans section: ${section.join(" / ") || "not found"}` };
    });
    await plan79HeaderChecks(page, c);
    await plan79ToolbarChecks(page, c, "Release planning view (test)");
    await c.check("Timeline: work items with bars and dependency lines, the Today / Months bar", async () => {
      const rows = await page.locator(plan5Ui.rows).count();
      const deps = await dependencyLines(page).count();
      const nav = (await page.getByRole("button", { name: "Today" }).first().isVisible().catch(() => false)) && (await page.getByText("Months", { exact: true }).first().isVisible().catch(() => false));
      return { pass: rows > 3 && deps > 0 && nav, detail: `${rows} rows; ${deps} dependency lines; Today / Months: ${nav}` };
    });
  },
});
