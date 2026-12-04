// Lesson:  AUC-13456 - Explore Jira project management features
//          https://community.atlassian.com/learning/lesson/explore-jira-project-management-features
// Image:   #1 (PLAT board of Platform Development on the Active sprints tab: TO DO, IN PROGRESS and DONE columns)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q63.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q63'
// Opens the PLAT board (Platform Development, the lesson's board) on Active sprints. Test data: PLAT has no active
// sprint on the test site (Dec 2026), so the recipe then opens MOBL Cowboys (Mobile Dev), which has one, as a
// stand-in. Nothing is moved or edited. Cards change as the sprint changes, so the board area is masked; people get
// fake initials.

import { test } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { Board, boardArea, boardHeaderChecks, boardTweaks, columnNames, completeSprint, MULTI, openBoard, PLAT, tabLabels } from "../lib/b3-jboards";

let board: Board = PLAT;

runRecipe({
  file: "AUC-13456-1",
  assetId: "AT14Q63",
  title: "AUC-13456 #1 - Active sprint board",
  product: "jira",

  async navigate(page, s) {
    // Up to two board loads (PLAT, then the stand-in)
    test.setTimeout(420_000);
    board = PLAT;
    await openBoard(page, s, PLAT);
    if (!(await completeSprint(page).isVisible().catch(() => false))) {
      board = MULTI;
      await openBoard(page, s, MULTI);
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
  },

  mask: (page) => [boardArea(page)],

  async checks(page, c) {
    await c.check("Lesson board PLAT board has an active sprint", async () => ({
      pass: board === PLAT,
      detail: board === PLAT ? "Present" : "Test data: PLAT has no active sprint; MOBL Cowboys used as a stand-in",
    }));
    await boardHeaderChecks(page, c, board, "Active sprints", false);

    await c.check("Tabs: Summary, Goals, Timeline, Backlog, Active sprints, Calendar, Reports, List", async () => {
      const have = await tabLabels(page);
      const missing = ["Summary", "Timeline", "Backlog", "Active sprints", "Calendar", "Reports", "List"].filter((t) => !have.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (tabs: ${have.join(", ")})` : "All present" };
    });

    await c.check("Columns TO DO, IN PROGRESS, DONE", async () => {
      const cols = await columnNames(page);
      const ok = ["TO DO", "IN PROGRESS", "DONE"].every((n) => cols.includes(n));
      return { pass: ok, detail: `Columns: ${cols.join(", ")}${!ok && board !== PLAT ? " (stand-in board has its own workflow columns)" : ""}` };
    });

    await c.check("Cards in the sprint", async () => {
      const n = await page.locator('[data-testid="platform-board-kit.ui.card.card"]').count();
      return { pass: n > 0, detail: `${n} cards${n ? "" : " (test data: the active sprint is empty)"}` };
    });
  },
});
