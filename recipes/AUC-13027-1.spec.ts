// Lesson:  AUC-13027 - Create and configure custom fields in Jira
//          https://community.atlassian.com/learning/lesson/create-and-configure-custom-fields-in-jira
// Image:   #1 (space settings > Work types > Document in a team-managed business space: description and context
//          fields, and the Fields panel on the right)
//          Asset 80c21ii027a0i4rec8rxs7527r38hlrn
// Recipe:  public.screenshot_recipes where asset_id = '80c21ii027a0i4rec8rxs7527r38hlrn'
// Opens Employee Onboarding (EO, team-managed business space, same as the lesson) space settings at Work types; the
// first work type, Document, opens by itself. Nothing is dragged, edited or saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hideSidebarAd } from "../lib/b3-jboards";
import { checkLines, lines, main, openAndWait, settingsNav } from "../lib/b4-jspaces";

const title = (page: Page) => page.getByRole("heading", { name: "Document", exact: true }).first();

runRecipe({
  file: "AUC-13027-1",
  assetId: "80c21ii027a0i4rec8rxs7527r38hlrn",
  title: "AUC-13027 #1 - Document work type fields",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/core/projects/EO/settings/issuetypes", (p) => p.getByText("Description fields"), "EO work types settings");
    if (!(await title(page).isVisible().catch(() => false))) {
      await settingsNav(page).getByText("Document", { exact: true }).first().click();
      await title(page).waitFor({ timeout: 30_000 });
    }
    await page.getByText("System fields").first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await jiraPeopleTweaks(page, s);
  },

  async checks(page, c) {
    await c.check("Space settings of 'Employee Onboarding', a business space", async () => {
      const nav = await lines(settingsNav(page));
      const ok = nav.includes("Space settings") && nav.includes("Employee Onboarding") && nav.includes("Business space");
      return { pass: ok, detail: ok ? "Present" : `Sidebar starts: ${nav.slice(0, 4).join(" / ")}` };
    });

    await checkLines(c, "Settings nav: Details, Access, Notifications, Automation, Approvals, Fields, Work types", settingsNav(page),
      ["Details", "Access", "Notifications", "Automation", "Approvals", "Fields", "Work types"]);

    await checkLines(c, "Work types listed: Epic, Document, Task, Sub-task, Add work type", settingsNav(page),
      ["Epic", "Document", "Task", "Sub-task", "Add work type"]);

    await checkLines(c, "Breadcrumb 'Spaces / Employee Onboarding / Space settings / Work types'", main(page),
      ["Spaces", "Employee Onboarding", "Space settings", "Work types"]);

    await c.check("Title 'Document' with Edit workflow", async () => {
      const t = await title(page).isVisible().catch(() => false);
      const w = await page.getByRole("button", { name: /Edit workflow/ }).first().isVisible().catch(() => false);
      return { pass: t && w, detail: `Title: ${t}; Edit workflow: ${w}` };
    });

    await checkLines(c, "Description fields: Summary (REQUIRED), Description", main(page),
      ["Description fields", "Summary", "Description"]);

    await checkLines(c, "Context fields: Status, Assignee, Labels, Due date, Start date", main(page),
      ["Context fields", "Status", "Assignee", "Labels", "Due date", "Start date"]);

    await checkLines(c, "Fields panel: search box, Other fields (Category), System fields", page.locator("body"),
      ["Fields", "Search fields in this space", "Other fields", "Category", "System fields", "Environment", "Original estimate", "Priority", "Time tracking"]);

    await checkLines(c, "Panel footer: Create a field, Go to the Fields page", page.locator("body"),
      ["Create a field", "Go to the Fields page"], "", true);

    await c.check("Footer buttons Discard and Save changes", async () => {
      const d = await page.getByRole("button", { name: "Discard" }).first().isVisible().catch(() => false);
      const sv = await page.getByRole("button", { name: "Save changes" }).first().isVisible().catch(() => false);
      return { pass: d && sv, detail: `Discard: ${d}; Save changes: ${sv}` };
    });
  },
});
