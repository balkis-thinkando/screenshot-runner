// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #5, section "Create a form in Jira" (form builder of a "Bug report" form; the "open form" icon next to the
//          lock and share icons is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P8I.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P8I'
// Opens the builder of the "Bug report" form (id 10100, test data) in M0080 - SyncUp Platform (SYNC) and outlines
// the Preview (open in a new tab) button. Nothing is clicked or edited.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { basicTweaks } from "../lib/b3-jreports";
import { builderButton, builderChecks, openFormBuilder } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-13451-5",
  assetId: "AT14P8I",
  title: "AUC-13451 #5 - Form builder open form button",
  product: "jira",

  async navigate(page, s) {
    await openFormBuilder(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
    await spotlight(page, builderButton(page, /^Preview/), { markers: false });
  },

  async checks(page, c) {
    await c.check("Form header icons: lock (access), share, open form (Preview, new tab), more actions", async () => {
      const lock = await builderButton(page, /^(Limited|Open|Restricted|Access)/).isVisible().catch(() => false);
      const share = await builderButton(page, /^Share$/).isVisible().catch(() => false);
      const open = await builderButton(page, /^Preview/).isVisible().catch(() => false);
      const more = await builderButton(page, /^More actions for Bug report/).isVisible().catch(() => false);
      return { pass: lock && share && open && more, detail: `Lock: ${lock}; share: ${share}; open (Preview): ${open}; more: ${more}` };
    });
    await builderChecks(page, c);
  },
});
