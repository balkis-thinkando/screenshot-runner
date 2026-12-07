// Lesson:  AUC-13077 - Compare Jira company-managed project vs team-managed project
//          https://community.atlassian.com/learning/lesson/compare-jira-company-managed-project-vs-team-managed-project
// Image:   #1 (MOBL Cowboys board of Mobile Dev; the "..." menu of Mobile Dev in the sidebar is open and outlined,
//          and an arrow points at its footer "Software space, Company-managed")
//          https://dam-cdn.atl.orangelogic.com/CDNLink/78rx1210cp0k454jj7e32l6i77w75nh7.png
// Recipe:  public.screenshot_recipes where asset_id = '78rx1210cp0k454jj7e32l6i77w75nh7'
// Opens the MOBL Cowboys board (Mobile Dev, the lesson's space) and opens "More actions for Mobile Dev" in the
// sidebar. No menu item is clicked. Cards are masked; people get fake initials.

import { Page, test } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { markers, spotlight } from "../lib/tweaks";
import { boardArea, boardTweaks, MULTI, openBoard } from "../lib/b3-jboards";
import { checkSpaceMenu, fitInWindow, spaceMenu } from "../lib/b4-jspaces";

const moreButton = (page: Page) => page.getByRole("button", { name: "More actions for Mobile Dev" }).first();
const footer = (page: Page) => spaceMenu(page).getByText(/managed$/).first();

runRecipe({
  file: "AUC-13077-1",
  assetId: "78rx1210cp0k454jj7e32l6i77w75nh7",
  title: "AUC-13077 #1 - Space menu with the space type",
  product: "jira",

  async navigate(page, s) {
    // The board can take minutes to load on the test site
    test.setTimeout(300_000);
    await openBoard(page, s, MULTI);
    await moreButton(page).hover().catch(() => {});
    await moreButton(page).click();
    await page.getByText("Archive space", { exact: true }).first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    // The menu runs past the bottom of the 800 px window; lift it so its footer shows (display only)
    await fitInWindow(spaceMenu(page));
    await spotlight(page, spaceMenu(page), { markers: false });
    await markers(page, footer(page), "left", [80]).catch(() => {});
  },

  mask: (page) => [boardArea(page)],

  async checks(page, c) {
    await checkSpaceMenu(c, page, ["Software space", "Company-managed"]);
    await c.check("Board 'MOBL Cowboys' open behind the menu", async () => {
      const v = await page.getByText("MOBL Cowboys", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
