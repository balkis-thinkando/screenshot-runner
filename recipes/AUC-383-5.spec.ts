// Lesson:  AUC-383 - Update work items in Jira
//          https://community.atlassian.com/learning/lesson/edit-issue-in-jira
// Image:   #5, section "What relationship can work items have?" (work item view with Attachments, Child work items
//          and the Linked work items section outlined: Relationship, Work and Priority columns)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12AH.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12AH'
// Opens work item MOBL-8 (ITEMS.filesAndLinks), which has an attachment and two linked work items (the lesson's EO-1
// has neither on the test site), scrolls the Linked work items section into view and outlines it. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { checkTexts, itemTweaks, ITEMS, markBlock, openItem, scrollItemTo } from "../lib/b5-jreports";

const I = ITEMS.filesAndLinks;
const linked = (page: Page) => markBlock(page, "Linked work items", /MOBL-\d+/, "linked", 500);

runRecipe({
  file: "AUC-383-5",
  assetId: "AT12AH",
  title: "AUC-383 #5 - Linked work items section",
  product: "jira",

  async navigate(page, s) {
    await openItem(page, s, I);
    await scrollItemTo(page, await linked(page), 560);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    await spotlight(page, await linked(page), { markers: false });
  },

  async checks(page, c) {
    const l = await linked(page);
    await c.check("Attachments section above, with an attachment", async () => {
      const t = await page.locator("main, [role=main]").first().innerText().catch(() => "");
      const ok = /Attachments\s*\n?\s*1?/.test(t) && /Date added/.test(t);
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
    await c.check("Linked work items as a table: Relationship, Work, Priority columns", async () => {
      const t = await l.innerText().catch(() => "");
      const table = /Relationship/.test(t) && /Work/.test(t) && /Priority/.test(t);
      return { pass: table, detail: table ? "Table" : `UI change or layout: shown as a list grouped by link type (${/is blocked by|blocks|relates to/.exec(t)?.[0] ?? "no link type"})` };
    });
    await checkTexts(c, "Two linked work items with link type", l, [/is blocked by|blocks|relates to/, /MOBL-4/, /MOBL-12/]);
    await c.check("Add (+) button in the section header", async () => {
      const v = await l.getByRole("button", { name: /Add linked work item|Link a work item|Link work item/i }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
