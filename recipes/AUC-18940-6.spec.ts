// Lesson:  AUC-18940 - Set up Jira Service Management virtual agent AI
//          https://community.atlassian.com/learning/lesson/set-up-jira-service-management-virtual-agent-ai
// Image:   #6 (IT Support space settings > Virtual service agent > Settings: intro, "Atlassian Intelligence answers is
//          active in your connected channels", Default request type (Get IT help) with Save, Channels: Connected
//          (Portal), Not connected (Help center, Slack, Microsoft Teams); the Slack card outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/p0ne26jmd3h36j82bil82m1k6x65807d.png
// Recipe:  public.screenshot_recipes where asset_id = 'p0ne26jmd3h36j82bil82m1k6x65807d'
// Opens IT Support (ITS) space settings > Virtual service agent > Settings and scrolls to Channels. Nothing is saved
// or connected. Dec 2026 test data: AI answers is off in ITS and no default request type is set.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkHeading, checkTexts, mainArea, openAndWait } from "../lib/b3-jsm";
import { areaRect, expandSidebar, outlineRects, settingsPath, settingsTweaks } from "../lib/b4-jsm";

const slackCard = (page: Page) => mainArea(page).getByText("Connect Slack to get started").first().locator("xpath=ancestor::*[.//*[normalize-space(.)='Slack'] and .//*[starts-with(normalize-space(.),'Manage')]][1]");

runRecipe({
  file: "AUC-18940-6",
  assetId: "p0ne26jmd3h36j82bil82m1k6x65807d",
  title: "AUC-18940 #6 - Virtual service agent settings and channels",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, settingsPath("ITS", "virtual-agent/settings"), (p) => p.getByRole("heading", { name: "Channels" }));
    await expandSidebar(page, ["Channels & self service", "Virtual service agent"]);
    // The lesson shows the page from its title down to the Not connected cards: scroll the cards into view
    await slackCard(page).evaluate((el) => el.scrollIntoView({ block: "center" })).catch(() => {});
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await outlineRects(page, [await areaRect([slackCard(page)])], { pad: 6 });
  },

  async checks(page, c) {
    await checkHeading(c, "Heading 'Settings' under Virtual service agent", page, "Settings", mainArea(page));
    await checkTexts(c, "Intro: settings and channels, training data set", page, ["Manage your virtual service agent's settings and channels.", "Find out more about how the data set is trained"], mainArea(page));
    await c.check("'Atlassian Intelligence answers is active in your connected channels'", async () => {
      const v = await mainArea(page).getByText(/answers is active in/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Test data: AI answers is not active in ITS (needs a linked knowledge base)" };
    });
    await c.check("Default request type picker with Save (lesson: Get IT help)", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      const ok = t.includes("Default request type") && t.includes("Save");
      return { pass: ok && t.includes("Get IT help"), detail: !ok ? "Section missing" : t.includes("Get IT help") ? "Get IT help selected" : "Test data: no default request type selected" };
    });
    await checkTexts(c, "Channels: Connected (Portal), Not connected (Help center, Slack, Microsoft Teams), Manage links", page, ["Channels", "Connected", "Portal", "Not connected", "Help center", "Slack", "Microsoft Teams", "Manage"], mainArea(page));
    await c.check("Slack card: 'Connect Slack to get started' and Manage", async () => {
      const t = await slackCard(page).innerText().catch(() => "");
      return { pass: t.includes("Connect Slack") && t.includes("Manage"), detail: t ? "Present" : "Missing" };
    });
  },
});
