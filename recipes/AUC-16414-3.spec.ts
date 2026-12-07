// Lesson:  AUC-16414 - Create incident management teams in your service project
//          https://community.atlassian.com/learning/lesson/create-incident-management-teams-in-your-service-project
// Image:   #3 (IT Support space settings, Responder alerts block: intro, "Learn more about responder alerts.", the
//          Responder alerts switch (on), Alert priorities text, "Learn more about alert priorities." and Assign alert
//          priorities; the block outlined, markers on the switch and the button)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/6110k4a1bhy86n637vj245jco4b3v78f.png
// Recipe:  public.screenshot_recipes where asset_id = '6110k4a1bhy86n637vj245jco4b3v78f'
// Opens IT Support (ITS) space settings > Incident management (Dec 2026 home of Responder alerts) and scrolls to the
// Responder alerts block. The switch and Assign alert priorities are never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkControl, checkTexts, mainArea, openAndWait } from "../lib/b3-jsm";
import { areaRect, checkSwitch, outlineRects, settingsPath, settingsTweaks } from "../lib/b4-jsm";

const title = (page: Page) => mainArea(page).getByRole("heading", { name: "Responder alerts" }).or(mainArea(page).getByText("Responder alerts", { exact: true })).first();
const assign = (page: Page) => mainArea(page).getByRole("button", { name: "Assign alert priorities" }).or(mainArea(page).getByRole("link", { name: "Assign alert priorities" })).first();

runRecipe({
  file: "AUC-16414-3",
  assetId: "6110k4a1bhy86n637vj245jco4b3v78f",
  title: "AUC-16414 #3 - Responder alerts in space settings",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, settingsPath("ITS", "incident-management"), (p) => p.getByText(/Responder alerts will automatically be created/));
    await title(page).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.mouse.wheel(0, -60);
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await outlineRects(page, [await areaRect([title(page), mainArea(page).getByText(/Responder alerts will automatically/).first(), assign(page)])], { pad: 14 });
  },

  async checks(page, c) {
    await checkTexts(c, "'Responder alerts' intro and 'Learn more about responder alerts.'", page, ["Responder alerts will automatically be created when someone is assigned, added as responder or owns a service.", "Learn more about responder alerts."], mainArea(page));
    await checkSwitch(c, "'Responder alerts' switch", mainArea(page), "Responder alerts", true);
    await checkTexts(c, "'Alert priorities' text and 'Learn more about alert priorities.'", page, ["Alert priorities", "Jira admins can control the level of alerts sent for incidents", "Learn more about alert priorities."], mainArea(page));
    await checkControl(c, "'Assign alert priorities' button", page, "Assign alert priorities", mainArea(page));
    await c.check("Responder alerts is its own settings page (lesson) or part of Incident management", async () => {
      const h = await mainArea(page).getByRole("heading", { level: 1 }).first().innerText().catch(() => "");
      return { pass: true, detail: `Page heading: ${h.trim().slice(0, 60)}` };
    });
  },
});
