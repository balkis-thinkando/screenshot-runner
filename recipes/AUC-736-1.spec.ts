// Lesson:  AUC-736 - Manage dependencies in Jira plans
//          https://community.atlassian.com/learning/lesson/jira-plans-dependencies
// Image:   #1, section "What are dependencies?" (two crops of a plan timeline: dependencies shown as link icons on the
//          bars, then as lines between the bars)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/2u7oe0s2421457b2b58a67cqo4o8vh2r
// Recipe:  public.screenshot_recipes where asset_id = '2u7oe0s2421457b2b58a67cqo4o8vh2r'
// Opens "Platform delivery plan (test)" (plan 79, test data: PLAT-33255 blocks PLAT-9 blocks PLAT-2754, plan-only)
// on its Timeline and captures the work items and timeline around those bars. The saved view uses the "Lines"
// dependency style, so this is the lesson's second crop; the first crop ("Badges" style, link icons) would need the
// view's Dependency style changed, which the recipe does not do.

import { runRecipe } from "../lib/recipe";
import { dependencyLines, openPlan79, planTweaks, plan5Ui, row } from "../lib/b5-jplans";

const KEYS = ["PLAT-33255", "PLAT-9", "PLAT-2754"];

runRecipe({
  file: "AUC-736-1",
  assetId: "2u7oe0s2421457b2b58a67cqo4o8vh2r",
  title: "AUC-736 #1 - Dependencies on the plan timeline",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await dependencyLines(page).first().waitFor({ timeout: 30_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
  },

  // The table header and the rows around the dependent work items (like the lesson's crop)
  clip: { x: 264, y: 224, width: 1016, height: 320 },
  mask: (page) => [page.locator("th#plan-table-timeline-header")],

  async checks(page, c) {
    await c.check(`Rows ${KEYS.join(", ")} under their parent`, async () => {
      const missing: string[] = [];
      for (const k of KEYS) if (!(await row(page, k).isVisible().catch(() => false))) missing.push(k);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Dependency lines between the bars (style 'Lines', lesson's second crop)", async () => {
      const n = await dependencyLines(page).count();
      return { pass: n >= 2, detail: `${n} dependency lines` };
    });
    await c.check("Link icons on the bars (style 'Badges', lesson's first crop)", async () => {
      // The icons are in the page on hover in Lines style too; count only the ones actually drawn (opaque)
      const icons = await page.locator(`[data-testid*="dependency-marker"][data-testid$="-link-icon"]`).evaluateAll((els) =>
        els.filter((el) => {
          for (let e: Element | null = el; e; e = e.parentElement) {
            const st = getComputedStyle(e);
            if (st.visibility === "hidden" || st.display === "none" || Number(st.opacity) < 0.1) return false;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.right > 0 && r.left < innerWidth;
        }).length,
      );
      return { pass: icons > 0, detail: icons ? `${icons} link icons` : "Not shown: the saved view's Dependency style is Lines (view setting); the first crop needs Badges" };
    });
    await c.check("Timeline header: months and weeks; 'FIELDS' collapsed bar or fields column", async () => {
      const head = (await page.locator("th#plan-table-timeline-header").innerText().catch(() => "")).replace(/\s+/g, " ");
      const fields = (await page.locator("th#plan-table-fields-header").innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: /\d/.test(head), detail: `Timeline header: ${head ? "present" : "missing"}; fields header: "${fields}" (the lesson's fields section is collapsed to a 'FIELDS' bar)` };
    });
  },
});
