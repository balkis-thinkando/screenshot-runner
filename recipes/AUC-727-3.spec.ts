// Lesson:  AUC-727 - Configure advanced Jira dashboards
//          https://community.atlassian.com/learning/lesson/configure-advanced-jira-dashboards
// Image:   #3, section "View your dashboard as a wallboard" (the dashboard's Created vs. resolved and Status pie chart
//          gadgets in wallboard view, placed on a TV mockup)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1yw5c1phln236njttlg1vldxix8dar57
// Recipe:  public.screenshot_recipes where asset_id = '1yw5c1phln236njttlg1vldxix8dar57'
// Recipe for the underlying screen (the TV frame is an illustration): the "Platform Development" dashboard opened
// with More actions > View as wallboard, in the same window. Gadget contents are masked. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { DASHBOARDS, dashboardActions, dashboardTweaks, openDashboard, settle } from "../lib/b5-jreports";

const D = DASHBOARDS.platform;
const wallboardItem = (page: Page) => page.getByRole("menuitem", { name: /wallboard/i }).first();

runRecipe({
  file: "AUC-727-3",
  assetId: "1yw5c1phln236njttlg1vldxix8dar57",
  title: "AUC-727 #3 - Dashboard as wallboard",
  product: "jira",

  async navigate(page, s) {
    await openDashboard(page, s, D);
    await dashboardActions(page).click();
    await wallboardItem(page).waitFor({ timeout: 15_000 });
    // The wallboard opens in a new tab: open its address in this window instead
    const href = await wallboardItem(page).evaluate((e) => (e as HTMLAnchorElement).href || e.querySelector("a")?.href || "").catch(() => "");
    let url = href;
    if (!url) {
      const popup = page.context().waitForEvent("page", { timeout: 20_000 }).catch(() => null);
      await wallboardItem(page).click();
      const p = await popup;
      if (p) { url = p.url(); await p.waitForURL((u) => u.href !== "about:blank", { timeout: 20_000 }).catch(() => {}); url = p.url(); await p.close(); }
    }
    if (url && url !== page.url()) await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(20_000);
    await settle(page);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await dashboardTweaks(page, s);
  },

  mask: (page) => [page.locator("svg, canvas, img")],

  async checks(page, c) {
    await c.check("Wallboard view (no Jira navigation)", async () => {
      const wall = /wallboard/i.test(page.url());
      const nav = await page.getByRole("button", { name: "Create", exact: true }).first().isVisible().catch(() => false);
      return { pass: wall && !nav, detail: `URL is ${wall ? "" : "not "}a wallboard; Jira top bar ${nav ? "shown" : "hidden"}` };
    });
    await c.check("Created vs. resolved chart and a pie chart shown", async () => {
      const t = await page.evaluate(() => document.body.innerText).catch(() => "");
      const cvr = /Created vs\.? resolved/i.test(t);
      const pie = /Pie Chart|Total (Issues|Work items)/i.test(t);
      return { pass: cvr && pie, detail: `Created vs. resolved: ${cvr}; pie chart: ${pie}` };
    });
  },
});
