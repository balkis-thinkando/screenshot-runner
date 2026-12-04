// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #2 (board of a team-managed software space; the "+" (add view) popup is open with Forms selected: preview,
//          "Collect information for your team with forms." and Add to navigation; the popup is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P8G.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P8G'
// Opens the board of M0018 - Community Events Office (MCE), a team-managed software space without a Forms tab (the
// lesson uses its own space; SyncUp already has Forms, so Forms is not offered there), opens the "+" popup and
// selects Forms in its list. Add to navigation is never clicked, so no tab is added.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { boardTweaks, selectedTab } from "../lib/b3-jboards";
import { lines, openAndWait } from "../lib/b4-jspaces";

const addTab = (page: Page) => page.locator('[data-testid="navigation-kit-add-tab.ui.trigger"]').first();
const popup = (page: Page) => page.locator('[data-testid="navigation-kit-add-tab.ui.popup"]').first();
const list = (page: Page) => page.locator('[data-testid="navigation-kit-add-tab.ui.content.list"]').first();
const formsItem = (page: Page) => list(page).getByText("Forms", { exact: true }).first();
const detailsHeading = (page: Page) => page.locator('[data-testid="navigation-kit-add-tab.ui.content.details.tab-details.heading"]').first();

runRecipe({
  file: "AUC-13451-2",
  assetId: "AT14P8G",
  title: "AUC-13451 #2 - Add view popup with Forms",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/software/projects/MCE/boards/251", addTab, "MCE board");
    await addTab(page).click();
    await list(page).waitFor({ timeout: 15_000 });
    // Selecting an item only shows its preview; Add to navigation is not clicked
    if (await formsItem(page).isVisible().catch(() => false)) {
      await formsItem(page).click();
      await page.waitForTimeout(1_500);
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await spotlight(page, popup(page), { markers: false });
  },

  mask: (page) => [page.locator('[data-testid="platform-board-kit.ui.card.card"]')],

  async checks(page, c) {
    await c.check("Board of a team-managed software space (Board tab selected)", async () => {
      const sel = await selectedTab(page);
      return { pass: sel === "Board", detail: `Selected tab: "${sel}"` };
    });
    await c.check("Popup list 'Views' offers Forms", async () => {
      const items = await lines(list(page));
      return { pass: items.includes("Views") && items.includes("Forms"), detail: `List: ${items.join(", ")}` };
    });
    await c.check("Lesson's list items: Deployments, Forms, On-call, Releases, Reports, Security", async () => {
      const items = await lines(list(page));
      const missing = ["Deployments", "Forms", "On-call", "Releases", "Reports", "Security"].filter((w) => !items.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (the list depends on the space's features and tabs)` : "All present" };
    });
    await c.check("Forms selected: heading, 'Collect information for your team with forms.', Add to navigation", async () => {
      const h = (await detailsHeading(page).innerText().catch(() => "")).trim();
      const t = (await lines(popup(page))).join(" ");
      const desc = /Collect information for your team with forms\./.test(t);
      const add = await popup(page).getByRole("button", { name: "Add to navigation" }).isVisible().catch(() => false);
      return { pass: h === "Forms" && desc && add, detail: `Heading: "${h}"; description: ${desc}; Add to navigation: ${add}` };
    });
  },
});
