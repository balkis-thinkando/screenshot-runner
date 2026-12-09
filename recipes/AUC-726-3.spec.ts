// Lesson:  AUC-726 - Use Jira insights
//          https://community.atlassian.com/learning/lesson/use-jira-insights
// Image:   #3, section "Stay on target during your sprint" (active sprint board grouped by stories with the Sprint
//          insights panel open and Epic progress expanded; the insights button and the panel outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT12I9.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12I9'
// Opens the active sprint "Sprint 1 (test)" on board 324 with the Sprint insights panel open, as in AUC-726-1, scrolls
// the panel to Epic progress and outlines the insights button and the panel. Stand-in: the lesson's MOBL Cowboys
// board has no active sprint with work. The test sprint's work items have no epics, so Epic progress lists none
// (reported by a check). Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks } from "../lib/b3-jboards";
import { fakeBoardAssignees } from "../lib/b5-jplans";
import { insightsButton, insightsChecks, markInsightsPanel, openInsights } from "../lib/b5-jreports";

runRecipe({
  file: "AUC-726-3",
  assetId: "AT12I9",
  title: "AUC-726 #3 - Sprint insights with Epic progress",
  product: "jira",

  async navigate(page, s) {
    await openInsights(page, s);
    await page.getByText("Epic progress", { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
    await spotlightAreas(page, [insightsButton(page), await markInsightsPanel(page)]);
  },

  async checks(page, c) {
    const panel = await markInsightsPanel(page);
    await insightsChecks(page, c, panel);
    await c.check("Epic progress lists the sprint's epics with progress bars", async () => {
      const t = await panel.innerText().catch(() => "");
      const m = /working towards (\d+) epics?/.exec(t);
      return { pass: !!m && Number(m[1]) > 0, detail: m ? `${m[1]} epics` : "Needs test data: no epics in the test sprint" };
    });
  },
});
