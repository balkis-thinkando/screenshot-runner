// Lesson:  AUC-16414 - Create incident management teams in your service project
//          https://community.atlassian.com/learning/lesson/create-incident-management-teams-in-your-service-project
// Image:   #7 (Personal settings > Alert notifications, Notification rules: Repeat notifications, the "New alert" group
//          expanded with the New Alert rule, its "Notify me via" rows and a new method being added (contact picker,
//          "in 5 mins", Cancel, Save), then Schedule start, Schedule end, Add note, Acknowledged alert, Closed alert;
//          the New alert group outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/fian4y4y8l01036j5es0mc7hh528eh1v.png
// Recipe:  public.screenshot_recipes where asset_id = 'fian4y4y8l01036j5es0mc7hh528eh1v'
// Opens Personal settings > Alerts, scrolls to Notification rules and clicks "Add notification method" on the New Alert
// rule, which only opens the inline form. Save is never clicked; the form is dropped with the page. The test account's
// email becomes a fake address. Test data: the account has no phone numbers, so only email rows are listed.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openAndWait } from "../lib/b3-jsm";
import { ALERTS_PATH, areaRect, checkNoEmails, fakeAllEmails, fakeMyEmail, outlineRects, settingsTweaks } from "../lib/b4-jsm";

const rulesTitle = (page: Page) => mainArea(page).getByText("Notification rules", { exact: true }).first();
const newAlertGroup = (page: Page) => mainArea(page).getByText("New alert", { exact: true }).first();
const addMethod = (page: Page) => mainArea(page).getByRole("button", { name: /Add notification method/ }).first();
const scheduleStart = (page: Page) => mainArea(page).getByText("Schedule start", { exact: true }).first();
const cancel = (page: Page) => mainArea(page).getByRole("button", { name: "Cancel", exact: true }).first();

runRecipe({
  file: "AUC-16414-7",
  assetId: "fian4y4y8l01036j5es0mc7hh528eh1v",
  title: "AUC-16414 #7 - New alert notification rule being edited",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, ALERTS_PATH, (p) => p.getByText("Mobile push", { exact: true }));
    await addMethod(page).waitFor({ timeout: 30_000 });
    await addMethod(page).click();
    await cancel(page).waitFor({ timeout: 15_000 });
    // Notification rules at the top, as in the lesson
    await rulesTitle(page).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.mouse.wheel(0, -40);
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await fakeMyEmail(page);
    await fakeAllEmails(page);
    // From the New alert group title to the Schedule start row, as wide as the rules list
    const list = await areaRect([mainArea(page).getByText("Repeat notifications").first().locator("xpath=ancestor::*[contains(., 'Keep notifying me')][1]")]);
    const group = await areaRect([newAlertGroup(page), cancel(page), scheduleStart(page)]);
    if (group && list) group.width = Math.max(group.width, list.x + list.width - group.x);
    await outlineRects(page, [group], { pad: 10 });
  },

  async checks(page, c) {
    await checkTexts(c, "Notification rules intro and 'Repeat notifications'", page, ["Notification rules", "Add rules to personalize how you want to receive your alert notifications.", "Repeat notifications", "Keep notifying me even after the alert is seen"], mainArea(page));
    await checkTexts(c, "New alert group with the New Alert rule and 'Notify me via' rows", page, ["New alert", "New Alert", "Notify me via"], mainArea(page));
    await c.check("New notification method form: contact picker, delay in mins, Cancel and Save", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      const c1 = await cancel(page).isVisible().catch(() => false);
      const save = await mainArea(page).getByRole("button", { name: "Save", exact: true }).first().isVisible().catch(() => false);
      const mins = /mins?/.test(t);
      return { pass: c1 && save && mins, detail: `Cancel: ${c1}; Save: ${save}; mins: ${mins}` };
    });
    await checkTexts(c, "Other rule groups: Schedule start, Schedule end, Add note, Acknowledged alert, Closed alert", page, ["Schedule start", "Schedule end", "Add note", "Acknowledged alert", "Closed alert"], mainArea(page));
    await c.check("SMS and voice contact methods in the rule (lesson: phone numbers)", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      const phone = /\d-?\d{9,}/.test(t);
      return { pass: phone, detail: phone ? "Present" : "Test data: the test account has no phone numbers, so only email is offered" };
    });
    await checkNoEmails(c, page);
  },
});
