// Lesson:  AUC-722 - View completed sprint work with the Sprint Report
//          https://community.atlassian.com/learning/lesson/view-completed-sprint-work-with-the-sprint-report
// Image:   #2, section "Explore the Sprint Report" (same report as #1 with hotspot markers on the sprint picker, a
//          non-working day area, the remaining values line, the story points axis, the end date and Status Report)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/45i3ynm807l83g4l2125a0sq7hbxd3in
// Recipe:  public.screenshot_recipes where asset_id = '45i3ynm807l83g4l2125a0sq7hbxd3in'
// Opens the Sprint Report of the PLAT board (board 1) on its last closed sprint, as in AUC-722-1, and adds the
// lesson's markers. The Status Report heading is just below the 1280x800 window, so it has no marker. The PLAT test
// sprints last 12 hours, so the chart has no non-working days: that marker goes on the legend entry instead, and the
// remaining values marker on the "Remaining Values" legend entry. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { exactText, main } from "../lib/b4-jspaces";
import { checkTexts, markOn, openReport, PLAT_REPORTS, PLAT_SPRINT, reportTweaks } from "../lib/b5-jreports";

const picker = (page: Page) => exactText(main(page), PLAT_SPRINT.name);
const axis = (page: Page) => main(page).getByText(/^STORY POINTS$/i).first();
const legend = (page: Page, t: string) => main(page).getByText(t, { exact: true }).first();
const statusReport = (page: Page) => main(page).getByRole("heading", { name: "Status Report" }).first();

runRecipe({
  file: "AUC-722-2",
  assetId: "45i3ynm807l83g4l2125a0sq7hbxd3in",
  title: "AUC-722 #2 - Sprint Report with markers",
  product: "jira",

  async navigate(page, s) {
    await openReport(page, s, `${PLAT_REPORTS}/sprint-retrospective?sprint=${PLAT_SPRINT.id}`, "Sprint Report", (p) => main(p).getByText(/Closed sprint, ended by/));
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
    await markOn(page, picker(page), "before", "left", 160);
    await markOn(page, axis(page), "center", "left", 60);
    await markOn(page, legend(page, "Non-Working Days"), "after", "down", 60);
    await markOn(page, legend(page, "Remaining Values"), "before", "left", 90);
  },

  async checks(page, c) {
    await checkTexts(c, "Sprint picker on the closed sprint", main(page), [PLAT_SPRINT.name]);
    await c.check("Story points axis", async () => {
      const v = await axis(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No 'STORY POINTS' axis label" };
    });
    await checkTexts(c, "Legend: Guideline, Remaining Values, Non-Working Days", main(page), ["Guideline", "Remaining Values", "Non-Working Days"]);
    await c.check("Non-working day areas shaded on the chart", async () => {
      // The shaded areas are drawn as rects with the grey fill (or a hatch pattern) inside the chart
      const n = await main(page).locator('svg rect[fill*="url"], svg rect[fill="#f2f2f2"], svg rect[fill="#F4F5F7"]').count();
      return { pass: n > 1, detail: n > 1 ? `${n} areas` : "Needs test data: the PLAT test sprints last 12 hours, so no non-working days are shown" };
    });
    await c.check("Status Report heading under the chart", async () => {
      const box = await statusReport(page).boundingBox();
      // The lesson image is zoomed out and shows it with its marker; at 1280x800 it is just below the window
      return { pass: !!box, detail: box ? `At y=${Math.round(box.y)}${box.y > 800 ? " (below the window, so its marker is not drawn)" : ""}` : "Missing" };
    });
  },
});
