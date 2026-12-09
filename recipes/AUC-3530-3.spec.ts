// Lesson:  AUC-3530 - Create a Jira Service Management Assets field
//          https://community.atlassian.com/learning/lesson/create-a-jira-service-management-assets-field
// Image:   #3 (Object details dialog for the application Bitbucket: object graph with its referenced objects on the
//          left, Object details / Linked work items on the right (Key, Name, Created, Updated, attributes); graph and
//          details outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/2jr5xg2cp254jhwpn85e6n48sb302o2h.png
// Recipe:  public.screenshot_recipes where asset_id = '2jr5xg2cp254jhwpn85e6n48sb302o2h'
// Opens the laptop object A_HA-27 (MacBook Air M2, stand-in for the lesson's Bitbucket application) and clicks Object
// graph in its Linked objects panel. Nothing is edited.
// Test data: the site has no Application Portfolio schema; the laptop references two organizations and a person
// (a People object named after a site account, shown as a fake name, display only).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, openAndWait, outline, textOf } from "../lib/b3-jsm";
import { assetsTweaks, LAPTOP_OBJECT, moreTime } from "../lib/b4-assets";

const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: /Object graph/i }).first();

runRecipe({
  file: "AUC-3530-3",
  assetId: "2jr5xg2cp254jhwpn85e6n48sb302o2h",
  title: "AUC-3530 #3 - Assets object graph with object details",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, `/jira/assets/object/${LAPTOP_OBJECT.id}`, (p) => p.getByText("Linked objects"));
    await page.getByRole("button", { name: /Object graph/ }).first().click();
    await dialog(page).waitFor({ timeout: 30_000 });
    await dialog(page).getByText(LAPTOP_OBJECT.name).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(4_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    await outline(page, dialog(page));
  },

  mask: (page) => [page.getByText(/\b\d{4}, \d{1,2}:\d{2}/)],

  async checks(page, c) {
    await c.check("Dialog 'Object details' with close button", async () => {
      const title = await textOf(dialog(page).getByRole("heading").first());
      const close = await dialog(page).getByRole("button", { name: /Close/ }).first().isVisible().catch(() => false);
      const same = /Object details/i.test(title);
      return { pass: same && close, detail: `Title: "${title}"${same ? "" : " (UI change: the lesson's dialog is \"Object details\")"}; close: ${close}` };
    });
    await c.check("Graph shows the object and its referenced objects", async () => {
      const text = await textOf(dialog(page));
      const n = (text.match(/Apple/g) ?? []).length;
      return { pass: text.includes(LAPTOP_OBJECT.name) && n >= 1, detail: `${LAPTOP_OBJECT.name}: ${text.includes(LAPTOP_OBJECT.name)}; referenced Apple nodes: ${n}` };
    });
    await checkTexts(c, "Side panel: object details with Key, Name, Created, Updated", page, [LAPTOP_OBJECT.key, "Key", "Name", "Created", "Updated"], dialog(page));
    await c.check("Side panel tabs: Object details, Linked work items", async () => {
      const tabs = (await dialog(page).getByRole("tab").allInnerTexts().catch(() => [])).map((t) => t.trim());
      const ok = tabs.some((t) => /details|Overview/i.test(t)) && tabs.some((t) => /Linked work/i.test(t));
      return { pass: ok, detail: `Tabs: ${tabs.join(", ")} (lesson: Object details, Linked work items)` };
    });
    await c.check("Graph toolbar (configuration, lock, side panel)", async () => {
      const n = await dialog(page).getByRole("button").count();
      return { pass: n >= 3, detail: `${n} buttons in the dialog` };
    });
  },
});
