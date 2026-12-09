// Lesson:  AUC-722 - View completed sprint work with the Sprint Report
//          https://community.atlassian.com/learning/lesson/view-completed-sprint-work-with-the-sprint-report
// Image:   #1, section "What is the Sprint Report?" (Sprint Report of a closed sprint: sprint picker, "Closed sprint,
//          ended by", burndown chart, Status Report with Completed Work; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/oenr4866bo6n41rx803a2ibuek6x1f87
// Recipe:  public.screenshot_recipes where asset_id = 'oenr4866bo6n41rx803a2ibuek6x1f87'
// Opens the Sprint Report of the PLAT board (board 1, Platform Development) on its last closed sprint (PLAT_SPRINT).
// Stand-in: the lesson's "Marketing" space and "LCD Sprint 39" do not exist on the test site; PLAT has the sprint
// history. Its sprints are 12-hour test sprints with no work done, so the chart is flat and the Status Report lists
// no completed work (reported by the checks). "How to read this chart" is closed as in the lesson. Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { main } from "../lib/b4-jspaces";
import { checkTexts, openReport, PLAT_REPORTS, PLAT_SPRINT, reportHeaderChecks, reportTweaks } from "../lib/b5-jreports";

const chart = (page: Page) => main(page).locator("svg").filter({ has: page.locator("path") }).first();

runRecipe({
  file: "AUC-722-1",
  assetId: "oenr4866bo6n41rx803a2ibuek6x1f87",
  title: "AUC-722 #1 - Sprint Report",
  product: "jira",

  async navigate(page, s) {
    await openReport(page, s, `${PLAT_REPORTS}/sprint-retrospective?sprint=${PLAT_SPRINT.id}`, "Sprint Report", (p) => main(p).getByText(/Closed sprint, ended by/));
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await reportTweaks(page, s);
  },

  async checks(page, c) {
    await reportHeaderChecks(page, c, "Sprint Report");
    await checkTexts(c, "Sprint picker on the closed sprint", main(page), [PLAT_SPRINT.name]);
    await checkTexts(c, "'Closed sprint, ended by' line with dates and 'View linked pages'", main(page), [/Closed sprint, ended by/, /View linked pages/]);
    await c.check("Burndown chart with Guideline, Remaining Values, Non-Working Days legend", async () => {
      const v = await chart(page).isVisible().catch(() => false);
      const t = (await main(page).innerText()).split("\n").join(" ");
      const missing = ["Guideline", "Remaining Values", "Non-Working Days"].filter((x) => !t.includes(x));
      return { pass: v && !missing.length, detail: `Chart: ${v}; legend missing: ${missing.join(", ") || "none"}` };
    });
    await c.check("Story points axis label", async () => {
      const v = /STORY POINTS/i.test(await main(page).innerText());
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await checkTexts(c, "Status Report heading", main(page), ["Status Report"]);
    await c.check("Completed Work table with work items (Key, Summary, Work Type, Priority, Status, Story Points)", async () => {
      const t = await main(page).innerText();
      const heading = /Completed Work/.test(t);
      const none = !heading || /No work items|No issues/i.test(t.split("Completed Work")[1]?.slice(0, 300) ?? "");
      const cols = ["Key", "Summary", "Priority", "Status"].filter((x) => !t.includes(x));
      return {
        pass: heading && !none && !cols.length,
        detail: none
          ? `Needs test data: the sprint has no completed work, so there is no Completed Work table${/Not Completed/.test(t) ? " (only 'Issues Not Completed')" : ""}`
          : `Items listed; columns missing: ${cols.join(", ") || "none"}`,
      };
    });
  },
});
