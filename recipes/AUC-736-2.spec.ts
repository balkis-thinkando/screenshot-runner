// Lesson:  AUC-736 - Manage dependencies in Jira plans
//          https://community.atlassian.com/learning/lesson/jira-plans-dependencies
// Image:   #2, section "Map multiple dependencies to a work item" (plan Timeline; one work item linked to two others
//          by dependency lines; the work items and timeline are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/ymju328k210nt1hla6iqcw3tuwbqv317.png
// Recipe:  public.screenshot_recipes where asset_id = 'ymju328k210nt1hla6iqcw3tuwbqv317'
// Opens "Platform delivery plan (test)" (plan 79, test data, stand-in for "App Development") on its Timeline and
// outlines the table. Test data: the plan has a chain (PLAT-33255 blocks PLAT-9 blocks PLAT-2754), not one work item
// with two dependents as in the lesson. Nothing is clicked or saved.

import { runRecipe } from "../lib/recipe";
import { dependencyLines, openPlan79, plan79HeaderChecks, planSections, planTweaks, plan5Ui, row, spotlightRects } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-736-2",
  assetId: "ymju328k210nt1hla6iqcw3tuwbqv317",
  title: "AUC-736 #2 - Several dependencies on the plan timeline",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await dependencyLines(page).first().waitFor({ timeout: 30_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    const sec = await planSections(page);
    await spotlightRects(page, [sec.all]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await c.check("Dependent work items PLAT-33255, PLAT-9, PLAT-2754 in the plan", async () => {
      const missing: string[] = [];
      for (const k of ["PLAT-33255", "PLAT-9", "PLAT-2754"]) if (!(await row(page, k).isVisible().catch(() => false))) missing.push(k);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Dependency lines drawn between bars", async () => {
      const n = await dependencyLines(page).count();
      return { pass: n >= 2, detail: `${n} dependency lines` };
    });
    await c.check("One work item with two dependents (two lines from one bar)", async () => {
      // Lines that leave the same bar start at the same point
      const starts = await dependencyLines(page).evaluateAll((els) =>
        els.map((e) => {
          const p = e.tagName.toLowerCase() === "path" ? e : e.querySelector("path");
          const m = /M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(p?.getAttribute("d") ?? "");
          return m ? `${Math.round(+m[1])},${Math.round(+m[2])}` : "";
        }),
      );
      const shared = starts.filter((p, i) => p && starts.indexOf(p) !== i).length;
      return {
        pass: shared > 0,
        detail: shared ? `${shared + 1} lines from one bar` : "Test data: the plan's dependencies are a chain (each work item blocks one other), not one work item blocking two",
      };
    });
  },
});
