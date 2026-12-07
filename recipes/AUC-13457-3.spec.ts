// Lesson:  AUC-13457 - View goals across Atlassian products
//          https://community.atlassian.com/learning/lesson/view-goals-across-atlassian-products
// Image:   #3 (Atlassian Home: the sidebar lists For you, Recent, Discover, Notifications, Status updates, Projects,
//          Tags, then the apps with Teams and Goals; Projects, Tags, Teams and Goals are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12RF.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12RF'
// Opens Atlassian Home and its sidebar "More" menu (Projects and the other items may sit there). Since late 2026 Home
// is "Rovo Home" (For you, New chat, Agents, Your work, Notifications, More), so the checks report which lesson items
// are missing. The greeting shows a fake name; recent chats and work are masked. Read only.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, hideMessages, renameOrg, spotlightAreas } from "../lib/tweaks";
import { homeNav, itemLabels, openHome } from "../lib/b4-jadmin";

const LESSON_NAV = ["For you", "Recent", "Discover", "Notifications", "Status updates", "Projects", "Tags"];
const OUTLINED = ["Projects", "Tags", "Teams", "Goals"];
const navItem = (page: Page, name: string) =>
  page.locator('nav a:visible, nav button:visible, [role="menuitem"]:visible, [role="menu"] a:visible').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first();

runRecipe({
  file: "AUC-13457-3",
  assetId: "AT12RF",
  title: "AUC-13457 #3 - Atlassian Home sidebar",
  product: "jira",

  async navigate(page) {
    await openHome(page);
    const more = homeNav(page).getByText("More", { exact: true }).first();
    if (await more.isVisible().catch(() => false)) {
      await more.click();
      await page.waitForTimeout(1_500);
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideMessages(page, ["Apologies, this site"]);
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    const areas = [];
    for (const n of OUTLINED) if (await navItem(page, n).isVisible().catch(() => false)) areas.push(navItem(page, n));
    if (areas.length) await spotlightAreas(page, areas);
  },

  mask: (page) => [page.locator("main, [role=main]").first(), page.getByText("Recents", { exact: true }).locator("xpath=following-sibling::*")],

  async checks(page, c) {
    await c.check("Home app name in the top bar", async () => {
      const t = await page.locator("header").first().innerText().catch(() => "");
      const name = /Rovo Home/.test(t) ? "Rovo Home" : /\bHome\b/.test(t) ? "Home" : "";
      return { pass: name === "Home", detail: name ? `"${name}"${name !== "Home" ? " (UI change: Home is now Rovo Home)" : ""}` : "No Home label" };
    });

    await c.check(`Sidebar: ${LESSON_NAV.join(", ")}`, async () => {
      const have = [...(await itemLabels(homeNav(page))), ...(await itemLabels(page.locator('[role="menu"]:visible').first()).catch(() => []))];
      const missing = LESSON_NAV.filter((n) => !have.includes(n));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; sidebar shows: ${have.slice(0, 12).join(", ")}` : "All present" };
    });

    await c.check(`Outlined items: ${OUTLINED.join(", ")}`, async () => {
      const missing: string[] = [];
      for (const n of OUTLINED) if (!(await navItem(page, n).isVisible().catch(() => false))) missing.push(n);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (UI change: not in the Rovo Home sidebar or its More menu)` : "All present" };
    });

    await c.check("Apps listed in the sidebar (Jira, Confluence...)", async () => {
      const have = await itemLabels(homeNav(page));
      const ok = have.includes("Jira") && have.includes("Confluence");
      return { pass: ok, detail: ok ? "Present" : "UI change: apps are no longer listed in the sidebar ('Go to' row and the app switcher instead)" };
    });
  },
});
