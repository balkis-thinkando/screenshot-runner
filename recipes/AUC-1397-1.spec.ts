// Lesson:  AUC-1397 - Develop Jira work items using Confluence
//          https://community.atlassian.com/learning/lesson/develop-jira-work-items-using-confluence
// Image:   #1, the "Create new work item" dialog over a Confluence page: Site, Space, Work type, Status (To Do),
//          Summary, Cancel and Create (dialog outlined, an arrow from the page tree)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1ff42d70q066c7608kw7u6a1glvklkcf.png
// Recipe:  public.screenshot_recipes where asset_id = '1ff42d70q066c7608kw7u6a1glvklkcf'
// Opens the SyncUp "Engineering onboarding guide" (the lesson uses an Employee Onboarding checklist page), selects
// the first sentence and picks "Create Jira work item" from the selection toolbar's More menu. Create is never
// clicked, so no work item is made. The form now opens as a side panel with "Use Rovo to generate summary and
// description"; Rovo's draft summary is masked. Byline names are fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, PAGE } from "../lib/b3-conf";
import { fakeByline, hideBackToTop, hideTooltips } from "../lib/b2-editor";
import { hideSideButtons, jiraForm, jiraPanel, markJiraPanel, openCreateJiraFromSelection, openPageOf } from "../lib/b4-cspace";

const firstSentence = (page: Page) => page.locator(".ak-renderer-document p").filter({ hasText: /\S.{40,}/ }).first();
const label = (page: Page, name: string) => jiraForm(page).getByText(new RegExp(`^${name}\\s*\\*?$`)).first();

runRecipe({
  file: "AUC-1397-1",
  assetId: "1ff42d70q066c7608kw7u6a1glvklkcf",
  title: "AUC-1397 #1 - Create Jira work item from a page",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
    await openCreateJiraFromSelection(page, firstSentence(page));
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideTooltips(page);
    await hideSideButtons(page);
    await markJiraPanel(page);
    await dimAreas(page, [jiraPanel(page)]);
    await page.mouse.move(1279, 799);
  },

  // Rovo drafts the summary and description
  mask: (page) => [jiraForm(page).getByRole("textbox")],

  async checks(page, c) {
    const text = async () =>
      ((await jiraPanel(page).innerText().catch(() => "")) + "\n" + (await jiraForm(page).locator("body").innerText().catch(() => ""))).replace(/[ \t]+/g, " ");

    await c.check("Title 'Create new work item' in a dialog", async () => {
      const t = await text();
      const title = t.match(/Create (new work item|Jira work items?)/)?.[0];
      return { pass: title === "Create new work item", detail: `Title: ${title ?? "none"}${/Use Rovo to generate/.test(t) ? "; now a side panel with a 'Use Rovo to generate summary and description' toggle" : ""}` };
    });

    await c.check("Fields: Site, Space, Work type, Status, Summary", async () => {
      const missing = [];
      for (const f of ["Site", "Space", "Work type", "Status", "Summary"]) if (!(await label(page, f).isVisible().catch(() => false))) missing.push(f);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Cancel and Create buttons", async () => {
      const cancel = await jiraForm(page).getByRole("button", { name: "Cancel" }).isVisible().catch(() => false);
      const create = await jiraForm(page).getByRole("button", { name: /^Create( all)?$/ }).first().isVisible().catch(() => false);
      return { pass: cancel && create, detail: `Cancel: ${cancel}; Create: ${create}` };
    });
  },
});
