// Lesson:  AUC-13456 - Explore Jira project management features
//          https://community.atlassian.com/learning/lesson/explore-jira-project-management-features
// Image:   #2 (Cumulative Flow Diagram of the MOBL Cowboys board in Mobile Dev, all time, with "How to read this
//          chart" open)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q6P.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q6P'
// Opens the Cumulative Flow Diagram report of the MOBL Cowboys board (Mobile Dev), the lesson's board. The chart and
// the date range grow with the board's history, so they are masked. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { hideSidebarAd } from "../lib/b3-jboards";
import { lines, main, MOBL, openAndWait } from "../lib/b4-jspaces";

const chart = (page: Page) => main(page).locator("svg, canvas").first();

runRecipe({
  file: "AUC-13456-2",
  assetId: "AT14Q6P",
  title: "AUC-13456 #2 - Cumulative Flow Diagram",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, `/jira/software/c/projects/${MOBL.key}/boards/${MOBL.board}/reports/cumulative`,
      (p) => p.getByText(/Cumulative flow diagram/i), "MOBL Cowboys Cumulative Flow Diagram");
    await chart(page).waitFor({ timeout: 60_000 }).catch(() => {});
    // "How to read this chart" is open in the lesson
    if (!(await main(page).getByText("How to read this chart", { exact: true }).nth(1).isVisible().catch(() => false))) {
      await main(page).getByText("How to read this chart", { exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(1_000);
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await basicTweaks(page, s);
  },

  mask: (page) => [chart(page), main(page).getByText(/\(All Time\)|\bto\b.*\d{2}/).first()],

  async checks(page, c) {
    await c.check("Breadcrumb 'Spaces / Mobile Dev / MOBL Cowboys / Reports'", async () => {
      const t = (await lines(main(page))).slice(0, 10);
      const missing = ["Spaces", "Mobile Dev", "MOBL Cowboys", "Reports"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Present" };
    });
    await c.check("Title 'Cumulative Flow Diagram'", async () => {
      const v = await main(page).getByText("Cumulative Flow Diagram", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await c.check("'How to read this chart' open with its explanation", async () => {
      const t = (await lines(main(page))).join(" ");
      const ok = /Shows the statuses of (issues|work items) over time/.test(t);
      return { pass: ok, detail: ok ? "Present" : "Explanation not shown" };
    });
    await c.check("Date range (All Time) and Refine report controls", async () => {
      const t = (await lines(main(page))).join("\n");
      const range = /All Time/.test(t);
      const refine = /Refine report/.test(t);
      return { pass: range && refine, detail: `All Time range: ${range}; Refine report: ${refine}` };
    });
    await c.check("Chart with the board's statuses in the legend", async () => {
      const t = await lines(main(page));
      const missing = ["To Do", "Architecture Review", "Coding - In Progress", "Testing", "Accepted", "Released"].filter((x) => !t.includes(x));
      const v = await chart(page).isVisible().catch(() => false);
      return { pass: v && !missing.length, detail: `Chart: ${v}; legend missing: ${missing.join(", ") || "none"}` };
    });
  },
});
