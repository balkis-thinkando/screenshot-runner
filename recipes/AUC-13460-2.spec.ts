// Lesson:  AUC-13460 - Reporting for business projects in Jira
//          https://community.atlassian.com/learning/lesson/reporting-for-business-projects-in-jira
// Image:   #2 (Reports tab of the Employee Onboarding business space: the "Work item analysis" report cards)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P8W.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P8W'
// Opens the Reports tab of Employee Onboarding (EO), the lesson's space, and clicks "More reports". UI change (Dec
// 2026): the Reports tab now opens an overview of charts, and the lesson's report cards are in the "More reports"
// dialog, under "Issue analysis", with "Issues" instead of "Work items" in some names. The sidebar is collapsed as
// in the lesson by hiding it (display only: the sidebar toggle is a saved preference, so it is not clicked). The
// overview behind the dialog is hidden too: its chart legends list real people.

import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { selectedTab } from "../lib/b3-jboards";
import { Page } from "@playwright/test";
import { hideSidebar, lines, main, openAndWait } from "../lib/b4-jspaces";

const moreReports = (page: Page) => page.getByRole("button", { name: "More reports" }).or(page.getByRole("link", { name: "More reports" })).first();
const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: "More reports" }).last();
let overview = false;

const REPORTS = [
  "Average Age Report",
  "Created vs. Resolved Work Items Report",
  "Pie Chart Report",
  "Recently Created Work Items Report",
  "Resolution Time Report",
  "Single Level Group By Report",
  "Time Since Work Items Report",
];

runRecipe({
  file: "AUC-13460-2",
  assetId: "AT14P8W",
  title: "AUC-13460 #2 - Reports in a business space",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/core/projects/EO/reports", (p) => p.getByText("Work item analysis").or(moreReports(p)), "EO reports");
    overview = await moreReports(page).isVisible().catch(() => false);
    if (overview) {
      await moreReports(page).click();
      await dialog(page).waitFor({ timeout: 30_000 });
    }
    await page.getByText("Pie Chart Report").first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
    await hideSidebar(page);
    // The overview behind the dialog has charts whose legends list real people (no profile cards to fake):
    // hide the page content under the dialog (display only)
    if (overview) {
      await page.evaluate(() => {
        // Everything in the main area below the space header and tabs (the dialog is in its own layer)
        const tabs = document.querySelector('[data-testid="horizontal-nav.ui.content.horizontal-nav"]');
        const limit = tabs ? tabs.getBoundingClientRect().bottom : 160;
        document.querySelectorAll<HTMLElement>("main *, [role=main] *").forEach((el) => {
          if (el.closest('[role="dialog"]')) return;
          const top = el.getBoundingClientRect().top;
          const parentTop = el.parentElement?.getBoundingClientRect().top ?? 0;
          if (top >= limit && parentTop < limit) el.style.visibility = "hidden";
        });
      });
    }
  },

  async checks(page, c) {
    await c.check("Space header 'Employee Onboarding' with the Reports tab selected", async () => {
      const h = await main(page).getByText("Employee Onboarding", { exact: true }).first().isVisible().catch(() => false);
      const sel = await selectedTab(page);
      return { pass: h && sel === "Reports", detail: `Header: ${h}; selected tab: "${sel}"` };
    });
    await c.check("Tabs: Summary, Board, List, Calendar, Timeline, Approvals, Forms, Pages, Attachments, All work, Reports", async () => {
      const t = await lines(page.locator('[data-testid="horizontal-nav.ui.content.horizontal-nav"]').or(main(page)).first());
      const missing = ["Summary", "Board", "List", "Calendar", "Timeline", "Approvals", "Forms", "Pages", "Attachments", "All work", "Reports"].filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Not in the tab bar: ${missing.join(", ")} (tabs vary by space; may be under More)` : "All present" };
    });
    await c.check("Report cards shown directly on the Reports tab", async () => ({
      pass: !overview,
      detail: overview ? "UI change: the Reports tab shows an overview of charts; the report cards are in the 'More reports' dialog" : "Present",
    }));
    await c.check("Heading 'Work item analysis'", async () => {
      const t = await lines(overview ? dialog(page) : main(page));
      const ok = t.includes("Work item analysis");
      return { pass: ok, detail: ok ? "Present" : t.includes("Issue analysis") ? "UI change: the heading is 'Issue analysis'" : "Missing" };
    });
    await c.check(`Report cards: ${REPORTS.join(", ")}`, async () => {
      const t = await lines(overview ? dialog(page) : main(page));
      const missing = REPORTS.filter((w) => !t.includes(w));
      const renamed = missing.filter((w) => t.includes(w.replace("Work Items", "Issues")));
      const gone = missing.filter((w) => !renamed.includes(w));
      return {
        pass: !missing.length,
        detail: missing.length ? [renamed.length ? `UI change: renamed with 'Issues': ${renamed.join(", ")}` : "", gone.length ? `missing: ${gone.join(", ")}` : ""].filter(Boolean).join("; ") : "All present",
      };
    });
  },
});
