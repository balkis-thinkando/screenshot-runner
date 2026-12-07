// Lesson:  AUC-13460 - Reporting for business projects in Jira
//          https://community.atlassian.com/learning/lesson/reporting-for-business-projects-in-jira
// Image:   #1 (Created vs. Resolved Work Items Report for a business space, last 30 days: chart and data table)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P2Y.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P2Y'
// Opens the report for Employee Onboarding (EO) at the link the Reports tab's "More reports" dialog uses
// (/reports/created-vs-resolved). Stand-in: the lesson's space is "Community & Learning", which the test
// site does not have. The chart and table depend on recent activity, so they are masked. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { lines, openAndWait } from "../lib/b4-jspaces";

const PATH = "/jira/core/projects/EO/reports/created-vs-resolved";
const content = (page: Page) => page.locator("#main-content, main, [role=main]").first();

runRecipe({
  file: "AUC-13460-1",
  assetId: "AT14P2Y",
  title: "AUC-13460 #1 - Created vs. Resolved report",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, PATH, (p) => p.getByText(/Created vs\.? Resolved/), "Created vs. Resolved report for EO");
    await page.getByText("Data Table").first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
  },

  mask: (page) => [page.locator("svg, canvas, img[src*='chart'], table")],

  async checks(page, c) {
    await c.check("Title 'Created vs. Resolved Work Items Report'", async () => {
      const t = (await lines(content(page))).find((l) => /Created vs\.? Resolved/.test(l)) ?? "";
      return { pass: t === "Created vs. Resolved Work Items Report", detail: `Title: "${t.slice(0, 80)}"${/Issues Report/.test(t) ? " (UI change: 'Issues' instead of 'Work Items')" : ""}` };
    });
    await c.check("Space line 'Space: Employee Onboarding'", async () => {
      const t = (await lines(content(page))).find((l) => /^(Space|Project):/.test(l)) ?? "";
      return { pass: /^Space:\s*Employee Onboarding/.test(t), detail: t ? `Line: "${t}"${t.startsWith("Project") ? " (UI change: says Project)" : ""}` : "No Space line" };
    });
    await c.check("Chart section with the 'created vs. resolved in the last 30 days' sentence", async () => {
      const all = (await lines(content(page))).join("\n");
      const h = /^Chart$/m.test(all);
      const sentence = /number of (issues|work items) created vs\. the number of (issues|work items) resolved in the last 30 days/.test(all.replace(/\s+/g, " "));
      const chart = await content(page).locator("img, svg, canvas").first().isVisible().catch(() => false);
      return { pass: h && sentence && chart, detail: `Chart heading: ${h}; sentence: ${sentence}; chart: ${chart}` };
    });
    await c.check("Data Table with Period, Created, Resolved", async () => {
      const all = await lines(content(page));
      const missing = ["Data Table", "Period", "Created", "Resolved"].filter((t) => !all.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
