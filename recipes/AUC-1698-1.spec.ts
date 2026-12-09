// Lesson:  AUC-1698 - Time tracking in Jira
//          https://community.atlassian.com/learning/lesson/time-tracking-in-jira
// Image:   #1, section "Track time in Jira" (work item opened from a board, More fields: Story Points, Original
//          estimate 2d, Time tracking "4h logged / 2d remaining" outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/8ij466727hxbake22u536y4mnkm3qvvg
// Recipe:  public.screenshot_recipes where asset_id = '8ij466727hxbake22u536y4mnkm3qvvg'
// Opens work item M0003-1 (ITEMS.timeAndFiles: original estimate 3d, 1d 2h logged, 3d remaining; the lesson's MP-2
// has no logged time on the test site) in the full-page view and outlines its Time tracking field. The lesson shows
// the older work item modal. Nothing is saved; no time is logged.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { checkTexts, itemTweaks, ITEMS, markBlock, openItem } from "../lib/b5-jreports";

const I = ITEMS.timeAndFiles;
const timeTracking = (page: Page) => markBlock(page, "Time tracking", /logged/, "time-tracking", 120);
const side = (page: Page) => page.locator('[data-testid="issue.views.issue-details.issue-layout.container-right"]').first();

runRecipe({
  file: "AUC-1698-1",
  assetId: "8ij466727hxbake22u536y4mnkm3qvvg",
  title: "AUC-1698 #1 - Time tracking field",
  product: "jira",

  async navigate(page, s) {
    await openItem(page, s, I);
    await (await timeTracking(page)).scrollIntoViewIfNeeded().catch(() => {});
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    await spotlight(page, await timeTracking(page), { markers: false });
  },

  async checks(page, c) {
    await checkTexts(c, "Original estimate field above Time tracking", side(page), ["Original estimate"]);
    await checkTexts(c, "Story Points field with a value", side(page), [/Story Points|Story point estimate/], "needs test data: M0003-1 has no story points, so the field is hidden");
    await c.check("Time tracking: progress bar with 'logged' and 'remaining'", async () => {
      const t = await (await timeTracking(page)).innerText().catch(() => "");
      const ok = /logged/.test(t) && /remaining/.test(t);
      return { pass: ok, detail: ok ? t.replace(/\s+/g, " ").slice(0, 80) : `Shows: ${t.replace(/\s+/g, " ").slice(0, 80) || "nothing"}` };
    });
  },
});
