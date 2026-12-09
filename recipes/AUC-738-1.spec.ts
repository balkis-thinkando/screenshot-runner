// Lesson:  AUC-738 - Use scenarios in Jira plans
//          https://community.atlassian.com/learning/lesson/jira-plan-scenarios
// Image:   #1, section "Create a scenario" (plan header with the scenario selector "MVP" next to the plan name; the
//          header is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q7B.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q7B'
// Opens "Platform delivery plan (test)" (plan 79, test data, scenarios turned on) in its scenario
// "Faster delivery (test)" and outlines the header: Plans, plan name, scenario selector, share, feedback and
// Unsaved changes. Nothing is clicked or saved.

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { openPlan79, plan79HeaderChecks, PLAN79, planMain, planTweaks, plan5Ui, scenarioButton } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-738-1",
  assetId: "AT14Q7B",
  title: "AUC-738 #1 - Plan header with scenario selector",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s, { scenario: PLAN79.faster.id });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    const main = planMain(page);
    await spotlightAreas(page, [[main.getByText("Plans", { exact: true }).first(), main.getByText(PLAN79.name, { exact: true }).first(), page.locator(plan5Ui.reviewChanges)]]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c, PLAN79.faster.name);
    await c.check("Scenario selector next to the plan name: color square, scenario name, dropdown", async () => {
      const btn = scenarioButton(page, PLAN79.faster.name);
      const ok = await btn.isVisible().catch(() => false);
      const name = (await btn.innerText().catch(() => "")).trim();
      const title = await planMain(page).getByText(PLAN79.name, { exact: true }).first().boundingBox();
      const b = await btn.boundingBox();
      const beside = !!title && !!b && b.x > title.x + title.width && Math.abs(b.y + b.height / 2 - (title.y + title.height / 2)) < 20;
      return { pass: ok && beside, detail: `Selector: "${name}"; next to the plan name: ${beside}` };
    });
    await c.check("Header buttons: share, feedback, Unsaved changes", async () => {
      const share = await planMain(page).getByRole("button", { name: /share/i }).first().isVisible().catch(() => false);
      const fb = await planMain(page).getByRole("button", { name: /feedback/i }).first().isVisible().catch(() => false);
      const review = await page.locator(plan5Ui.reviewChanges).isVisible();
      return { pass: share && fb && review, detail: `Share: ${share}; feedback: ${fb}; Unsaved changes: ${review}` };
    });
  },
});
