// Lesson:  AUC-1396 - Link a Confluence page to a Jira work item
//          https://community.atlassian.com/learning/lesson/link-confluence-page-to-jira-ticket
// Image:   #2, section "Link content between Jira and Confluence" (a Jira work item with a Confluence page in its
//          Attachments section; the section outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12ZM.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12ZM'
// Opens SYNC-5 and scrolls to its Attachments section. Test data: the requirements page "Mobile app launch requirements
// (test)" (SyncUp) mentions SYNC-5, so Jira lists it under Attachments (batch 5 test data, 8 Dec 2026). The added
// date is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { jiraPeopleTweaks, openWorkItem } from "../lib/b2-jira";
import { dimAreas } from "../lib/b3-conf";
import { markCommonBox } from "../lib/b4-cspace";
import { B5, fontsReady, ME, SYNC_ITEM, failFast, fakeMe } from "../lib/b5-conf";

const heading = (page: Page) => page.getByRole("heading", { name: /Attachments/ }).first();
const pageRow = (page: Page) => page.getByText(B5.requirements.title, { exact: true }).first();
const section = (page: Page) => page.locator('[data-screenshot-area="attachments"]');

runRecipe({
  file: "AUC-1396-2",
  assetId: "AT12ZM",
  title: "AUC-1396 #2 - Confluence page under Attachments of a work item",
  product: "jira",

  async navigate(page, s) {
    failFast(page);
    await openWorkItem(page, s, SYNC_ITEM.key, SYNC_ITEM.summary);
    await pageRow(page).waitFor({ timeout: 30_000 });
    await heading(page).evaluate((h) => h.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(2_000);
    await fontsReady(page);
  },

  async tweak(page, s) {
    await fakeMe(page, page, s);
    await jiraPeopleTweaks(page, s, ME);
    await markCommonBox(page, [heading(page), pageRow(page)], "attachments");
    await dimAreas(page, [section(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [section(page).getByText(/^[A-Z][a-z]{2} \d{2}, \d{4}$/)],

  async checks(page, c) {
    await c.check("Attachments heading with a count", async () => {
      const t = (await heading(page).innerText()).replace(/Collapse Attachments/, "").replace(/\s+/g, " ").trim();
      const count = await heading(page).locator("xpath=following::*[normalize-space(.)='1'][1]").isVisible().catch(() => false);
      return { pass: t === "Attachments" && count, detail: `Heading: ${t}; count shown: ${count}` };
    });

    await c.check("Filter showing All (lesson: an All dropdown)", async () => {
      const radios = (await section(page).getByRole("radio").allInnerTexts().catch(() => [])).map((t) => t.trim()).filter(Boolean);
      const all = await section(page).getByRole("radio", { name: "All", exact: true }).or(section(page).getByRole("button", { name: /^All/ })).first().isVisible().catch(() => false);
      // The lesson shows one "All" dropdown; a row of filter buttons is a UI change
      return { pass: all && !radios.length, detail: radios.length ? `Filter is now a row of buttons: ${radios.join(", ")} (lesson: one All dropdown)` : `All filter: ${all}` };
    });

    await c.check("Add and more actions buttons", async () => {
      const add = await page.getByRole("button", { name: "Add Attachment" }).isVisible().catch(() => false);
      const more = await page.getByRole("button", { name: "More actions for attachments" }).isVisible().catch(() => false);
      return { pass: add && more, detail: `Add: ${add}; More actions: ${more}` };
    });

    await c.check("Columns Name and Date added", async () => {
      const name = await section(page).getByRole("button", { name: "Name", exact: true }).or(section(page).getByText("Name", { exact: true })).first().isVisible().catch(() => false);
      const date = await section(page).getByText("Date added").first().isVisible().catch(() => false);
      return { pass: name && date, detail: `Name: ${name}; Date added: ${date}` };
    });

    await c.check("The Confluence page is listed with a page icon", async () => {
      const v = await pageRow(page).isVisible();
      const icon = await section(page).getByRole("row").filter({ hasText: B5.requirements.title }).locator("svg, img, [role=img]").count().catch(() => 0);
      return { pass: v && icon > 0, detail: `Page listed: ${v}; icons in its row: ${icon}` };
    });
  },
});
