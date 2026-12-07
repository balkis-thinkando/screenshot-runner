// Lesson:  AUC-13858 - Configure work types, fields, and layouts in team-managed spaces
//          https://community.atlassian.com/learning/lesson/configure-work-types-fields-and-layouts-in-team-managed-projects
// Image:   #1 (work item EO-4 "Continuous improvements" open in a dialog over the Employee Onboarding board)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14D1R.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14D1R'
// Opens EO-4, the lesson's work item, over the Employee Onboarding board. Nothing is edited. People get fake names.

import { runRecipe } from "../lib/recipe";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hidePromos } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { EO_BOARD, itemModalChecks, openItemOverBoard } from "../lib/b4-jspaces";

runRecipe({
  file: "AUC-13858-1",
  assetId: "AT14D1R",
  title: "AUC-13858 #1 - Work item dialog in a team-managed space",
  product: "jira",

  async navigate(page, s) {
    await openItemOverBoard(page, s, EO_BOARD, "EO-4", "Continuous improvements");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hidePromos(page);
    await jiraPeopleTweaks(page, s);
    await fakeBoardAvatars(page);
  },

  async checks(page, c) {
    await itemModalChecks(page, c, "EO-4", "Continuous improvements", "EO-1");
  },
});
