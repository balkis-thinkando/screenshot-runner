// Lesson:  AUC-693 - Customize card layouts for a Jira board
//          https://community.atlassian.com/learning/lesson/jira-customize-card-layout
// Image:   #1, section "Configure the work item card layout" (Active sprints board; one card shows extra fields:
//          Fix version, Approvers, Label, with callouts; the card is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT128W.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT128W'
// Opens the Active sprints board of board 324 "Nebula Software Squad" (M0029 - Launch Squad Space; test data: card
// layout extra fields Due date and Start date for Active sprints, active "Sprint 1 (test)"; stand-in for the PLAT
// board) and outlines the first card. Nothing is changed.
// Test data: on 8 Dec 2026 the board showed no cards (board data returned 0 work items although the sprint holds 5),
// and the sprint's work items have no start or due dates, so the extra fields would be empty.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { lines } from "../lib/b4-jspaces";
import { boardTweaks, selectedTab } from "../lib/b3-jboards";
import { BOARD324, cards, NO_CARDS, openBoard324, fakeBoardAssignees } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-693-1",
  assetId: "AT128W",
  title: "AUC-693 #1 - Board card with extra fields",
  product: "jira",

  async navigate(page, s) {
    await openBoard324(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
    if (await cards(page).count()) await spotlight(page, cards(page).first(), { markers: false });
  },

  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check(`Board ${BOARD324.name}, Active sprints tab`, async () => {
      const t = await lines(page.locator('[data-testid="page-layout.main"], main').first());
      const tab = await selectedTab(page);
      return { pass: t.includes(BOARD324.name) && tab === "Active sprints", detail: `Board name: ${t.includes(BOARD324.name)}; selected tab: "${tab}"` };
    });
    await c.check("Cards in the active sprint", async () => {
      const n = await cards(page).count();
      return { pass: n > 0, detail: n ? `${n} cards` : NO_CARDS };
    });
    await c.check("A card shows extra fields between the summary and the key (card layout)", async () => {
      const n = await cards(page).count();
      if (!n) return { pass: false, detail: `No cards: ${NO_CARDS}` };
      const extra = await cards(page).evaluateAll((els) =>
        els.filter((el) => el.querySelectorAll('[data-testid*="extra-field"], [data-testid*="extraField"], [data-testid*="extra_field"]').length > 0).length,
      );
      return { pass: extra > 0, detail: extra ? `${extra} cards with extra fields` : "Test data: no card shows extra fields (the sprint's work items have no start or due dates)" };
    });
  },
});
