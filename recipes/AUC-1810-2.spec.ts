// Lesson:  AUC-1810 - Configure your Jira planning view
//          https://community.atlassian.com/learning/lesson/configure-jira-planning-view
// Image:   #2, section "Create or update a view" (plan Timeline with the saved views menu open: Saved views, Basic view,
//          Dependencies, Capacity view, Top-level view, Read more about saved views, Manage saved views, Create a new
//          view; the button and menu are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/4ga486ml5lt1t5olrqmhovo6nym1b58o
// Recipe:  public.screenshot_recipes where asset_id = '4ga486ml5lt1t5olrqmhovo6nym1b58o'
// Opens "Platform delivery plan (test)" (plan 79, test data, with the extra saved view "Release planning view (test)")
// on its Timeline and opens the saved views menu. No view is picked, created or saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { lines } from "../lib/b4-jspaces";
import { openPlan79, plan79HeaderChecks, planTweaks, plan5Ui } from "../lib/b5-jplans";

const menu = (page: Page) => page.locator(plan5Ui.viewMenu).first();

runRecipe({
  file: "AUC-1810-2",
  assetId: "4ga486ml5lt1t5olrqmhovo6nym1b58o",
  title: "AUC-1810 #2 - Plan saved views menu",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await page.locator(plan5Ui.viewSwitcher).click();
    await menu(page).getByText("Create a new view").waitFor({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    await spotlightAreas(page, [[page.locator(plan5Ui.viewSwitcher), menu(page)]]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await c.check("Menu 'Saved views': Basic view, Dependencies, Capacity view, Top-level view", async () => {
      const t = await lines(menu(page));
      const missing = ["Saved views", "Basic view", "Dependencies", "Capacity view", "Top-level view"].filter((v) => !t.includes(v));
      const extra = t.filter((v) => v.endsWith("(test)"));
      return { pass: !missing.length, detail: `${missing.length ? `Missing: ${missing.join(", ")}` : "All present"}${extra.length ? `; plus test view ${extra.join(", ")}` : ""}` };
    });
    await c.check("Menu links: Read more about saved views, Manage saved views, Create a new view", async () => {
      const t = await lines(menu(page));
      const missing = ["Read more about saved views", "Manage saved views", "Create a new view"].filter((v) => !t.includes(v));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Current view highlighted in the menu", async () => {
      const cur = (await page.locator(plan5Ui.viewSwitcher).innerText()).trim();
      const sel = await menu(page).locator('[aria-current="true"], [aria-checked="true"], [aria-selected="true"]').allInnerTexts();
      return { pass: sel.some((t) => t.trim() === cur), detail: `Button: "${cur}"; highlighted: ${sel.map((t) => t.trim()).join(", ") || "none"}` };
    });
  },
});
