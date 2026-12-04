// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #6 (Forms tab of a team-managed software space: "Create a new form" with the template buttons, and
//          "Recent forms" with two form cards)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P35.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P35'
// Opens the Forms tab of M0080 - SyncUp Platform (SYNC), a team-managed software space (stand-in for the lesson's
// own space). No form is created. Test data: SYNC has no forms yet, so the page shows its empty state
// ("The simple way to collect and track work requests") instead of Recent forms.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { selectedTab } from "../lib/b3-jboards";
import { lines, main, openAndWait } from "../lib/b4-jspaces";

const TEMPLATES = ["Blank form", "Feature request", "Bug report", "Incident report", "Technical review", "Change request"];
const createSection = (p: Page) => p.getByText("Create a new form", { exact: true });

runRecipe({
  file: "AUC-13451-6",
  assetId: "AT14P35",
  title: "AUC-13451 #6 - Forms page with templates",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/software/projects/SYNC/form", createSection, "SYNC Forms tab");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
  },

  async checks(page, c) {
    await c.check("Forms tab selected", async () => {
      const sel = await selectedTab(page);
      return { pass: sel === "Forms", detail: `Selected tab: "${sel}"` };
    });
    await c.check("'Create a new form' with Hide templates", async () => {
      const t = await lines(main(page));
      const create = t.includes("Create a new form");
      const hide = t.includes("Hide templates");
      return { pass: create && hide, detail: `Create a new form: ${create}; Hide templates: ${hide}${!hide && t.some((l) => l.startsWith("The simple way")) ? " (test data: no forms yet, the empty state shows instead)" : ""}` };
    });
    await c.check(`Template buttons: ${TEMPLATES.join(", ")}`, async () => {
      const t = await lines(main(page));
      const missing = TEMPLATES.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("'Recent forms' with form cards (type, lock, more actions)", async () => {
      const t = await lines(main(page));
      const ok = t.includes("Recent forms");
      return { pass: ok, detail: ok ? "Present" : "Test data: the space has no forms yet, so there is no Recent forms section" };
    });
  },
});
