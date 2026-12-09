// Lesson:  AUC-733 - What is a plan in Jira?
//          https://community.atlassian.com/learning/lesson/what-is-a-plan-in-jira
// Image:   #2, section "Navigate a plan" (plan Timeline; the tabs, Filter, and the Work items, Fields and timeline
//          sections are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/yf1lmd778k7a62p0o4exn673ntn6601k.png
// Recipe:  public.screenshot_recipes where asset_id = 'yf1lmd778k7a62p0o4exn673ntn6601k'
// Opens "Platform delivery plan (test)" (plan 79, test data; stand-in for "Travel App") on its Timeline in the saved
// view "Release planning view (test)" and outlines the same parts as the lesson. Nothing is clicked or saved.
// The view shows only the Status field (the lesson's view also shows Start date and Due date).

import { runRecipe } from "../lib/recipe";
import { lines } from "../lib/b4-jspaces";
import {
  box, openPlan79, plan79HeaderChecks, plan79ToolbarChecks, planMain, planSections, planTweaks, plan5Ui, spotlightRects, tabByName,
} from "../lib/b5-jplans";

runRecipe({
  file: "AUC-733-2",
  assetId: "yf1lmd778k7a62p0o4exn673ntn6601k",
  title: "AUC-733 #2 - Plan sections: tabs, filter, work items, fields, timeline",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    const first = await box(tabByName(page, "Summary"), "Summary tab");
    const last = await box(tabByName(page, "Dependencies"), "Dependencies tab");
    const tabs = { x: first.x - 4, y: Math.min(first.y, last.y) - 2, width: last.x + last.width - first.x + 8, height: Math.max(first.height, last.height) + 4 };
    const filter = await box(planMain(page).getByRole("button", { name: /^Filter/ }).first(), "Filter button");
    const sec = await planSections(page);
    await spotlightRects(page, [tabs, filter, sec.workItems, sec.fields, sec.timeline]);
  },

  mask: (page) => [page.locator(plan5Ui.table)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await plan79ToolbarChecks(page, c, "Release planning view (test)");
    await c.check("Work items section: 'Work item' header with Create work, rows with keys", async () => {
      const head = await lines(page.locator("th#plan-table-scope-header"));
      const rows = await page.locator(plan5Ui.rows).count();
      return { pass: head.includes("Work item") && rows > 3, detail: `Header: ${head.join(" / ")}; ${rows} rows` };
    });
    await c.check("Fields section: 'Fields' header, Status, Start date, Due date", async () => {
      const head = await lines(page.locator("th#plan-table-fields-header"));
      const cols = (await page.locator("th[id^='plan-table-'][id$='-header']").allInnerTexts()).map((t) => t.split("\n")[0].trim());
      const missing = ["Status", "Start date", "Due date"].filter((f) => !cols.includes(f));
      return {
        pass: !missing.length,
        detail: `Header: ${head.join(" / ")}; field columns: ${cols.filter((t) => t && !/^(Work item|Add Fields|PLAT|\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(t)).slice(0, 6).join(", ")}${missing.length ? ` (missing ${missing.join(", ")}: the saved view shows only Status, a view setting; the lesson's header reads 'Fields', now 'Add Fields')` : ""}`,
      };
    });
    await c.check("Timeline section: months and weeks header with bars", async () => {
      const head = (await page.locator("th#plan-table-timeline-header").innerText().catch(() => "")).replace(/\s+/g, " ");
      const months = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(head);
      return { pass: months, detail: months ? "Months shown" : `Header: ${head.slice(0, 80)}` };
    });
  },
});
