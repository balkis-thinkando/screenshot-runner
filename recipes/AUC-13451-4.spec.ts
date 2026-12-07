// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #4 (space settings > Work types > Bug in a team-managed software space; the Assignee field is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P8T.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P8T'
// Opens the Bug work type in the settings of M0080 - SyncUp Platform (SYNC), a team-managed software space (stand-in
// for the lesson's own space). The Assignee field is outlined. Nothing is dragged, edited or saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hideSidebarAd } from "../lib/b3-jboards";
import { checkLines, lines, main, openAndWait, settingsNav } from "../lib/b4-jspaces";

const title = (page: Page) => page.getByRole("heading", { name: "Bug", exact: true }).first();
/** The Assignee field row in the Context fields list. */
const assigneeRow = (page: Page) =>
  main(page).getByText("Assignee", { exact: true }).first().locator("xpath=ancestor::*[.//button][1]");

runRecipe({
  file: "AUC-13451-4",
  assetId: "AT14P8T",
  title: "AUC-13451 #4 - Bug work type fields",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/software/projects/SYNC/settings/issuetypes", (p) => p.getByText("Description fields"), "SYNC work types settings");
    if (!(await title(page).isVisible().catch(() => false))) {
      await settingsNav(page).getByText("Bug", { exact: true }).first().click();
      await title(page).waitFor({ timeout: 30_000 });
    }
    await main(page).getByText("Assignee", { exact: true }).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await jiraPeopleTweaks(page, s);
    await spotlight(page, assigneeRow(page), { markers: false });
  },

  async checks(page, c) {
    await c.check("Space settings of a team-managed software space", async () => {
      const nav = await lines(settingsNav(page));
      const ok = nav.includes("Space settings") && nav.includes("Software space");
      return { pass: ok, detail: ok ? "Present" : `Sidebar starts: ${nav.slice(0, 4).join(" / ")}` };
    });
    await checkLines(c, "Settings nav: Details, Access, Notifications, Automation, Fields, Work types, Features", settingsNav(page),
      ["Details", "Access", "Notifications", "Automation", "Fields", "Work types", "Features"]);
    await checkLines(c, "Work types: Epic, Bug, Story, Task, Subtask, Add work type", settingsNav(page),
      ["Epic", "Bug", "Story", "Task", "Subtask", "Add work type"], "the lesson's space also has Feature request");
    await checkLines(c, "Breadcrumb 'Spaces / <space> / Space settings / Work types'", main(page), ["Spaces", "Space settings", "Work types"]);
    await c.check("Title 'Bug' with Edit workflow", async () => {
      const t = await title(page).isVisible().catch(() => false);
      const w = await page.getByRole("button", { name: /Edit workflow/ }).first().isVisible().catch(() => false);
      return { pass: t && w, detail: `Title: ${t}; Edit workflow: ${w}` };
    });
    await c.check("Description 'Bugs track problems or errors.'", async () => {
      const t = await lines(main(page));
      const ok = t.includes("Bugs track problems or errors.");
      return { pass: ok, detail: ok ? "Present" : t.includes("Let people know when to use this work type") ? "Test data: the Bug work type has no description (placeholder 'Let people know when to use this work type')" : "Missing" };
    });
    await checkLines(c, "Description fields: Summary (Required), Description", main(page), ["Description fields", "Summary", "Description"]);
    await checkLines(c, "Context fields: Status, Assignee, Labels, Parent, Due date", main(page), ["Context fields", "Status", "Assignee", "Labels", "Parent", "Due date"]);
    await c.check("Assignee row with its more (...) and open (>) buttons", async () => {
      const n = await assigneeRow(page).locator("button").count();
      return { pass: n >= 1, detail: `${n} buttons on the row` };
    });
    await checkLines(c, "Fields panel: search, Other fields, System fields (Environment, Original estimate, Priority, Time tracking)", page.locator("body"),
      ["Search fields in this space", "Other fields", "System fields", "Environment", "Original estimate", "Priority", "Time tracking"]);
  },
});
