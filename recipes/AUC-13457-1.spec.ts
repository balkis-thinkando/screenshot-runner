// Lesson:  AUC-13457 - View goals across Atlassian products
//          https://community.atlassian.com/learning/lesson/view-goals-across-atlassian-products
// Image:   #1 (a Jira space with the app switcher open, listing Atlassian apps; arrows point at the switcher button and
//          at Goals)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12TD.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12TD'
// Opens the TH board (M0004 - Team Horizon) and the app switcher, then "N more" to show every app, as the lesson's
// long list does. The lesson image is a narrow window; the capture is the usual 1280x800. Read only: no app is opened.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { boardTweaks, openBoard, SCRUM } from "../lib/b3-jboards";
import { itemLabels, slow } from "../lib/b4-jadmin";

const switcherButton = (page: Page) => page.locator("header").getByRole("button", { name: /Switch (apps|sites)/ }).first();
const switcher = (page: Page) => page.locator('[aria-label="Atlassian App Switcher"]').first();
const goals = (page: Page) => switcher(page).locator("a, button, [role=menuitem]").filter({ hasText: /^\s*Goals\s*$/ }).first();
const LESSON_APPS = ["Jira", "Confluence", "Loom", "Jira Product Discovery", "Compass", "Bitbucket", "Jira Service Management", "Assets", "Trello", "Goals", "Teams"];

runRecipe({
  file: "AUC-13457-1",
  assetId: "AT12TD",
  title: "AUC-13457 #1 - App switcher with Goals",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openBoard(page, s, SCRUM);
    await switcherButton(page).click();
    await switcher(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    // "4 more" expands the app list (it only shows more items)
    const more = switcher(page).getByText(/^\d+ more$/).first();
    if (await more.isVisible().catch(() => false)) {
      await more.click();
      await page.waitForTimeout(1_500);
    }
    if (await goals(page).isVisible().catch(() => false)) await goals(page).scrollIntoViewIfNeeded();
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    // The site's initials next to the (renamed) site name
    await switcher(page).evaluate((el, org) => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue?.trim() === "Lv") n.nodeValue = org.slice(0, 1);
    }, s.display_org_name);
    const areas = [switcherButton(page)];
    if (await goals(page).isVisible().catch(() => false)) areas.push(goals(page));
    await spotlightAreas(page, areas);
  },

  async checks(page, c) {
    await c.check("Goals in the app switcher", async () => {
      const v = await goals(page).isVisible().catch(() => false);
      const have = await itemLabels(switcher(page));
      return { pass: v, detail: v ? "Present" : `Missing (Goals is not offered on the test site); switcher shows: ${have.filter((x) => !/^[A-Z][a-z]$/.test(x)).slice(0, 15).join(", ")}` };
    });

    await c.check(`Apps listed (lesson: ${LESSON_APPS.join(", ")})`, async () => {
      const have = await itemLabels(switcher(page));
      const missing = LESSON_APPS.filter((a) => !have.includes(a));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (apps depend on the site's subscriptions)` : "All present" };
    });
  },
});
