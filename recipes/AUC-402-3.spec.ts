// Lesson:  AUC-402 - Start navigating Confluence
//          https://community.atlassian.com/learning/lesson/explore-confluence-navigation
// Image:   #3, section "What is a space?" (a second space home, Q1 Engagement Campaign; the space name in the sidebar outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/5n34wb3878le08vh76edad223ufnm8tu.png
// Recipe:  public.screenshot_recipes where asset_id = '5n34wb3878le08vh76edad223ufnm8tu'
// Opens the NimbusStack (MPA) space home as the second space (the lesson uses Q1 Engagement Campaign). The lesson image is cropped to the top of the window (about 510 px), so the capture is clipped.
// Nothing is clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks } from "../lib/b3-conf";
import { hideSideButtons, openSpaceHomeOf, OTHER_SPACE, spaceNameRow } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const KEY = OTHER_SPACE.key;

runRecipe({
  file: "AUC-402-3",
  assetId: "5n34wb3878le08vh76edad223ufnm8tu",
  title: "AUC-402 #3 - Space name in the sidebar",
  product: "confluence",

  async navigate(page, s) {
    await openSpaceHomeOf(page, s, KEY);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideSideButtons(page);
    await dimAreas(page, [spaceNameRow(page)]);
    await page.mouse.move(1279, 799);
  },

  clip: { x: 0, y: 0, width: 1280, height: 512 },

  // The space home content is the space's own and is dimmed
  mask: (page) => [main(page).locator('[data-testid="renderer"], .ak-renderer-document').first()],

  async checks(page, c) {
    await c.check("Space name row in the sidebar is selected (the space home is open)", async () => {
      const row = spaceNameRow(page);
      const cur = await row.evaluate((el) => (el.closest("a") ?? el.querySelector("a"))?.getAttribute("aria-current") ?? el.getAttribute("aria-current")).catch(() => null);
      return { pass: cur === "page", detail: `aria-current: ${cur}` };
    });

    await c.check("Space name row has a More actions (...) button", async () => {
      const v = await page.locator('[data-testid="app-navigation-space-container"]').getByRole("button", { name: "More actions" }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Not found" };
    });

    await c.check("Shortcuts and Content under the space name", async () => {
      const nav = page.locator("#side-navigation");
      const sc = await nav.getByRole("button", { name: "Shortcuts", exact: true }).or(nav.getByText("Shortcuts", { exact: true })).first().isVisible().catch(() => false);
      const ct = await nav.getByRole("button", { name: "Content", exact: true }).or(nav.getByText("Content", { exact: true })).first().isVisible().catch(() => false);
      return { pass: sc && ct, detail: `Shortcuts: ${sc}; Content: ${ct}` };
    });

    await c.check("Space home header: Share and 'Star this space'", async () => {
      const share = await main(page).getByRole("button", { name: /^Share/ }).first().isVisible().catch(() => false);
      const star = await main(page).getByRole("button", { name: /Star this space|Unstar this space/ }).first().isVisible().catch(() => false);
      return { pass: share && star, detail: `Share: ${share}; Star this space button: ${star}${star ? "" : " (the header now has Edit, Share, copy link and More actions)"}` };
    });

    await c.check("Space title with a cover image above it", async () => {
      const t = (await main(page).locator('[data-testid="title-text"], h1').first().innerText().catch(() => "")).trim();
      const cover = await main(page).locator('[data-testid*="cover"], [data-testid*="header-image"]').first().isVisible().catch(() => false);
      return { pass: !!t && cover, detail: `Title: ${t ? "present" : "missing"}; cover image: ${cover}` };
    });
  },
});
