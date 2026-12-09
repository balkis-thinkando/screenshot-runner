// Lesson:  AUC-726 - Use Jira insights
//          https://community.atlassian.com/learning/lesson/use-jira-insights
// Image:   #1, section "Discover insights as you work" (active sprint board with the Sprint insights panel open; the
//          insights button and the panel outlined, an arrow between them)
//          https://dam-cdn.atl.orangelogic.com/public/AT14QA3.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QA3'
// Opens the active sprint "Sprint 1 (test)" on board 324 (Nebula Software Squad, LSS29; test data added 8 Dec 2026)
// with the Sprint insights panel open, and outlines the insights button and the panel. Stand-in: the lesson's
// "Learning Content Design" board does not exist on the test site. The test sprint has no estimates or progress, so
// the panel shows its empty states (reported by checks). Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks } from "../lib/b3-jboards";
import { fakeBoardAssignees } from "../lib/b5-jplans";
import { insightsButton, insightsChecks, markInsightsPanel, openInsights } from "../lib/b5-jreports";

runRecipe({
  file: "AUC-726-1",
  assetId: "AT14QA3",
  title: "AUC-726 #1 - Sprint insights panel",
  product: "jira",

  async navigate(page, s) {
    await openInsights(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await fakeBoardAssignees(page);
    await spotlightAreas(page, [insightsButton(page), await markInsightsPanel(page)]);
  },

  async checks(page, c) {
    await c.check("Sprint insights button selected in the board toolbar", async () => {
      const v = await insightsButton(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await insightsChecks(page, c, await markInsightsPanel(page));
  },
});
