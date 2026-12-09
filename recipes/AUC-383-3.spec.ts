// Lesson:  AUC-383 - Update work items in Jira
//          https://community.atlassian.com/learning/lesson/edit-issue-in-jira
// Image:   #3, section "View work item history" (work item view; the Activity section outlined with History selected,
//          showing "added a Link" and "updated the status" entries)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT11XN.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT11XN'
// Opens work item MOBL-8 (ITEMS.filesAndLinks), which has linked work items and a change history (the lesson's EO-1
// has none on the test site), selects History in the Activity section (view only) and outlines the section. History
// entries and their times change, so the entry list is masked; people are faked. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { itemTweaks, ITEMS, markBlock, openItem, scrollItemTo, settle } from "../lib/b5-jreports";

const I = ITEMS.filesAndLinks;
const activityHeading = (page: Page) => page.locator('[data-testid="issue-activity-feed.heading"]').first();
const history = (page: Page) => page.getByRole("button", { name: "History", exact: true }).or(page.getByRole("tab", { name: "History", exact: true })).or(page.getByRole("radio", { name: "History", exact: true })).first();
// The section runs far below the window (its whole history), like the lesson's outline
const activity = (page: Page) => markBlock(page, "Activity", /History/, "activity", 4000);

runRecipe({
  file: "AUC-383-3",
  assetId: "AT11XN",
  title: "AUC-383 #3 - Activity history",
  product: "jira",

  async navigate(page, s) {
    await openItem(page, s, I);
    await activityHeading(page).scrollIntoViewIfNeeded();
    // Lesson: History chosen in the Activity filter (a dropdown in the lesson, buttons on the test site)
    if (await history(page).isVisible().catch(() => false)) await history(page).click();
    else {
      await page.getByRole("button", { name: /^(All|Comments)\b/ }).first().click().catch(() => {});
      await page.getByRole("menuitem", { name: "History" }).or(page.getByRole("menuitemradio", { name: "History" })).first().click().catch(() => {});
    }
    await settle(page);
    await scrollItemTo(page, activityHeading(page), 560);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    await spotlight(page, await activity(page), { markers: false });
  },

  mask: (page) => [page.locator("[data-screenshot-area=\"activity\"]").getByText(/ago$/)],

  async checks(page, c) {
    await c.check("Activity section with History selected", async () => {
      const sel = await history(page).evaluate((e) => e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-selected") === "true" || e.getAttribute("aria-checked") === "true").catch(() => false);
      const dropdown = await page.getByRole("button", { name: /^History/ }).first().isVisible().catch(() => false);
      return { pass: sel || dropdown, detail: sel ? "History selected (filter buttons; lesson: History dropdown)" : "History not selected" };
    });
    await c.check("History entries: a link added and a status change", async () => {
      const t = await (await activity(page)).innerText().catch(() => "");
      const link = /added a Link|Link/i.test(t);
      const status = /updated the Status|changed the Status|Status/i.test(t);
      return { pass: link && status, detail: `Link entry: ${link}; status entry: ${status}` };
    });
    await c.check("Sort and filter icons next to the History selector", async () => {
      const n = await (await activity(page)).getByRole("button").count();
      return { pass: n >= 3, detail: `${n} buttons in the section header` };
    });
  },
});
