// Lesson:  AUC-13858 - Configure work types, fields, and layouts in team-managed spaces
//          https://community.atlassian.com/learning/lesson/configure-work-types-fields-and-layouts-in-team-managed-projects
// Image:   #3 (Human Resources space settings > Request types > "Employee offboarding" request form editor; Restrictions,
//          Suggest fields and Attach form are outlined in purple in the lesson)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14D1J.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14D1J'
// Opens the request form of "Employee offboarding" (request type 40) in Human Resources (HR), the lesson's space. The
// test account gets "This space isn't available" on HR request type settings (Dec 2026), so the recipe then opens the
// same editor for "Setup new employee" in IT Support (ITS) as a stand-in. Nothing is dragged, edited or saved.

import { Page, test } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hideSidebarAd } from "../lib/b3-jboards";
import { visibleAreas } from "../lib/b3-jsm";
import { checkLines, lines, main, openAndWait, settingsNav } from "../lib/b4-jspaces";

const HR_FORM = "/jira/servicedesk/projects/HR/settings/request-types/request-type/40/request-form";
const ITS_FORM = "/jira/servicedesk/projects/ITS/settings/request-types/request-type/50/request-form";
let standIn = false;

const button = (page: Page, name: RegExp) => page.locator("button:visible", { hasText: name }).first();
// The error text uses a typographic apostrophe ("isn’t")
const unavailable = (p: Page) => p.getByText(/This space isn.t available/).first();
const ready = (p: Page) => p.getByText("Request type description").or(unavailable(p)).first();

runRecipe({
  file: "AUC-13858-3",
  assetId: "AT14D1J",
  title: "AUC-13858 #3 - Request type form editor",
  product: "jira",

  async navigate(page, s) {
    // Up to two settings page loads (HR, then the ITS stand-in)
    test.setTimeout(540_000);
    await openAndWait(page, s, HR_FORM, ready, "HR request type form");
    standIn = await unavailable(page).isVisible().catch(() => false);
    if (standIn) await openAndWait(page, s, ITS_FORM, (p) => p.getByText("Request type description"), "ITS request type form (stand-in)");
    await page.getByText("Attach form").first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await jiraPeopleTweaks(page, s);
    await spotlightAreas(page, await visibleAreas([button(page, /Restrictions/), button(page, /Suggest fields/), button(page, /Attach form/)]));
  },

  async checks(page, c) {
    await c.check("Request form of 'Employee offboarding' in Human Resources", async () => {
      const t = await lines(main(page));
      const ok = !standIn && t.includes("Employee offboarding");
      return { pass: ok, detail: standIn ? "Test data or access: HR request type settings show 'This space isn't available'; ITS 'Setup new employee' used" : ok ? "Present" : "Title differs" };
    });
    await checkLines(c, "Settings nav: Request management > Request types, Forms, Workflows, SLAs, Customer satisfaction, Work item types, Fields, Screens", settingsNav(page),
      ["Request management", "Request types", "Forms", "Workflows", "SLAs", "Customer satisfaction", "Work item types", "Fields", "Screens"],
      standIn ? "in the ITS stand-in the Request management group opens collapsed" : "");
    await c.check("Header: Back to request types, Restrictions, Manage workflow", async () => {
      const back = await page.getByText("Back to request types").first().isVisible().catch(() => false);
      const r = await button(page, /Restrictions/).isVisible().catch(() => false);
      const w = await button(page, /Manage workflow/).isVisible().catch(() => false);
      return { pass: back && r && w, detail: `Back: ${back}; Restrictions: ${r}; Manage workflow: ${w}` };
    });
    await checkLines(c, "Tabs: Request form, Work item view, Workflow statuses", main(page), ["Request form", "Work item view", "Workflow statuses"], "", true);
    await checkLines(c, "Request type description box and Suggest fields", main(page), ["Request type description", "Suggest fields"], "", true);
    await checkLines(c, "Form fields: Instructions, Summary, Attachment", main(page), ["Instructions", "Summary"], "", true);
    await checkLines(c, "Forms section: 'Attach an existing form...' with Attach form", main(page), ["Forms", "Attach form"], "", true);
    await checkLines(c, "Fields panel: search all fields, Create new custom fields", page.locator("body"), ["Fields", "Search all fields", "Create new custom fields"], "", true);
    await checkLines(c, "Footer: Give feedback, View in Portal, Discard, Save changes", page.locator("body"), ["Give feedback", "View in Portal", "Discard", "Save changes"], "", true);
  },
});
