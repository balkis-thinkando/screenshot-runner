// Lesson:  AUC-603 - How do you administer Jira
//          https://community.atlassian.com/learning/lesson/how-do-you-administer-jira
// Image:   #3 (the MOBL Cowboys board with the Settings (gear) menu open: Personal Jira settings, Jira admin settings
//          and Atlassian admin settings; the gear and the menu are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/hnrds4v3r127jo5105t371sud155ds4n.png
// Recipe:  public.screenshot_recipes where asset_id = 'hnrds4v3r127jo5105t371sud155ds4n'
// Opens the TH board (M0004 - Team Horizon; the lesson's MOBL Cowboys board did not finish loading in test runs, and
// the board is only the background) and the Settings menu in the top bar. Read only: no menu item is clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks, openBoard, SCRUM } from "../lib/b3-jboards";
import { markPopup, safeText, slow } from "../lib/b4-jadmin";

const gear = (page: Page) => page.locator("header").getByRole("button", { name: "Settings", exact: true }).first();
const menu = (page: Page) => page.locator('[data-screenshot-area="settings-menu"]');
const SECTIONS = ["Personal Jira settings", "Jira admin settings", "Atlassian admin settings"];
const ITEMS = ["General settings", "Notification settings", "System", "Jira apps", "Spaces", "Work items", "Marketplace apps", "User management", "Billing"];

runRecipe({
  file: "AUC-603-3",
  assetId: "hnrds4v3r127jo5105t371sud155ds4n",
  title: "AUC-603 #3 - Settings menu",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openBoard(page, s, SCRUM);
    await gear(page).click();
    await page.getByText("Personal Jira settings", { exact: true }).first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    await markPopup(page, page.getByText("Personal Jira settings", { exact: true }), "settings-menu", 300);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await spotlightAreas(page, [gear(page), menu(page)]);
  },

  mask: (page) => [page.locator('[data-testid="software-board.board-area"]')],

  async checks(page, c) {
    await c.check(`Menu sections: ${SECTIONS.join(", ")}`, async () => {
      const t = await safeText(menu(page));
      const missing = SECTIONS.filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Search (Cmd + K) button in the menu", async () => {
      const t = await safeText(menu(page));
      return { pass: /Search/.test(t), detail: /Search/.test(t) ? "Present" : "Missing" };
    });

    await c.check(`Menu items, in order: ${ITEMS.join(", ")}`, async () => {
      // Menu items are plain rows (title line, then a description line)
      const lines = (await safeText(menu(page))).split("\n").map((l) => l.trim()).filter(Boolean);
      const missing = ITEMS.filter((x) => !lines.includes(x));
      const idx = ITEMS.filter((x) => lines.includes(x)).map((x) => lines.indexOf(x));
      const order = idx.every((v, i) => i === 0 || v > idx[i - 1]);
      // A title line is a short line followed by a "Manage/Configure/Add/Update..." description
      const titles = lines.filter((l, i) => i + 1 < lines.length && /^(Manage|Configure|Add|Update)\b/.test(lines[i + 1]) && l.length < 40);
      const extra = titles.filter((t) => !ITEMS.includes(t));
      return {
        pass: !missing.length && !extra.length && order,
        detail: `${missing.length ? `Missing: ${missing.join(", ")}; ` : ""}${extra.length ? `UI change, new items: ${extra.join(", ")}; ` : ""}order as lesson: ${order}`,
      };
    });

    await c.check("Item descriptions (General settings, System, Work items)", async () => {
      const t = await safeText(menu(page));
      const want = ["Manage language, time zone, and other personal preferences", "Manage general configuration", "Configure work types, workflows, screens, fields, and more"];
      const missing = want.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join("; ")}` : "All present" };
    });
  },
});
