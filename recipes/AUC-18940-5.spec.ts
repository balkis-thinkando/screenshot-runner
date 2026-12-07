// Lesson:  AUC-18940 - Set up Jira Service Management virtual agent AI
//          https://community.atlassian.com/learning/lesson/set-up-jira-service-management-virtual-agent-ai
// Image:   #5 (AI answers page with the "Activate Atlassian Intelligence answers for your virtual service agent?" dialog:
//          warning text, "Read more about Atlassian Intelligence answers", Cancel and Activate)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/84d6t3g3ogpb682ixj156xu36r2b345n.png
// Recipe:  public.screenshot_recipes where asset_id = '84d6t3g3ogpb682ixj156xu36r2b345n'
// Opens IT Support (ITS) space settings > Virtual service agent > AI answers and clicks the off switch, which only opens
// the confirm dialog. Activate is never clicked; the dialog stays open for the capture and closes with the page.
// Blocked (Dec 2026): ITS has no linked knowledge base, so the page has no switch and the dialog cannot be opened.

import { Page } from "@playwright/test";
import { Blocked, runRecipe } from "../lib/recipe";
import { checkControl, checkTexts } from "../lib/b3-jsm";
import { aiAnswersSwitch, openAiAnswers, settingsTweaks } from "../lib/b4-jsm";

const dialog = (page: Page) => page.getByRole("dialog").or(page.getByRole("alertdialog")).filter({ hasText: /Activate/ }).first();

runRecipe({
  file: "AUC-18940-5",
  assetId: "84d6t3g3ogpb682ixj156xu36r2b345n",
  title: "AUC-18940 #5 - Activate AI answers confirmation",
  product: "jira",
  keepPopups: true,

  async navigate(page, s) {
    await openAiAnswers(page, s);
    const sw = aiAnswersSwitch(page);
    if (!(await sw.isVisible().catch(() => false))) throw new Blocked("Needs test data: no knowledge base linked to ITS, so AI answers has no switch to open the confirm dialog");
    // Only an off switch opens the confirmation; an on switch would turn the feature off at once
    if (await sw.isChecked()) throw new Blocked("AI answers is already on in ITS: clicking the switch would turn it off");
    await sw.click();
    await dialog(page).waitFor({ timeout: 20_000 });
    await page.mouse.move(1279, 799);
  },

  tweak: (page, s) => settingsTweaks(page, s),

  async checks(page, c) {
    await checkTexts(c, "Dialog title 'Activate Atlassian Intelligence answers for your virtual service agent?'", page, ["Activate Atlassian Intelligence answers for your virtual service agent?"], dialog(page));
    await checkTexts(c, "Warning: begins working immediately in your portal and other customer-facing channels", page, ["This will begin working immediately in your portal"], dialog(page));
    await checkTexts(c, "'Read more about Atlassian Intelligence answers' link", page, ["Read more about Atlassian Intelligence answers"], dialog(page));
    await checkControl(c, "Buttons Cancel and Activate", page, /^(Cancel)$/, dialog(page));
    await checkControl(c, "Activate button", page, /^Activate$/, dialog(page));
  },
});
