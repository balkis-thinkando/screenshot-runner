// Lesson:  AUC-727 - Configure advanced Jira dashboards
//          https://community.atlassian.com/learning/lesson/configure-advanced-jira-dashboards
// Image:   #2, section "Copy a dashboard" ("Make a copy of Acme new product launch" dialog: Name, Description,
//          Viewers, Editors, Cancel and Save, over the dashboard)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/77e6l4wq4gui522mpf2734y4w67aa7a1
// Recipe:  public.screenshot_recipes where asset_id = '77e6l4wq4gui522mpf2734y4w67aa7a1'
// Opens the "Platform Development" dashboard (as in AUC-727-1), then More actions > Copy. The lesson opens
// the dialog from the dashboard's edit mode, which the test account cannot enter on this dashboard; the dialog is the
// same. The dialog is never saved. People in the Editors list are faked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { fakeNamesIn } from "../lib/b3-jadmin";
import { FAKE_PEOPLE } from "../lib/tweaks";
import { checkLines, lines } from "../lib/b4-jspaces";
import { DASHBOARDS, dashboardActions, dashboardTweaks, openDashboard } from "../lib/b5-jreports";

const D = DASHBOARDS.platform;
const dialog = (page: Page) => page.locator('[role="dialog"]').filter({ hasText: /Make a copy of/ }).first();

runRecipe({
  file: "AUC-727-2",
  assetId: "77e6l4wq4gui522mpf2734y4w67aa7a1",
  title: "AUC-727 #2 - Copy dashboard dialog",
  product: "jira",

  async navigate(page, s) {
    await openDashboard(page, s, D);
    await dashboardActions(page).click();
    // "Copy dashboard" in the lesson's edit mode; "Copy" in the More actions menu
    await page.getByRole("menuitem", { name: /^Copy( dashboard)?$/i }).first().click();
    await dialog(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await dashboardTweaks(page, s);
    await fakeNamesIn(page, dialog(page), FAKE_PEOPLE);
  },

  mask: (page) => [page.locator('[data-testid="dashboard-internal-common.ui.dashboard-content.layout.column"]')],

  async checks(page, c) {
    await c.check(`Dialog title 'Make a copy of ${D.name}'`, async () => {
      const t = (await lines(dialog(page)))[0] ?? "";
      return { pass: t === `Make a copy of ${D.name}`, detail: `Title: "${t}"` };
    });
    await checkLines(c, "Fields: Name (required), Description, Viewers, Editors", dialog(page), ["Name", "Description", "Viewers", "Editors"], "", true);
    await c.check(`Name prefilled 'Copy of ${D.name}'`, async () => {
      const v = await dialog(page).locator("input").first().inputValue().catch(() => "");
      return { pass: v === `Copy of ${D.name}`, detail: `Name: "${v}"` };
    });
    await checkLines(c, "Viewers 'Private' (Only you) with Add", dialog(page), ["Private", "Add"], "", true);
    await c.check("Cancel and Save buttons", async () => {
      const cancel = await dialog(page).getByRole("button", { name: "Cancel" }).isVisible().catch(() => false);
      const save = await dialog(page).getByRole("button", { name: "Save" }).isVisible().catch(() => false);
      return { pass: cancel && save, detail: `Cancel: ${cancel}; Save: ${save}` };
    });
  },
});
