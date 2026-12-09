// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #3, section "Create a form in Jira" (form builder of a "Bug report" form in a team-managed software space:
//          form fields on the left, Fields panel on the right; the Assignee field in the panel is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P33.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P33'
// Opens the builder of the "Bug report" form (id 10100, test data) in M0080 - SyncUp Platform (SYNC), a team-managed
// software space (stand-in for the lesson's own space), and outlines Assignee in the Fields panel. Nothing is dragged
// or edited, so the form is not changed.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { basicTweaks } from "../lib/b3-jreports";
import { builderChecks, fieldsPanel, openFormBuilder } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-13451-3",
  assetId: "AT14P33",
  title: "AUC-13451 #3 - Form builder with the Fields panel",
  product: "jira",

  async navigate(page, s) {
    await openFormBuilder(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
    const assignee = fieldsPanel(page).getByText("Assignee", { exact: true }).first().locator("xpath=ancestor::*[contains(@draggable,'true') or @role='button' or @role='listitem'][1]");
    const target = (await assignee.count()) ? assignee : fieldsPanel(page).getByText("Assignee", { exact: true }).first();
    await spotlight(page, target, { markers: false });
  },

  async checks(page, c) {
    await builderChecks(page, c);
  },
});
