// Lesson:  AUC-939 - Configure knowledge base access and permissions
//          https://community.atlassian.com/learning/lesson/configure-knowledge-base-access-and-permissions
// Image:   #3 (IT Support space settings > Knowledge base, External tab: Add knowledge, Search linked sources, All apps
//          filter, table Source name / Who can view / Who can edit / Action / Settings with the IT Support space; both
//          "Only Confluence users" dropdowns outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12O59S.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12O59S'
// Opens IT Support (ITS) space settings > Knowledge base and outlines the Who can view / Who can edit dropdowns (never
// opened). Needs test data (Dec 2026): no Confluence space is linked to ITS (External 0), so there are no dropdowns.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkControl, checkTexts, mainArea } from "../lib/b3-jsm";
import { areaRect, checkKbLinked, kbTable, openKbSettings, outlineRects, settingsTweaks, hideKbPromo } from "../lib/b4-jsm";

const pickers = (page: Page) => kbTable(page).locator("button, [role=combobox]").filter({ hasText: /users|Anyone/i });

runRecipe({
  file: "AUC-939-3",
  assetId: "AT12O59S",
  title: "AUC-939 #3 - Who can view and edit a linked knowledge base",
  product: "jira",

  navigate: (page, s) => openKbSettings(page, s),

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await hideKbPromo(page);
    await outlineRects(page, [await areaRect([pickers(page).first(), pickers(page).nth(1)])], { pad: 8 });
  },

  async checks(page, c) {
    await checkTexts(c, "Heading 'Knowledge base', tabs External, Internal, Article suggestions", page, ["Knowledge base", "External", "Internal", "Article suggestions"], mainArea(page));
    await checkControl(c, "'Add knowledge' button", page, "Add knowledge", mainArea(page));
    await checkKbLinked(c, page, "Linked IT Support space row (Source name, Who can view, Who can edit, Unlink, Settings)");
    await c.check("Who can view and Who can edit dropdowns ('Only Confluence users')", async () => {
      const n = await pickers(page).count();
      return { pass: n >= 2, detail: n >= 2 ? `${n} dropdowns` : "Test data: no linked space, so no dropdowns" };
    });
  },
});
