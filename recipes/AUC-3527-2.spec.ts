// Lesson:  AUC-3527 - Manage component ownership using Atlassian teams in Compass
//          https://community.atlassian.com/t5/custom/page/page-id/manage-component-ownership-using-atlassian-teams-in-compass
// Image:   #2, section "Use Atlassian teams in Compass" (Jira work item page; the top bar's Teams menu is open:
//          "Your Teams" with two teams, Invite people to Jira, Create a team, Search people and teams; Teams button
//          and menu outlined, arrows point at the teams)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/57oy3q0t4138tb3802n5800ghqo3t6ov.png
// Recipe:  public.screenshot_recipes where asset_id = '57oy3q0t4138tb3802n5800ghqo3t6ov'
// The lesson uses the old top navigation. In the new navigation Teams is a sidebar item: the recipe opens work item
// EO-2, hovers Teams in the sidebar and opens its "+" menu (nothing is clicked in the menu). Both are outlined.
// Test data: the test account is in no teams, so the menu has no "Your teams" list.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hidePromos } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { visibleAreas } from "../lib/b3-jsm";
import { lines, openAndWait } from "../lib/b4-jspaces";

const teamsLink = (page: Page) => page.getByRole("link", { name: /^Teams/ }).first();
const teamsMenuButton = (page: Page) => page.locator('[data-testid$="sidenav-teams-popup-trigger"]').first();
const teamsMenu = (page: Page) => page.locator("[role=dialog]:visible, [role=menu]:visible").filter({ hasText: "Create a team" }).last();

runRecipe({
  file: "AUC-3527-2",
  assetId: "57oy3q0t4138tb3802n5800ghqo3t6ov",
  title: "AUC-3527 #2 - Teams menu in Jira",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/browse/EO-2", (p) => p.getByRole("heading", { name: "New-hire first engagement" }), "Work item EO-2");
    await teamsLink(page).scrollIntoViewIfNeeded();
    await teamsLink(page).hover();
    await teamsMenuButton(page).waitFor({ timeout: 15_000 });
    await teamsMenuButton(page).click();
    await teamsMenu(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await hidePromos(page);
    await fakeBoardAvatars(page);
    await jiraPeopleTweaks(page, s);
    await spotlightAreas(page, await visibleAreas([teamsLink(page), teamsMenu(page)]));
  },

  keepPopups: true,

  async checks(page, c) {
    await c.check("Teams in the navigation", async () => {
      const v = await teamsLink(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present (UI change: a sidebar item, the lesson has a Teams menu in the top bar)" : "Missing" };
    });
    await c.check("Teams menu: Create a team", async () => {
      const t = (await lines(teamsMenu(page))).join("\n");
      return { pass: /Create a team/.test(t), detail: `Menu: ${t.replace(/\n/g, " | ").slice(0, 150)}` };
    });
    await c.check("Teams menu: Invite people to Jira", async () => {
      const t = (await lines(teamsMenu(page))).join("\n");
      const exact = /Invite people to Jira/.test(t);
      const any = /Invite people/.test(t);
      return { pass: exact, detail: exact ? "Present" : any ? "UI change: now 'Invite people'" : "Missing" };
    });
    await c.check("Teams menu: Search people and teams", async () => {
      const t = (await lines(teamsMenu(page))).join("\n");
      const v = /Search people and teams/.test(t);
      return { pass: v, detail: v ? "Present" : "UI change: not in the menu" };
    });
    await c.check("Teams menu: 'Your teams' list with the user's teams", async () => {
      const t = (await lines(teamsMenu(page))).join("\n");
      const v = /Your teams/i.test(t);
      return { pass: v, detail: v ? "Present" : "Missing (test data: the test account is in no teams)" };
    });
  },
});
