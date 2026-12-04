// Lesson:  AUC-13450 - Set up Jira for marketing teams
//          https://community.atlassian.com/learning/lesson/set-up-jira-for-marketing-teams
// Image:   #3 (Employee Onboarding board; the space's "..." menu is open with "Set space background" selected and the
//          Space background panel beside it: Unsplash photos, gradients, colors; button, item and panel outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P2W.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P2W'
// Opens the Employee Onboarding (EO) board, the lesson's team-managed business space, opens the space's "..." menu
// and hovers "Set space background" to open its panel. No photo, gradient or color is clicked, so the background
// does not change. The lesson's board has a blue gradient background; the test site's may differ. Cards are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { basicTweaks } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { visibleAreas } from "../lib/b3-jsm";
import { checkSpaceMenu, EO_BOARD, lines, openAndWait } from "../lib/b4-jspaces";

const actionsButton = (page: Page) => page.locator('[data-testid="navigation-project-action-menu.ui.themed-button"]').first();
/** "Set space background" (a button in the menu list that opens the theme picker; opening applies nothing). */
const bgItem = (page: Page) => page.locator('[data-testid="project-theme-components.ui.theme-picker.trigger"]').first();
/** The Space background panel next to the menu. */
const panel = (page: Page) => page.locator('[data-testid="project-theme-components.ui.theme-picker.popup-content.background-picker-wrapper"]').first();

runRecipe({
  file: "AUC-13450-3",
  assetId: "AT14P2W",
  title: "AUC-13450 #3 - Set space background panel",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, EO_BOARD, (p) => actionsButton(p), "Employee Onboarding board");
    await actionsButton(page).click();
    await bgItem(page).waitFor({ timeout: 15_000 });
    // The panel opens on click (hover does nothing); opening it does not change the background
    await bgItem(page).click();
    await panel(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(3_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await fakeBoardAvatars(page);
    await basicTweaks(page, s);
    await spotlightAreas(page, await visibleAreas([actionsButton(page), bgItem(page), panel(page)]));
  },

  mask: (page) => [page.locator('[data-testid="platform-board-kit.ui.card.card"]'), panel(page).locator("img")],

  async checks(page, c) {
    await checkSpaceMenu(c, page, ["Business space", "Team-managed"]);
    await c.check("Panel 'Space background' with Unsplash photos, Search, Previous/Next", async () => {
      const t = (await lines(panel(page))).join("\n");
      const search = await panel(page).getByPlaceholder("Search").or(panel(page).getByRole("searchbox")).first().isVisible().catch(() => false);
      const missing = [/Space background/, /PHOTOS BY|Photos by/i, /Unsplash/i, /Next/].filter((r) => !r.test(t)).map((r) => r.source);
      if (!search && !/Search/.test(t)) missing.push("Search");
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Panel sections Gradients and Colors", async () => {
      const t = (await lines(panel(page))).join("\n").toUpperCase();
      const g = t.indexOf("GRADIENTS");
      const col = t.search(/(SOLID )?COLOU?RS/);
      const notes = [col >= 0 && /SOLID COLOU?RS/.test(t) ? "'Colors' is now 'Solid colors'" : "", g >= 0 && col >= 0 && col < g ? "colors now come before gradients" : ""].filter(Boolean);
      return { pass: g >= 0 && col >= 0, detail: `Gradients: ${g >= 0}; Colors: ${col >= 0}${notes.length ? ` (UI change: ${notes.join("; ")})` : ""}` };
    });
  },
});
