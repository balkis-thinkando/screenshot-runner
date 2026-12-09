// Lesson:  AUC-1696 - Use card colors on a Jira board
//          https://community.atlassian.com/learning/lesson/use-jira-card-colors
// Image:   #1, section "Configure card colors" (Active sprints board with a colored bar on the left of each card,
//          by priority; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/edcjk1h7768138mu85420k85y0y5ay3c.png
// Recipe:  public.screenshot_recipes where asset_id = 'edcjk1h7768138mu85420k85y0y5ay3c'
// Opens the Active sprints board of board 324 "Nebula Software Squad" (M0029 - Launch Squad Space; test data: card
// colors by Priority, active "Sprint 1 (test)" with 5 Medium work items; stand-in for "AP board"). Nothing is changed.
// Test data: on 8 Dec 2026 the board showed no cards (board data returned 0 work items although the sprint holds 5);
// all 5 work items are Medium, so all bars would be the same orange (the lesson shows several priorities).

import { runRecipe } from "../lib/recipe";
import { lines } from "../lib/b4-jspaces";
import { boardTweaks, columnNames, completeSprint, groupButton, selectedTab } from "../lib/b3-jboards";
import { BOARD324, cards, NO_CARDS, openBoard324, fakeBoardAssignees } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-1696-1",
  assetId: "edcjk1h7768138mu85420k85y0y5ay3c",
  title: "AUC-1696 #1 - Board cards with priority colors",
  product: "jira",

  async navigate(page, s) {
    await openBoard324(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
  },

  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check(`Board header: Spaces / ${BOARD324.space}, ${BOARD324.name}, Active sprints tab`, async () => {
      const t = await lines(page.locator('[data-testid="page-layout.main"], main').first());
      const ok = t.includes(BOARD324.name) && t.includes(BOARD324.space);
      const tab = await selectedTab(page);
      return { pass: ok && tab === "Active sprints", detail: `Board name and space: ${ok}; selected tab: "${tab}"` };
    });
    await c.check("Columns TO DO, IN PROGRESS, DONE; Complete sprint; Group button", async () => {
      const cols = await columnNames(page);
      const complete = await completeSprint(page).isVisible().catch(() => false);
      const group = (await groupButton(page).innerText().catch(() => "")).trim();
      const ok = ["TO DO", "IN PROGRESS", "DONE"].every((x) => cols.includes(x)) && complete && !!group;
      return { pass: ok, detail: `Columns: ${cols.join(", ")}; Complete sprint: ${complete}; group: "${group}"` };
    });
    await c.check("Cards with a colored bar on the left (card colors by priority)", async () => {
      const n = await cards(page).count();
      if (!n) return { pass: false, detail: `No cards: ${NO_CARDS}` };
      const colored = await cards(page).evaluateAll((els) =>
        els.filter((el) => {
          const all = [el, ...Array.from(el.querySelectorAll<HTMLElement>("*"))].slice(0, 40);
          return all.some((e) => {
            const st = getComputedStyle(e);
            const before = getComputedStyle(e, "::before");
            const bar = (w: string, col: string) => parseFloat(w) >= 3 && col !== "rgba(0, 0, 0, 0)";
            return bar(st.borderLeftWidth, st.borderLeftColor) || (before.content !== "none" && parseFloat(before.width) >= 3 && parseFloat(before.width) <= 8 && before.backgroundColor !== "rgba(0, 0, 0, 0)");
          });
        }).length,
      );
      return { pass: colored === n, detail: `${colored} of ${n} cards have a color bar` };
    });
  },
});
