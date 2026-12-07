// Lesson:  AUC-18940 - Set up Jira Service Management virtual agent AI
//          https://community.atlassian.com/learning/lesson/set-up-jira-service-management-virtual-agent-ai
// Image:   #3 (IT Support space settings > Knowledge base: intro, Embedded knowledge base table (Space, Who can view,
//          Who can edit, Action, Settings) with the IT Support space, Control article suggestions per request form; the
//          Add knowledge button outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/58fb3b5uu6n17gsc7k88l6b3665400u4.png
// Recipe:  public.screenshot_recipes where asset_id = '58fb3b5uu6n17gsc7k88l6b3665400u4'
// Opens IT Support (ITS) space settings > Knowledge base and outlines Add knowledge (never clicked).
// Needs test data (Dec 2026): no Confluence space is linked to ITS (External 0), so the table is replaced by
// "Help your customers help themselves". Article suggestions moved to their own tab.

import { runRecipe } from "../lib/recipe";
import { checkControl, checkTexts, mainArea, outline } from "../lib/b3-jsm";
import { checkKbLinked, openKbSettings, settingsTweaks, hideKbPromo } from "../lib/b4-jsm";

const addKnowledge = (page: import("@playwright/test").Page) => mainArea(page).getByRole("button", { name: "Add knowledge" }).first();

runRecipe({
  file: "AUC-18940-3",
  assetId: "58fb3b5uu6n17gsc7k88l6b3665400u4",
  title: "AUC-18940 #3 - Knowledge base settings with Add knowledge",
  product: "jira",

  navigate: (page, s) => openKbSettings(page, s),

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await hideKbPromo(page);
    await outline(page, addKnowledge(page));
  },

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs IT Support / Space settings, heading 'Knowledge base' with intro", page, ["IT Support", "Knowledge base", "Read more about different ways of adding knowledge"], mainArea(page));
    await checkControl(c, "'Add knowledge' button", page, "Add knowledge", mainArea(page));
    await checkKbLinked(c, page, "Embedded knowledge base table with the IT Support space (Who can view, Who can edit, Unlink)");
    await c.check("'Control article suggestions' on the page (per request form switches)", async () => {
      const v = await mainArea(page).getByText("Control article suggestions").first().isVisible().catch(() => false);
      const tab = await page.getByRole("tab", { name: /Article suggestions/ }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : tab ? "UI change: article suggestions moved to an 'Article suggestions' tab" : "Missing" };
    });
  },
});
