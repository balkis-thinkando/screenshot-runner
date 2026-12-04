// Lesson:  AUC-16414 - Create incident management teams in your service project
//          https://community.atlassian.com/learning/lesson/create-incident-management-teams-in-your-service-project
// Image:   #6 (Personal settings > Alert notifications: Contact methods (Email with PRIMARY, SMS, Voice) and Mobile push
//          with QR code outlined with markers; Notification rules below)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/r72c0f3ovoe7q3o5mt5twf2alyn7pqn3.png
// Recipe:  public.screenshot_recipes where asset_id = 'r72c0f3ovoe7q3o5mt5twf2alyn7pqn3'
// Opens Personal settings > Alerts. The test account's email becomes a fake address. Nothing is added or edited.

import { runRecipe } from "../lib/recipe";
import { checkHeading, checkTexts, mainArea, openAndWait } from "../lib/b3-jsm";
import { checkNoEmails, fakeAllEmails, fakeMyEmail, contactMethods, mobilePush, ALERTS_PATH, areaRect, outlineRects, settingsTweaks } from "../lib/b4-jsm";

runRecipe({
  file: "AUC-16414-6",
  assetId: "r72c0f3ovoe7q3o5mt5twf2alyn7pqn3",
  title: "AUC-16414 #6 - Alert notification contact methods",
  product: "jira",

  navigate: (page, s) => openAndWait(page, s, ALERTS_PATH, (p) => p.getByText("Mobile push", { exact: true })),

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await fakeMyEmail(page);
    await fakeAllEmails(page);
    // Both boxes as wide as the email row, with a marker on the right edge, as in the lesson
    await outlineRects(page, [await areaRect(contactMethods(page)), await areaRect(mobilePush(page))], { minWidth: 400, markers: true });
  },

  async checks(page, c) {
    await checkHeading(c, "Heading 'Alert notifications'", page, "Alert notifications");
    await checkTexts(c, "Contact methods: Email (Primary), Add email address, SMS, Voice, Add phone number", page, ["Contact methods", "Email", "Add email address", "SMS", "Voice", "Add phone number"], mainArea(page));
    await c.check("Primary email listed", async () => {
      const v = await page.getByText(/^primary$/i).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await checkTexts(c, "Mobile push with QR code text", page, ["Mobile push", "Receive push notifications on your mobile.", "Scan the QR code"], mainArea(page));
    await checkTexts(c, "Notification rules section below", page, ["Notification rules", "Repeat notifications"], mainArea(page));
    await checkTexts(c, "Personal settings sidebar: General, Emails and notifications, Digests, Jira Service Management > Alerts", page, ["General", "Emails and notifications", "Digests", "Jira Service Management", "Alerts"]);
    await checkNoEmails(c, page);
  },
});
