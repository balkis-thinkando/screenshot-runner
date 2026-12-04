// Lesson:  AUC-650 - Explore Jira Service Management features
//          https://community.atlassian.com/learning/lesson/explore-jira-service-management-features
// Image:   #4 (Same "All* open" queue scrolled right: Reporter, Sentiment, Assignee, Status, Time to resolution (sorted,
//          arrow up, SLA times with paused icons), Created)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12G7.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12G7'
// Opens the IT Support (ITS) "All open tickets" queue (stand-in for HR) and scrolls the table to "Time to resolution".
// The column is not clicked to sort (the list view may save the sort for everyone), so the sort check reports the
// queue's own order. People become fake names; rows are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { columns, jsmTweaks, mainArea, openItsQueue, queueMask, queueRows } from "../lib/b3-jsm";

/** Scrolls the widest horizontally scrollable box in the main area to its right end. */
async function scrollTableRight(page: Page) {
  await page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll<HTMLElement>("body *")).filter((e) => e.scrollWidth > e.clientWidth + 20 && ["auto", "scroll"].includes(getComputedStyle(e).overflowX) && e.getBoundingClientRect().left > 240);
    const box = boxes.sort((a, b) => b.clientWidth - a.clientWidth)[0];
    if (box) box.scrollLeft = box.scrollWidth;
  });
  await page.waitForTimeout(2_000);
}
const ttr = (page: Page) => page.locator("[role=columnheader], th").filter({ hasText: /^Time to resolution/ }).first();

runRecipe({
  file: "AUC-650-4",
  assetId: "AT12G7",
  title: "AUC-650 #4 - Queue sorted by Time to resolution",
  product: "jira",

  async navigate(page, s) {
    await openItsQueue(page, s);
    // Scroll the work item table to the right (the lesson's SLA columns are past the window edge). The column is not
    // clicked: sorting the list view can change the queue's saved sort for everyone.
    await scrollTableRight(page);
    await page.mouse.move(1279, 799);
  },

  tweak: (page, s) => jsmTweaks(page, s),
  mask: queueMask,

  async checks(page, c) {
    await c.check("Time to resolution column in view (table scrolled right)", async () => {
      const box = await ttr(page).boundingBox().catch(() => null);
      const inView = !!box && box.x >= 240 && box.x + box.width <= 1280;
      return { pass: inView, detail: box ? `Column at x=${Math.round(box.x)}` : "Column not found" };
    });
    await c.check("Columns Reporter, Assignee, Status, Time to resolution, Created", async () => {
      const got = await columns(page);
      const missing = ["Reporter", "Assignee", "Status", "Time to resolution", "Created"].filter((w) => !got.some((g) => g.startsWith(w)));
      return { pass: !missing.length, detail: `Columns: ${got.join(", ").slice(0, 200)}${missing.length ? `; missing: ${missing.join(", ")}` : ""}` };
    });
    await c.check("Time to resolution sorted (aria-sort or arrow)", async () => {
      if (!(await ttr(page).isVisible().catch(() => false))) return { pass: false, detail: `No Time to resolution column in this queue (test data); columns: ${(await columns(page)).join(", ").slice(0, 200)}` };
      const sort = await ttr(page).getAttribute("aria-sort", { timeout: 5_000 }).catch(() => null);
      const inner = await ttr(page).innerHTML({ timeout: 5_000 }).catch(() => "");
      const ok = (sort && sort !== "none") || /arrow-up|arrow-down|sort/i.test(inner);
      return { pass: !!ok, detail: `aria-sort: ${sort ?? "none"}` };
    });
    await c.check("SLA times shown in Time to resolution", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      const v = /\d{1,2}:\d{2}/.test(t);
      return { pass: v && (await queueRows(page).count()) > 0, detail: v ? "Present" : "No SLA times (test data)" };
    });
  },
});
