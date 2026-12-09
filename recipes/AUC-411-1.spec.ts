// Lesson:  AUC-411 - Use automation in Confluence
//          https://community.atlassian.com/learning/lesson/use-automation-in-confluence
// Image:   #1, a page in edit mode with a Smart Button ("Send to manager") selected and its rule panel on the
//          right: Name your button, When "Smart button is clicked", Then "Change page status" and "Send email"
//          (button and panel outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT137L.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT137L'
// Opens the editor of the SyncUp page "Campaign brief review" (id 4685827, test data recreated on learning-cuoe 8 Dec 2026 with the
// owner's OK): it has a "Send to manager" Smart Button whose rule changes the page status to Ready for review and
// sends an email. The recipe selects the button and opens its rule panel; nothing is published or clicked to run.

import { Page } from "@playwright/test";
import { Blocked, runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { editor, fakeByline, hideBackToTop } from "../lib/b2-editor";
import { openSignedIn } from "../lib/jira";
import { dimAreas } from "../lib/b3-conf";

/** SyncUp page with a Smart Button (test data, 7 Dec 2026). */
const SMART_PAGE = { space: "SyncUp", id: "4685827" };

async function openEditor(page: Page, s: Parameters<typeof openSignedIn>[1]) {
  await openSignedIn(page, s, `/wiki/spaces/${SMART_PAGE.space}/pages/edit-v2/${SMART_PAGE.id}`);
  await page.locator(editor).first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(3_000);
  if (await page.locator('[role="dialog"]').first().isVisible().catch(() => false)) await page.keyboard.press("Escape");
}

const smartButton = (page: Page) =>
  page.locator('[data-extension-key*="smart-button"], [data-testid*="smart-button"], [extensionkey*="smart-button"]').first();
const panel = (page: Page) => page.locator('[role="complementary"], [data-testid*="context-panel"]').filter({ hasText: "Name your button" }).first();

runRecipe({
  file: "AUC-411-1",
  assetId: "AT137L",
  title: "AUC-411 #1 - Smart Button rule panel in the editor",
  product: "confluence",

  async navigate(page, s) {
    await openEditor(page, s);
    if (!(await smartButton(page).isVisible().catch(() => false)))
      throw new Blocked("Test data: the Smart Button on SyncUp page 4685827 is missing");
    // Select the button, then use its own toolbar's Edit (data-testid extension-toolbar-edit-button), never a
    // page-level Edit button (that opens "Edit space name and icon"). The "Smart button" label above the button
    // (tooltip "Configure Smart button") selects it when a plain click does not.
    const edit = page.getByTestId("extension-toolbar-edit-button").first();
    await smartButton(page).click();
    if (!(await edit.waitFor({ timeout: 5_000 }).then(() => true).catch(() => false))) {
      await page.getByText("Smart button", { exact: true }).first().click();
      await edit.waitFor({ timeout: 10_000 });
    }
    await edit.click();
    await panel(page).waitFor({ timeout: 20_000 });
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await dimAreas(page, [smartButton(page), panel(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Rule panel: Name your button, When, Then", async () => {
      const text = await panel(page).innerText().catch(() => "");
      const missing = ["Name your button", "When", "Then"].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Trigger: Smart button is clicked", async () => {
      const v = (await panel(page).innerText().catch(() => "")).includes("Smart button is clicked");
      return { pass: v, detail: v ? "Present" : "Trigger not shown" };
    });
  },
});
