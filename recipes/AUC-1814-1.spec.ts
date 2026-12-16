// Lesson:  AUC-1814 - Managing projects
//          https://community.atlassian.com/t5/custom/page/page-id/managing-projects
// Image:   #1, section "Project roles and permissions" (two rows of a permission scheme: Schedule Issues and
//          Modify Reporter, each with its description and the project roles it is granted to; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/7d58dmd68ec47sgv1rp2mffb4537gsbu
// Recipe:  public.screenshot_recipes where asset_id = '7d58dmd68ec47sgv1rp2mffb4537gsbu'
// Opens the Default Permission Scheme (read only) and outlines the two rows. The roles granted on the test site
// differ from the lesson's (Managers, Developers); the check reports them.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jadminTweaks, openSettingsPage, scrollToShow } from "../lib/b3-jadmin";
import { lines } from "../lib/b4-jspaces";

const row = (page: Page, name: string) => page.locator("tr").filter({ has: page.getByText(name, { exact: true }) }).first();

runRecipe({
  file: "AUC-1814-1",
  assetId: "7d58dmd68ec47sgv1rp2mffb4537gsbu",
  title: "AUC-1814 #1 - Permission scheme rows",
  product: "jira",

  async navigate(page, s) {
    await openSettingsPage(page, s, "/secure/admin/EditPermissions!default.jspa?schemeId=0", row(page, "Schedule Issues"), "Default Permission Scheme");
    await scrollToShow(page, row(page, "Modify Reporter"), 120);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    await spotlightAreas(page, [row(page, "Modify Reporter"), row(page, "Schedule Issues")]);
  },

  async checks(page, c) {
    for (const [name, desc] of [
      ["Schedule Issues", "Ability to view or edit an issue's due date."],
      ["Modify Reporter", "Ability to modify the reporter when creating or editing an issue."],
    ]) {
      await c.check(`Permission '${name}' with its description`, async () => {
        const t = (await lines(row(page, name))).join("\n");
        const ok = t.includes(desc);
        return { pass: ok, detail: ok ? "Present" : t ? `Description now: ${t.split("\n")[1] ?? "?"}` : "Row missing" };
      });
      await c.check(`'${name}' grants headed 'Project Role'`, async () => {
        const t = (await lines(row(page, name))).join("\n");
        const project = /Project Role/.test(t);
        const space = /Space Role/.test(t);
        return { pass: project, detail: project ? "Present" : space ? "UI change: now 'Space Role'" : "Missing" };
      });
      await c.check(`'${name}' granted to roles`, async () => {
        const t = (await lines(row(page, name))).join("\n");
        const roles = t.split("\n").filter((l) => !/Ability to|Role$|^Update$|^Remove$|^\d+$/.test(l) && l !== name);
        const addons = roles.includes("atlassian-addons-project-access");
        return { pass: addons, detail: `Roles: ${roles.join(", ").slice(0, 150)} (lesson: atlassian-addons-project-access and ${name === "Schedule Issues" ? "Managers" : "Developers"})` };
      });
    }
  },
});
