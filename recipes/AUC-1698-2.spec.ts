// Lesson:  AUC-1698 - Time tracking in Jira
//          https://community.atlassian.com/learning/lesson/time-tracking-in-jira
// Image:   #2, section "How is time tracking calculated?" (same work item as #1 with 3d logged against a 2d estimate;
//          the mouse on the Time tracking bar shows "1d over original estimate"; the field outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/4330ebt0e8gew2755gvwk58dn1s6xx53
// Recipe:  public.screenshot_recipes where asset_id = '4330ebt0e8gew2755gvwk58dn1s6xx53'
// Opens work item M0003-1 (as in AUC-1698-1), hovers the Time tracking bar and outlines the field. No work item on
// the test site has more time logged than its original estimate, so the "over original estimate" tooltip cannot
// appear (reported by a check). Nothing is saved; no time is logged.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { itemTweaks, ITEMS, markBlock, openItem } from "../lib/b5-jreports";

const I = ITEMS.timeAndFiles;
const timeTracking = (page: Page) => markBlock(page, "Time tracking", /logged/, "time-tracking", 120);
const tooltip = (page: Page) => page.locator('[role="tooltip"]').first();

runRecipe({
  file: "AUC-1698-2",
  assetId: "4330ebt0e8gew2755gvwk58dn1s6xx53",
  title: "AUC-1698 #2 - Time tracking over estimate",
  product: "jira",
  keepPopups: true,

  async navigate(page, s) {
    await openItem(page, s, I);
    const field = await timeTracking(page);
    await field.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(1_000);
    // Hover the right end of the bar, as in the lesson
    const box = await field.boundingBox();
    if (box) await page.mouse.move(box.x + box.width - 30, box.y + box.height / 2 - 6);
    await page.waitForTimeout(1_500);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    await spotlight(page, await timeTracking(page), { markers: false });
    // With no tooltip shown, the held hover over the bar stalls the capture: move the pointer away
    if (!(await tooltip(page).isVisible().catch(() => false))) await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Time tracking shows time logged", async () => {
      const t = await (await timeTracking(page)).innerText().catch(() => "");
      return { pass: /logged/.test(t), detail: t.replace(/\s+/g, " ").slice(0, 80) || "Missing" };
    });
    await c.check("Tooltip 'over original estimate' on the bar", async () => {
      const t = (await tooltip(page).innerText().catch(() => "")).trim();
      const over = /over original estimate/.test(t);
      return { pass: over, detail: over ? t : `Needs test data: no work item has more time logged than its estimate${t ? ` (tooltip: "${t.slice(0, 60)}")` : ""}` };
    });
  },
});
