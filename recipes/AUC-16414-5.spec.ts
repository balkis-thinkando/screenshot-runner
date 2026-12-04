// Lesson:  AUC-16414 - Create incident management teams in your service project
//          https://community.atlassian.com/learning/lesson/create-incident-management-teams-in-your-service-project
// Image:   #5 (Personal settings > Alert notifications with the Settings (gear) menu open: Personal Jira settings
//          (General settings, Notification settings), Jira admin settings (System, Jira apps, Spaces, Work items,
//          Marketplace apps, Operations), Atlassian admin settings; the gear, Notification settings and the Alerts
//          sidebar item outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/45m1l3o2453yq285e1ojqh5110cra3pk.png
// Recipe:  public.screenshot_recipes where asset_id = '45m1l3o2453yq285e1ojqh5110cra3pk'
// Opens Personal settings > Alerts and clicks the Settings (gear) button to open its menu. Nothing in the menu is
// clicked. The test account's email becomes a fake address.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, openAndWait, sidebarItem, visibleAreas } from "../lib/b3-jsm";
import { ALERTS_PATH, checkNoEmails, fakeAllEmails, fakeMyEmail, settingsTweaks } from "../lib/b4-jsm";
import { spotlightAreas } from "../lib/tweaks";

const gear = (page: Page) => page.getByRole("button", { name: "Settings", exact: true }).first();
/** The open settings menu: the innermost box holding both its first and last sections. */
const menu = (page: Page) => page.locator("div").filter({ hasText: "Personal Jira settings" }).filter({ hasText: "Atlassian admin settings" }).last();
/** The Notification settings item (title and description). */
const notifItem = (page: Page) => page.getByText("Notification settings", { exact: true }).first().locator("xpath=ancestor::*[contains(., 'Manage email')][1]");

runRecipe({
  file: "AUC-16414-5",
  assetId: "45m1l3o2453yq285e1ojqh5110cra3pk",
  title: "AUC-16414 #5 - Settings menu over alert notifications",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, ALERTS_PATH, (p) => p.getByText("Mobile push", { exact: true }));
    await gear(page).click();
    await page.getByText("Personal Jira settings").first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await fakeMyEmail(page);
    await fakeAllEmails(page);
    await spotlightAreas(page, await visibleAreas([gear(page), notifItem(page), sidebarItem(page, "Alerts")]));
  },

  async checks(page, c) {
    await checkTexts(c, "Settings menu: Personal Jira settings (General settings, Notification settings)", page, ["Personal Jira settings", "General settings", "Notification settings"], menu(page));
    await checkTexts(c, "Jira admin settings: System, Jira apps, Spaces, Work items, Marketplace apps, Operations", page, ["Jira admin settings", "System", "Jira apps", "Spaces", "Work items", "Marketplace apps", "Operations"], menu(page));
    await checkTexts(c, "Atlassian admin settings: User management, Billing", page, ["Atlassian admin settings", "User management", "Billing"], menu(page));
    await checkTexts(c, "Alert notifications page behind: Contact methods, Mobile push, Notification rules", page, ["Alert notifications", "Contact methods", "Mobile push", "Notification rules"]);
    await checkNoEmails(c, page);
  },
});
