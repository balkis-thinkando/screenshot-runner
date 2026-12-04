// Lesson:  AUC-937 - How do I use Confluence as a knowledge base?
//          https://community.atlassian.com/learning/lesson/how-do-i-use-confluence-as-a-knowledge-base
// Image:   #2 (IT Support space settings > Knowledge base: tabs External 1 / Internal 0, Embedded knowledge base with
//          Add knowledge, Search linked sources, table Space / Who can view (All logged-in users) / Who can edit / Action
//          (Unlink) / Settings with the IT Support space, Control article suggestions; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/200w18qyqet0trndm63e05w4bh0dr5u8.png
// Recipe:  public.screenshot_recipes where asset_id = '200w18qyqet0trndm63e05w4bh0dr5u8'
// Opens IT Support (ITS) space settings > Knowledge base. Nothing is linked, unlinked or changed.
// Needs test data (Dec 2026): no Confluence space is linked to ITS (External 0).

import { runRecipe } from "../lib/recipe";
import { checkControl, checkTexts, mainArea } from "../lib/b3-jsm";
import { checkKbLinked, openKbSettings, settingsTweaks, hideKbPromo } from "../lib/b4-jsm";

runRecipe({
  file: "AUC-937-2",
  assetId: "200w18qyqet0trndm63e05w4bh0dr5u8",
  title: "AUC-937 #2 - Knowledge base settings with a linked space",
  product: "jira",

  navigate: (page, s) => openKbSettings(page, s),
  async tweak(page, s) {
    await settingsTweaks(page, s);
    await hideKbPromo(page);
  },

  async checks(page, c) {
    await checkTexts(c, "Heading 'Knowledge base' and intro 'Create or link a knowledge connection'", page, ["Knowledge base", "Create or link a knowledge connection"], mainArea(page));
    await c.check("Tabs External and Internal with counts", async () => {
      const e = await page.getByRole("tab", { name: /External/ }).first().isVisible().catch(() => false);
      const i = await page.getByRole("tab", { name: /Internal/ }).first().isVisible().catch(() => false);
      return { pass: e && i, detail: `External: ${e}; Internal: ${i}` };
    });
    await checkControl(c, "'Add knowledge' button", page, "Add knowledge", mainArea(page));
    await checkKbLinked(c, page, "IT Support space linked: Who can view / Who can edit dropdowns, Unlink, Settings");
    await checkTexts(c, "'Embedded knowledge base' and 'Search linked sources'", page, ["Embedded knowledge base", "Search linked sources"], mainArea(page), "Test data or UI change. ");
  },
});
