// Lesson:  AUC-738 - Use scenarios in Jira plans
//          https://community.atlassian.com/learning/lesson/jira-plan-scenarios
// Image:   #2, section "Create a scenario" (plan List view in scenario "MVP": a new work item row (blue bar, key
//          without number) with modified Start date and Due date marked by a corner triangle; callouts "New work item"
//          and "Modified field"; the row is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q5W.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q5W'
// Opens "Platform delivery plan (test)" (plan 79, test data) in scenario "Faster delivery (test)" with the saved view
// "Dependencies" (a List view with Start date and Due date), expands the space group and PLAT-1 if they are
// collapsed (display state only), and outlines the PLAT-9 row, whose dates are changed in the plan (corner markers).
// Test data: no work item was created in the plan, so there is no "new work item" row. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { planModeIs } from "../lib/b3-jreports";
import { box, ISSUE_IDS, openPlan79, plan79HeaderChecks, PLAN79, planTweaks, plan5Ui, row, spotlightRects, VIEWS } from "../lib/b5-jplans";

const KEY = "PLAT-9";
const expandItem = (page: Page, id: number) => page.locator(`[data-testid="portfolio-3-portfolio.app-simple-plans.main.tabs.roadmap.scope.issues.issue.button-${id}"]`);
/** Cells of a work item's row in the fields section. */
const cells = (page: Page, id: number) => page.locator(`td[data-name="cell-${id}"]`);

runRecipe({
  file: "AUC-738-2",
  assetId: "AT14Q5W",
  title: "AUC-738 #2 - Scenario list with modified fields",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s, { scenario: PLAN79.faster.id, vid: VIEWS.dependencies });
    const group = page.locator(plan5Ui.groupHeader).first();
    await group.waitFor({ timeout: 30_000 });
    if ((await group.getAttribute("aria-expanded")) === "false") {
      await group.click();
      await page.waitForTimeout(2_000);
    }
    const parent = expandItem(page, ISSUE_IDS["PLAT-1"]);
    await parent.waitFor({ timeout: 15_000 });
    if ((await parent.getAttribute("aria-expanded")) === "false") {
      await parent.click();
      await page.waitForTimeout(2_000);
    }
    await row(page, KEY).waitFor({ timeout: 15_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    const r = await box(row(page, KEY), `${KEY} row`);
    const wrap = await box(page.locator(plan5Ui.table), "Plan table");
    await spotlightRects(page, [{ x: wrap.x + 4, y: r.y, width: Math.min(wrap.x + wrap.width, 1280) - wrap.x - 10, height: r.height }]);
  },

  async checks(page, c) {
    await plan79HeaderChecks(page, c, PLAN79.faster.name);
    await c.check("List view with Start date and Due date columns", async () => {
      const list = await planModeIs(page, "List");
      const cols = (await page.locator("th[id^='plan-table-'][id$='-header']").allInnerTexts()).map((t) => t.split("\n")[0].trim());
      const ok = list && cols.includes("Start date") && cols.includes("Due date");
      return { pass: ok, detail: `List selected: ${list}; columns: ${cols.filter((t) => /^[A-Z][a-z]/.test(t)).slice(0, 8).join(", ")}` };
    });
    await c.check(`Modified fields marked with a corner triangle on ${KEY} (Start date, Due date)`, async () => {
      const n = await cells(page, ISSUE_IDS[KEY]).locator(plan5Ui.changeIndicator).count();
      const dates = await cells(page, ISSUE_IDS[KEY]).locator("input[value]").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
      return { pass: n >= 2, detail: `${n} changed fields; dates: ${dates.join(", ")}` };
    });
    await c.check("A new work item row (created in the scenario, blue bar, key without number)", async () => {
      // A work item created in the plan has no number yet: its key link reads just the space key ("MOBL")
      const keys = await page.locator(plan5Ui.rows).evaluateAll((els) => els.map((e) => (e.querySelector("a")?.textContent ?? "").trim()));
      const created = keys.filter((k) => /^[A-Z][A-Z0-9]+$/.test(k)).length;
      return { pass: created > 0, detail: created ? `${created} new rows` : "Test data: no work item was created in the plan's scenarios" };
    });
  },
});
