// Lesson:  AUC-388 - Explore Jira commands and shortcuts
//          https://community.atlassian.com/learning/lesson/explore-jira-commands-and-shortcuts
// Image:   #1 (the Keyboard shortcuts dialog over a scrum board, opened with the ? key; the dialog is outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/lu8y5fkaorab1lch1pt82l27aeu32jx2.png
// Recipe:  public.screenshot_recipes where asset_id = 'lu8y5fkaorab1lch1pt82l27aeu32jx2'
// Opens the TH board (M0004 - Team Horizon, scrum with an active sprint; the lesson shows PLAT board, which has no
// active sprint on the test site, and MOBL Cowboys did not finish loading in test runs) and presses ? to open Keyboard shortcuts. Read only: the "Disable keyboard
// shortcuts" toggle is not clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { boardTweaks, openBoard, SCRUM } from "../lib/b3-jboards";
import { checkLines, dialogWith, safeText, slow } from "../lib/b4-jadmin";

const dialog = (page: Page) => dialogWith(page, "Global shortcuts");

runRecipe({
  file: "AUC-388-1",
  assetId: "lu8y5fkaorab1lch1pt82l27aeu32jx2",
  title: "AUC-388 #1 - Keyboard shortcuts dialog",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openBoard(page, s, SCRUM);
    // Take focus out of any text box so the key reaches Jira's shortcut handler (nothing is clicked)
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Shift+Slash");
    await dialog(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    // The dialog focuses its X button (focus ring); the lesson shows no focus
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await spotlight(page, dialog(page), { markers: false });
  },

  async checks(page, c) {
    await c.check("'Global shortcuts' is the first section", async () => {
      const t = (await safeText(dialog(page))).split("\n").map((l) => l.trim());
      const first = t.find((l) => ["Global shortcuts", "Space navigation", "Navigating issues"].includes(l)) ?? "";
      return { pass: first === "Global shortcuts", detail: `First section: "${first}"${first !== "Global shortcuts" ? " (UI change: sections reordered)" : ""}` };
    });

    await c.check("Dialog titled 'Keyboard shortcuts' with Close (X) and Close buttons", async () => {
      const t = await safeText(dialog(page));
      const title = t.split("\n").map((l) => l.trim()).includes("Keyboard shortcuts");
      const close = await dialog(page).getByRole("button", { name: /^Close/ }).count();
      return { pass: title && close >= 1, detail: `Title: ${title}; close buttons: ${close}` };
    });

    await checkLines(c, "Sections: Global shortcuts, Space navigation, Navigating issues", dialog(page), ["Global shortcuts", "Space navigation", "Navigating issues"]);

    await checkLines(c, "Global shortcuts: Quick search, Close drawer, Create work item, Keyboard shortcuts, Find work items, Browse to a space, Toggle sidebar, Open help panel, Open command palette",
      dialog(page), ["Quick search", "Close drawer", "Create work item", "Keyboard shortcuts", "Find work items", "Browse to a space", "Toggle sidebar", "Open help panel", "Open command palette"]);

    await checkLines(c, "Space navigation: Go to Summary, Timeline, Backlog, Active sprints, Calendar, Reports, List, Forms, Goals",
      dialog(page), ["Go to Summary", "Go to Timeline", "Go to Backlog", "Go to Active sprints", "Go to Calendar", "Go to Reports", "Go to List", "Go to Forms", "Go to Goals"]);
    // Go to Goals (9) is listed only when the space has a Goals view (TH has none: test data)

    await c.check("'Disable keyboard shortcuts' toggle in the footer", async () => {
      const t = await safeText(dialog(page));
      const label = /Disable keyboard shortcuts/.test(t);
      const now = /^\s*Keyboard shortcuts\s*$/m.test(t.split("\n").slice(-6).join("\n"));
      const toggle = await dialog(page).locator('input[type="checkbox"], [role="switch"]').count();
      return { pass: label && toggle > 0, detail: `Label: ${label ? "Disable keyboard shortcuts" : now ? "UI change: now 'Keyboard shortcuts' (on = enabled)" : "missing"}; toggle: ${toggle > 0}` };
    });
  },
});
