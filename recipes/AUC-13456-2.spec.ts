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
import { Settings } from "../lib/supabase";
import { basicTweaks } from "../lib/b3-jreports";
import { hideSidebarAd } from "../lib/b3-jboards";
import { lines, main, MOBL, openAndWait } from "../lib/b4-jspaces";

const chart = (page: Page) => main(page).locator("svg, canvas").first();

const CFD = /^\s*Cumulative flow diagram\s*$/i;
/** The report's title heading (page level: the Reports dashboard has no main landmark). */
const cfdTitle = (page: Page) => page.getByRole("heading", { name: CFD });
/** The Cumulative Flow Diagram entry opened from "More reports" (a menu or a list of reports). */
const cfdEntry = (page: Page) =>
  page.getByRole("menuitem", { name: /Cumulative flow diagram/i })
    .or(page.getByRole("link", { name: /Cumulative flow diagram/i }))
    .or(page.getByRole("button", { name: /Cumulative flow diagram/i }))
    .or(page.getByRole("option", { name: /Cumulative flow diagram/i }));
const moreReports = (page: Page) => page.getByRole("button", { name: "More reports", exact: true });

/**
 * The board's Reports tab is now a dashboard of charts; the classic reports, the Cumulative Flow Diagram among them,
 * are behind its "More reports" button. Read-only: only the tab, the button and the report are opened.
 */
async function openCumulativeFlow(page: Page, s: Settings) {
  const reports = `/jira/software/c/projects/${MOBL.key}/boards/${MOBL.board}/reports`;
  await openAndWait(page, s, reports, (p) => cfdTitle(p).or(moreReports(p)).or(cfdEntry(p)), "MOBL Cowboys Reports");
  if (!(await cfdTitle(page).first().isVisible().catch(() => false))) {
    if (!(await cfdEntry(page).first().isVisible().catch(() => false))) {
      await moreReports(page).first().click();
      await cfdEntry(page).first().waitFor({ timeout: 60_000 });
    }
    await cfdEntry(page).first().click();
  }
  try {
    await cfdTitle(page).first().waitFor({ timeout: 100_000 });
  } catch {
    throw new Error("MOBL Cowboys Cumulative Flow Diagram did not load");
  }
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
}

runRecipe({
  file: "AUC-13456-2",
  assetId: "AT14Q6P",
  title: "AUC-13456 #2 - Cumulative Flow Diagram",
  product: "jira",

  async navigate(page, s) {
    await openCumulativeFlow(page, s);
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
