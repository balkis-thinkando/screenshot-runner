// Lesson:  AUC-13154 - Explore work types, fields, and screens in company-managed spaces
//          https://community.atlassian.com/learning/lesson/explore-work-types-fields-and-screens-in-company-managed
// Image:   #1 (work item EO-2 "New-hire first engagement" open in a dialog over the Employee Onboarding board:
//          description, linked work items, Agents, and the Details panel)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14D7Y.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14D7Y'
// Opens EO-2, the lesson's work item, over the Employee Onboarding board. Nothing is edited. People get fake names.

import { runRecipe } from "../lib/recipe";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hidePromos } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { EO_BOARD, itemModalChecks, openItemOverBoard } from "../lib/b4-jspaces";

runRecipe({
  file: "AUC-13154-1",
  assetId: "AT14D7Y",
  title: "AUC-13154 #1 - Work item dialog with fields",
  product: "jira",

  async navigate(page, s) {
    await openItemOverBoard(page, s, EO_BOARD, "EO-2", "New-hire first engagement");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hidePromos(page);
    await jiraPeopleTweaks(page, s);
    await fakeBoardAvatars(page);
  },

  async checks(page, c) {
    await itemModalChecks(page, c, "EO-2", "New-hire first engagement", "EO-1");
  },
});
