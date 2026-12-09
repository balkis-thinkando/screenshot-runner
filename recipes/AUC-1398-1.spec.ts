// Lesson:  AUC-1398 - Share Jira reports in Confluence
//          https://community.atlassian.com/learning/lesson/share-jira-reports-in-confluence
// Image:   #1, section "Use the Jira Chart macro" (a page with a Jira Chart macro pie chart; the chart outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT138A.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT138A'
// Opens "Mobile app launch requirements (test)" in SyncUp (batch 5 test data, 8 Dec 2026) and scrolls to its Jira
// chart macro (pie chart of project SYNC by status). The lesson's chart is by assignee type (None, User); the chart is
// a server-drawn picture, so its type and slices are not checked, and it is masked with the total.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { markCommonBox } from "../lib/b4-cspace";
import { B5, confPeopleTweaks, openB5Page, scrollToTop } from "../lib/b5-conf";

const heading = (page: Page) => page.getByRole("heading", { name: "Work items by status", exact: true }).first();
/** The chart picture: the first image after the heading. */
const chart = (page: Page) => heading(page).locator("xpath=following::img[1]");
const footer = (page: Page) => page.getByText(/Chart by:/).first();
const macro = (page: Page) => page.locator('[data-screenshot-area="jira-chart"]');

runRecipe({
  file: "AUC-1398-1",
  assetId: "AT138A",
  title: "AUC-1398 #1 - Jira Chart macro pie chart",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.requirements);
    // The macro renders once it scrolls into view
    await scrollToTop(page, heading(page), 200);
    await footer(page).waitFor({ timeout: 60_000 });
    await chart(page).evaluate((img: HTMLImageElement) => img.complete || new Promise((r) => (img.onload = r))).catch(() => {});
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await markCommonBox(page, [chart(page), footer(page)], "jira-chart");
    await dimAreas(page, [chart(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [chart(page), footer(page)],

  async checks(page, c) {
    await c.check("Pie chart picture shows", async () => {
      const size = await chart(page).evaluate((img: HTMLImageElement) => ({ w: img.naturalWidth, h: img.naturalHeight })).catch(() => null);
      return { pass: !!size && size.w > 100 && size.h > 100, detail: size ? `Chart image ${size.w}x${size.h}` : "No chart image" };
    });

    await c.check("Chart title and the field it is charted by", async () => {
      const t = (await footer(page).locator("xpath=..").innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: /Chart by:/.test(t), detail: t ? `Under the chart: ${t.replace(/\d+/g, "N").slice(0, 60)}` : "No chart line" };
    });
  },
});
