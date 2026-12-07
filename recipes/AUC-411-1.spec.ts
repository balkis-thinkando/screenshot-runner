// Lesson:  AUC-411 - Use automation in Confluence
//          https://community.atlassian.com/learning/lesson/use-automation-in-confluence
// Image:   #1, a page in edit mode with a Smart Button ("Send to manager") selected and its rule panel on the
//          right: Name your button, When "Smart button is clicked", Then "Change page status" and "Send email"
//          (button and panel outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT137L.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT137L'
// Opens the editor of the SyncUp "Engineering onboarding guide" and looks for a Smart Button. Inserting one would
// change the page draft, so the recipe never does: without a page that already has a Smart Button the run is
// blocked (test data). With one, it selects the button and opens its rule panel (nothing is published).

import { Page } from "@playwright/test";
import { Blocked, runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { fakeByline, hideBackToTop, openEditor } from "../lib/b2-editor";
import { dimAreas } from "../lib/b3-conf";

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
      throw new Blocked("Test data: no page with a Smart Button (inserting one would change the page); add a page with a Smart Button rule");
    await smartButton(page).click();
    await page.getByRole("button", { name: /Edit|Configure/ }).first().click();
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
