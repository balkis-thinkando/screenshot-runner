// Lesson:  AUC-383 - Update work items in Jira
//          https://community.atlassian.com/learning/lesson/edit-issue-in-jira
// Image:   #2, section "Add attachments to work items" (work item view; the Attachments section with one file
//          outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT128X.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT128X'
// Opens work item M0003-1 (ITEMS.timeAndFiles), which has attachments (the lesson's EO-1 has none on the test site),
// scrolls the Attachments section into view and outlines it. Nothing is saved.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { checkTexts, itemTweaks, ITEMS, markBlock, openItem, scrollItemTo } from "../lib/b5-jreports";

const I = ITEMS.timeAndFiles;
const attachments = (page: import("@playwright/test").Page) => markBlock(page, "Attachments", /Date added/, "attachments", 500);

runRecipe({
  file: "AUC-383-2",
  assetId: "AT128X",
  title: "AUC-383 #2 - Attachments section",
  product: "jira",

  async navigate(page, s) {
    await openItem(page, s, I);
    await scrollItemTo(page, await attachments(page), 430);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    await spotlight(page, await attachments(page), { markers: false });
  },

  async checks(page, c) {
    const a = await attachments(page);
    await checkTexts(c, "Attachments section: heading, All filter, Name and Date added columns", a, ["Attachments", "All", "Name", "Date added"]);
    await c.check("At least one attachment listed", async () => {
      const t = await a.innerText().catch(() => "");
      const files = (t.match(/\.(png|jpe?g|docx?|pdf|txt)\b/gi) ?? []).length;
      return { pass: files > 0, detail: `${files} files` };
    });
    await c.check("Add attachment and more actions buttons in the section header", async () => {
      const add = await a.getByRole("button", { name: /Add attachment/i }).first().isVisible().catch(() => false);
      const more = await a.getByRole("button", { name: /More actions for attachments/i }).first().isVisible().catch(() => false);
      return { pass: add && more, detail: `Add: ${add}; more actions: ${more}` };
    });
  },
});
