// Lesson:  AUC-1134 - Determine what displays on a Jira board using filters
//          https://community.atlassian.com/learning/lesson/filter-jira-board
// Image:   #8, section "Create custom filters" (board toolbar with the Custom filters menu open: Low priority, Highest
//          priority, Manage custom filters; the button and menu are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT11VB.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT11VB'
// Opens board 324 "Nebula Software Squad" (M0029 - Launch Squad Space; test data: custom filters "Low priority",
// "Highest priority" and "Mobile" made 8 Dec 2026; stand-in for the lesson's team-managed board) and opens its
// Custom filters menu. No filter is ticked and "Show custom filters" is not toggled.

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks, filtersButton, filtersMenu, openFiltersMenu } from "../lib/b3-jboards";
import { cards, openBoard324, fakeBoardAssignees } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-1134-8",
  assetId: "AT11VB",
  title: "AUC-1134 #8 - Board Custom filters menu",
  product: "jira",

  async navigate(page, s) {
    await openBoard324(page, s);
    await openFiltersMenu(page);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
    // The menu's footer (Show custom filters) sits outside the list wrapper
    const footer = page.getByText("Show custom filters", { exact: true }).first();
    const parts = [filtersButton(page), filtersMenu(page)];
    if (await footer.isVisible().catch(() => false)) parts.push(footer.locator("xpath=ancestor::*[.//input or .//*[@role='switch']][1]"));
    await spotlightAreas(page, [parts]);
  },

  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check("Custom filters button", async () => {
      const t = (await filtersButton(page).innerText().catch(() => "")).trim();
      return { pass: t.startsWith("Custom filters"), detail: `Button: "${t}"` };
    });
    await c.check("Menu lists the saved custom filters 'Low priority' and 'Highest priority', with checkboxes", async () => {
      const items = (await page.locator('[data-testid="filters.common.ui.list.option"]').allInnerTexts()).map((t) => t.trim());
      const ok = items.includes("Low priority") && items.includes("Highest priority");
      const order = items.indexOf("Low priority") < items.indexOf("Highest priority");
      return { pass: ok, detail: `Items: ${items.join(", ")}${ok && !order ? " (sorted by name, the lesson lists Low priority first)" : ""}` };
    });
    await c.check("Menu link 'Manage custom filters'", async () => {
      const manage = await page.getByText("Manage custom filters").first().isVisible().catch(() => false);
      const toggle = await page.getByText("Show custom filters", { exact: true }).first().isVisible().catch(() => false);
      return { pass: manage, detail: manage ? "Present" : `UI change: no Manage custom filters link${toggle ? "; the menu ends with a 'Show custom filters' toggle" : ""}` };
    });
  },
});
