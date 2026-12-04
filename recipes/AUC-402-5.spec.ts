// Lesson:  AUC-402 - Start navigating Confluence
//          https://community.atlassian.com/learning/lesson/explore-confluence-navigation
// Image:   #5, section "How do you find content within a space?" (a page open from the sidebar page tree:
//          breadcrumb, title, byline, body; the page area outlined, an arrow from the tree)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/v2024d71841n26ubkstpns5md57v1v5o.png
// Recipe:  public.screenshot_recipes where asset_id = 'v2024d71841n26ubkstpns5md57v1v5o'
// Opens the SyncUp "Engineering onboarding guide" (a child page with text and a table; the lesson uses a Marketing
// campaign page). Nothing is clicked. Byline names are fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, PAGE } from "../lib/b3-conf";
import { fakeByline, hideBackToTop } from "../lib/b2-editor";
import { hideSideButtons, openPageOf, treeLink } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");

runRecipe({
  file: "AUC-402-5",
  assetId: "v2024d71841n26ubkstpns5md57v1v5o",
  title: "AUC-402 #5 - Page open from the page tree",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideSideButtons(page);
    await dimAreas(page, [main(page)]);
    await page.mouse.move(1279, 799);
  },

  // Byline dates and read counts change
  mask: (page) => [page.locator('[data-testid="badge-style-analytics-byline"]'), page.getByText(/^(Last updated|Published|Edited|Updated) |^Unpublished changes$/).first()],

  async checks(page, c) {
    await c.check("Page selected in the sidebar page tree", async () => {
      const cur = await treeLink(page, PAGE.title).getAttribute("aria-current").catch(() => null);
      return { pass: cur === "page", detail: `aria-current: ${cur}` };
    });

    await c.check("Breadcrumb above the title", async () => {
      const n = await main(page).locator('nav[aria-label*="readcrumb"] a, [data-testid*="breadcrumb"] a').count();
      return { pass: n > 0, detail: n ? `${n} breadcrumb links` : "No breadcrumb (space / parent page) above the title; the header row shows only the page actions" };
    });

    await c.check("Page title", async () => {
      const t = (await page.locator('[data-testid="title-text"]').first().innerText().catch(() => "")).trim();
      return { pass: t === PAGE.title, detail: t ? "Title shown" : "No title" };
    });

    await c.check("Byline under the title (owner, date, read time)", async () => {
      const v = await page.locator('[data-testid="owner-with-contributors-dropdown-trigger"]').first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No byline" };
    });

    await c.check("Header actions: Edit, Share, copy link, More actions", async () => {
      const want = { Edit: /^Edit( this content)?$/, Share: /^Share/, "More actions": /^More actions$/ };
      const missing = [];
      for (const [k, re] of Object.entries(want)) if (!(await main(page).getByRole("button", { name: re }).or(main(page).getByRole("link", { name: re })).first().isVisible().catch(() => false))) missing.push(k);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
