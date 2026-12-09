// Lesson:  AUC-1727 - Create search filters in Jira
//          https://community.atlassian.com/learning/lesson/create-jira-search-filters
// Image:   #2, section "Organize and find filters" (a saved, starred filter open; the sidebar Filters section
//          expanded with a Starred list of two filters outlined, an arrow pointing at it)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/ng62pyewm6owq6ext82p4y8vhpc673al.png
// Recipe:  public.screenshot_recipes where asset_id = 'ng62pyewm6owq6ext82p4y8vhpc673al'
// Opens the saved filter "High priority To Do items" (SUBSCRIBE_FILTER) and outlines the sidebar Filters section,
// expanded. The test account has no starred filters (and starring one would change its settings), so the Starred list
// is missing (reported by a check). Results and recent sidebar items are masked. Nothing is saved.

import { Page, test } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { openSignedIn } from "../lib/jira";
import { fakeNames, spotlight } from "../lib/tweaks";
import { closeTours, jiraPeopleTweaks } from "../lib/b2-jira";
import { hideSidebarAd } from "../lib/b3-jboards";
import { sidebarFilters, sidebarRecent, SUBSCRIBE_FILTER } from "../lib/b3-jsearch";
import { markBlock } from "../lib/b5-jreports";

// The Filters item with its expanded list (Search work items, recent and starred filters, Default filters)
const filtersBlock = (page: Page) => markBlock(page, "Filters", /Search work items[\s\S]*(Default filters|View all filters)/, "sidebar-filters", 760);

runRecipe({
  file: "AUC-1727-2",
  assetId: "ng62pyewm6owq6ext82p4y8vhpc673al",
  title: "AUC-1727 #2 - Starred filters in the sidebar",
  product: "jira",

  async navigate(page, s) {
    test.setTimeout(300_000);
    await openSignedIn(page, s, `/issues/?filter=${SUBSCRIBE_FILTER.id}`);
    await page.getByText(/^\d+ of \d+\+?$/).or(page.locator("table tbody tr")).first().waitFor({ timeout: 120_000 });
    const h1 = (await page.locator("h1").first().innerText()).split("\n")[0].trim();
    if (h1 !== SUBSCRIBE_FILTER.name) throw new Error(`Test data: filter ${SUBSCRIBE_FILTER.id} is now "${h1.slice(0, 60)}"`);
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await closeTours(page);
    // The Filters section of the sidebar is expanded in the lesson
    const expanded = await sidebarFilters(page).getAttribute("aria-expanded").catch(() => null);
    if (expanded === "false") await sidebarFilters(page).click().catch(() => {});
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideSidebarAd(page);
    await jiraPeopleTweaks(page, s);
    await fakeNames(page, "Assignee");
    await fakeNames(page, "Reporter");
    await spotlight(page, await filtersBlock(page), { markers: false });
  },

  mask: (page) => [page.locator("table tbody"), page.getByText(/^\d+ of \d+\+?$/), ...sidebarRecent(page)],

  async checks(page, c) {
    await c.check("Saved filter open: name, star, Filter details", async () => {
      const h1 = (await page.locator("h1").first().innerText()).split("\n")[0].trim();
      const details = await page.locator('[data-testid="custom-filters.ui.details-popup.button"]').isVisible().catch(() => false);
      return { pass: h1 === SUBSCRIBE_FILTER.name && details, detail: `"${h1}"; Filter details: ${details}` };
    });
    await c.check("Filter is starred (filled star)", async () => {
      const unstar = await page.getByRole("button", { name: /^(Unstar|Remove from starred)/i }).first().isVisible().catch(() => false);
      return { pass: unstar, detail: unstar ? "Starred" : "Needs test data: the filter is not starred for the test account" };
    });
    await c.check("Sidebar Filters expanded: Search work items, Starred list with two filters, Default filters", async () => {
      const t = await (await filtersBlock(page)).innerText().catch(() => "");
      const search = /Search work items/.test(t);
      const all = /View all filters|Default filters/.test(t);
      const starred = /Starred/.test(t);
      return {
        pass: search && all && starred,
        detail: `Search work items: ${search}; Default filters: ${all}; Starred list: ${starred ? "present" : "missing (needs test data: two starred filters)"}`,
      };
    });
  },
});
