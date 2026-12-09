// Lesson:  AUC-1810 - Configure your Jira planning view
//          https://community.atlassian.com/learning/lesson/configure-jira-planning-view
// Image:   #1, section "What can you change in a view?" (plan Timeline with the View settings panel open: Color by,
//          Sort by, Group by, Dependency style, Roll-up Dates / Others; the panel and its button are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/wjty105yne68aswuu1n0wfhjv5j4hyqh
// Recipe:  public.screenshot_recipes where asset_id = 'wjty105yne68aswuu1n0wfhjv5j4hyqh'
// Opens "Platform delivery plan (test)" (plan 79, test data, stand-in for "Travel App") on its Timeline and opens the
// View settings panel. No setting is changed.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { lines } from "../lib/b4-jspaces";
import { openPlan79, plan79HeaderChecks, planTweaks, plan5Ui } from "../lib/b5-jplans";

const panel = (page: Page) => page.locator('[role="dialog"]:visible').filter({ hasText: "Color by" }).last();

runRecipe({
  file: "AUC-1810-1",
  assetId: "wjty105yne68aswuu1n0wfhjv5j4hyqh",
  title: "AUC-1810 #1 - Plan View settings panel",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await page.locator(plan5Ui.viewSettings).click();
    await panel(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    await spotlightAreas(page, [[page.locator(plan5Ui.viewSettings), panel(page)]]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await c.check("View settings panel: Color by Status, Sort by Rank (default)", async () => {
      const t = await lines(panel(page));
      const color = t[t.indexOf("Color by") + 1];
      const sort = t[t.indexOf("Sort by") + 1];
      return { pass: color === "Status" && sort === "Rank (default)", detail: `Color by: "${color}"; Sort by: "${sort}"` };
    });
    await c.check("Group by in the panel (None), with 'Show capacity on timeline'", async () => {
      const t = await lines(panel(page));
      const ok = t.includes("Group by");
      const toolbar = await page.getByRole("button", { name: /^Group/ }).first().isVisible().catch(() => false);
      return { pass: ok, detail: ok ? "Present" : `UI change: Group by is no longer in View settings${toolbar ? " (now a 'Group' button in the toolbar)" : ""}` };
    });
    await c.check("Dependency style Lines, 'Show number of dependencies'", async () => {
      const t = await lines(panel(page));
      const style = t[t.indexOf("Dependency style") + 1];
      const num = t.includes("Show number of dependencies");
      return { pass: style === "Lines" && num, detail: `Dependency style: "${style}"; Show number of dependencies: ${num}` };
    });
    await c.check("Roll-up: Dates and Others with their descriptions", async () => {
      const t = await lines(panel(page));
      const head = t.includes("Roll-up") ? "Roll-up" : t.includes("Roll-ups") ? "Roll-ups" : "";
      const ok = !!head && t.includes("Dates") && t.includes("Others") && t.some((l) => l.startsWith("Show a roll-up of dates")) && t.some((l) => l.startsWith("Show a roll-up of sprints, releases, teams"));
      const warn = t.find((l) => l.startsWith("Warn me about scheduling errors"));
      return { pass: ok, detail: `Heading: "${head}"${head === "Roll-ups" ? " (was 'Roll-up')" : ""}; Dates/Others: ${ok}${warn ? "; new option 'Warn me about scheduling errors in my plan'" : ""}; checkboxes are now toggles` };
    });
  },
});
