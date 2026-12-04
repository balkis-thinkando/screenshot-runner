// Lesson:  AUC-13463 - Jira project template types
//          https://community.atlassian.com/learning/lesson/jira-project-template-types
// Image:   #3 (Platform Development space settings > Details with the "..." menu open: Save as template, Archive,
//          Move to trash; the button and menu are outlined)
//          Asset 0vl74r0110n0d7i17jopwqil3k674bs2
// Recipe:  public.screenshot_recipes where asset_id = '0vl74r0110n0d7i17jopwqil3k674bs2'
// Opens the Details page of Platform Development (PLAT) space settings, the lesson's space, and opens the "..." menu.
// No menu item is clicked and the details form is not edited.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hideSidebarAd } from "../lib/b3-jboards";
import { checkLines, keepSpaceIcons, lines, main, openAndWait, openMenu, settingsNav, visibleMenuItems } from "../lib/b4-jspaces";

const moreButton = (page: Page) =>
  main(page).getByRole("button", { name: /^(More actions|More|Actions|\.\.\.|Space actions)/ }).first();

runRecipe({
  file: "AUC-13463-3",
  assetId: "0vl74r0110n0d7i17jopwqil3k674bs2",
  title: "AUC-13463 #3 - Space details actions menu",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/software/c/projects/PLAT/settings/details", (p) => p.getByRole("heading", { name: "Details" }), "PLAT space settings Details");
    await moreButton(page).click();
    await page.locator('[role="menuitem"]:visible').first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await keepSpaceIcons(page);
    await jiraPeopleTweaks(page, s);
    await spotlightAreas(page, [[moreButton(page), openMenu(page)]]);
  },

  async checks(page, c) {
    await c.check("Space settings of 'Platform Development', a software space", async () => {
      const nav = await lines(settingsNav(page));
      const ok = nav.includes("Space settings") && nav.includes("Platform Development") && nav.includes("Software space");
      return { pass: ok, detail: ok ? "Present" : `Sidebar starts: ${nav.slice(0, 4).join(" / ")}` };
    });
    await checkLines(c, "Settings nav: Details, Summary, People, Permissions, Notifications, Automation, Features, Toolchain, Workflows, Work items, Versions, Components, Development tools, Apps",
      settingsNav(page), ["Details", "Summary", "People", "Permissions", "Notifications", "Automation", "Features", "Toolchain", "Workflows", "Work items", "Versions", "Components", "Development tools", "Apps"], "UI change");
    await checkLines(c, "Breadcrumb 'Spaces / Platform Development / Space settings' and heading Details", main(page),
      ["Spaces", "Platform Development", "Space settings", "Details"]);
    await checkLines(c, "Details form: Change icon, Name, Space key, URL", main(page), ["Change icon", "Name", "Space key", "URL"], "", true);
    await c.check("Menu items: Save as template, Archive, Move to trash", async () => {
      const items = await visibleMenuItems(page);
      const want = ["Save as template", "Archive", "Move to trash"];
      const missing = want.filter((w) => !items.includes(w));
      return { pass: !missing.length, detail: `Items: ${items.join(", ")}` };
    });
  },
});
