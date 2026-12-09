// Lesson:  AUC-1134 - Determine what displays on a Jira board using filters
//          https://community.atlassian.com/learning/lesson/filter-jira-board
// Image:   #6, section "Create quick filters" (Active sprints board with the custom filters shown as buttons under the
//          toolbar, "Mobile" applied (Quick filters 1); the Mobile button and the filtered cards are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12AP.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12AP'
// Opens board 324 "Nebula Software Squad" (M0029 - Launch Squad Space; test data: custom filter "Mobile", summary
// contains Android, watch or Bluetooth; stand-in for the PLAT board), ticks "Mobile" in the Custom filters menu (this
// only filters the view) and closes the menu. "Show custom filters" (a per-user preference) is not toggled, so the
// filters stay in the menu instead of showing as buttons.
// Test data: on 8 Dec 2026 the board showed no cards (board data returned 0 work items although the sprint holds 5).

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks, columns, filtersButton, openFiltersMenu } from "../lib/b3-jboards";
import { cards, NO_CARDS, openBoard324, fakeBoardAssignees } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-1134-6",
  assetId: "AT12AP",
  title: "AUC-1134 #6 - Board with the Mobile custom filter applied",
  product: "jira",

  async navigate(page, s) {
    await openBoard324(page, s);
    await openFiltersMenu(page);
    await page.locator('[data-testid="filters.common.ui.list.option"]').filter({ hasText: /^Mobile$/ }).first().click();
    await page.waitForTimeout(1_500);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
    await spotlightAreas(page, [filtersButton(page), [columns(page).first(), columns(page).last()]]);
  },

  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check("Custom filters button shows 1 filter applied", async () => {
      const t = (await filtersButton(page).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: /\b1$/.test(t), detail: `Button: "${t}" (the lesson's button is "Quick filters 1")` };
    });
    await c.check("Custom filters shown as buttons under the toolbar (Mobile selected)", async () => {
      const chip = await page.getByRole("button", { name: "Mobile", exact: true }).or(page.getByRole("checkbox", { name: "Mobile" })).first().isVisible().catch(() => false);
      return { pass: chip, detail: chip ? "Present" : "Not shown: 'Show custom filters' in the Custom filters menu is off (a per-user preference, not changed by the recipe)" };
    });
    await c.check("Clear filters link", async () => {
      const ok = await page.getByRole("button", { name: /Clear filters/ }).first().isVisible().catch(() => false);
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
    await c.check("Only the Mobile work items remain on the board", async () => {
      const n = await cards(page).count();
      return { pass: n > 0, detail: n ? `${n} cards` : `No cards: ${NO_CARDS}` };
    });
  },
});
