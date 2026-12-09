// Lesson:  AUC-721 - Track sprint progress with the Burndown Chart
//          https://community.atlassian.com/learning/lesson/track-sprint-progress-with-the-burndown-chart
// Image:   #1, section "What is the Burndown Chart?" (cropped to the report: title, sprint picker, "Issue Count"
//          estimation, chart with Guideline, Remaining Values and Non-Working Days, the event table below)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/32f0sx0778ms1h344072c8jay44tt800
// Recipe:  public.screenshot_recipes where asset_id = '32f0sx0778ms1h344072c8jay44tt800'
// Image #2 of the lesson (asset 1w33rvr75qo766q3s3pepjmbdkkl3w6x) is the same file, so it has no recipe of its own.
// Opens the Burndown Chart of board 324 (Nebula Software Squad, LSS29) on its active test sprint "Sprint 1 (test)"
// (the PLAT board's burndown never finishes loading on the test site), switches the estimation to Issue Count as in
// the lesson (view only) and captures the report area without the navigation, like the cropped lesson image. The test
// sprint started on 8 Dec 2026 with 5 work items and no progress, so the remaining line is flat. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { exactText, main } from "../lib/b4-jspaces";
import { checkTexts, INSIGHTS_BOARD, openReport, reportTweaks, settle } from "../lib/b5-jreports";

const B = INSIGHTS_BOARD;
const PATH = `/jira/software/c/projects/${B.key}/boards/${B.id}/reports/burndown-chart`;
const estimation = (page: Page) => main(page).getByRole("button", { name: /^(Story Points|Issue Count|Work Item Count|Original Time Estimate)/ }).first();

runRecipe({
  file: "AUC-721-1",
  assetId: "32f0sx0778ms1h344072c8jay44tt800",
  title: "AUC-721 #1 - Burndown Chart",
  product: "jira",

  async navigate(page, s) {
    await openReport(page, s, PATH, "Burndown Chart", (p) => exactText(main(p), B.sprint));
    // Lesson: Issue Count (the board estimates in story points; the choice is a view setting of the report)
    if (await estimation(page).isVisible().catch(() => false)) {
      await estimation(page).click();
      await page.getByRole("menuitem", { name: /^(Issue|Work item) Count$/i }).or(page.getByRole("menuitemradio", { name: /^(Issue|Work item) Count$/i })).or(page.getByRole("option", { name: /^(Issue|Work item) Count$/i })).first().click({ timeout: 10_000 }).catch(() => page.keyboard.press("Escape"));
      await settle(page);
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
  },

  // The report area only, as in the cropped lesson image
  clip: { x: 240, y: 56, width: 1040, height: 744 },
  mask: (page) => [main(page).locator("table").last()],

  async checks(page, c) {
    await c.check("Title 'Burndown Chart'", async () => {
      const v = await main(page).getByRole("heading", { name: "Burndown Chart", exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await checkTexts(c, "Sprint picker", main(page), [B.sprint]);
    await c.check("Estimation 'Issue Count'", async () => {
      const t = (await estimation(page).innerText().catch(() => "")).trim();
      return { pass: /Issue Count/i.test(t), detail: `Estimation: "${t}"${/Work item Count/i.test(t) ? " (UI change: renamed)" : ""}` };
    });
    await checkTexts(c, "Legend with Guideline, Remaining Values, Non-Working Days, Show Non-Working Days", main(page), ["Guideline", "Remaining Values", "Non-Working Days", /Show Non-Working Days/]);
    await checkTexts(c, "Axis labels ISSUE COUNT and TIME", main(page), [/ISSUE COUNT|WORK ITEM COUNT/i, /^TIME$/m]);
    await checkTexts(c, "Event table: Date, Issue, Event Type, Event Detail, Inc., Dec., Remaining", main(page), [/Date\s+Issue\s+Event Type\s+Event Detail/, /Remaining/]);
    await c.check("Remaining values burn down over the sprint", async () => {
      const t = await main(page).innerText();
      const events = (t.match(/\bLSS\d+-\d+\b/g) ?? []).length;
      const done = /Issue completed|Work item completed/i.test(t);
      return { pass: done, detail: done ? "Completed work shown" : `Needs test data: the test sprint has ${events} work items and none completed yet, so the line is flat` };
    });
  },
});
