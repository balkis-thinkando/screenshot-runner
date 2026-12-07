// Lesson:  AUC-1697 - Plan with a Jira effort estimate
//          https://community.atlassian.com/learning/lesson/plan-with-a-jira-effort-estimate
// Image:   #1 (Active sprints board of a scrum space, To Do / In Progress / Done, each card with its story point
//          estimate; nothing is outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/d5v16877e145g5q76206g6s2hh2cu2nh.png
// Recipe:  public.screenshot_recipes where asset_id = 'd5v16877e145g5q76206g6s2hh2cu2nh'
// Opens the TH board (M0004 - Team Horizon: scrum, active sprint with To Do / In Progress / Done; the lesson's AP
// board of Acme Product is not on the test site). Read only. Cards change as people work on the sprint, so the board
// area is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { boardArea, boardHeaderChecks, boardTweaks, columnNames, openBoard, SCRUM } from "../lib/b3-jboards";
import { slow } from "../lib/b4-jadmin";

const cards = (page: Page) => page.locator('[data-testid="platform-board-kit.ui.card.card"]:visible');

runRecipe({
  file: "AUC-1697-1",
  assetId: "d5v16877e145g5q76206g6s2hh2cu2nh",
  title: "AUC-1697 #1 - Active sprint board with estimates",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openBoard(page, s, SCRUM);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
  },

  mask: (page) => [boardArea(page)],

  async checks(page, c) {
    await boardHeaderChecks(page, c, SCRUM, "Active sprints", false);

    await c.check("Columns TO DO, IN PROGRESS, DONE", async () => {
      const cols = await columnNames(page);
      const ok = ["TO DO", "IN PROGRESS", "DONE"].every((n) => cols.includes(n));
      return { pass: ok, detail: `Columns: ${cols.join(", ") || "none"}` };
    });

    await c.check("Cards show a story point estimate badge", async () => {
      const n = await cards(page).count();
      if (!n) return { pass: false, detail: "No cards on the board (test data: empty sprint?)" };
      const texts = await cards(page).allInnerTexts();
      const withEstimate = texts.filter((t) => t.split("\n").some((l) => /^\d+(\.\d+)?$/.test(l.trim()))).length;
      return { pass: withEstimate > 0, detail: `${withEstimate} of ${n} cards show an estimate${withEstimate ? "" : " (test data: no estimates, or the estimate field is hidden on cards)"}` };
    });
  },
});
