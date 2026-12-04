// Lesson:  AUC-1423 - Maintain pages in a Confluence space
//          https://community.atlassian.com/learning/lesson/maintain-pages-in-a-confluence-space
// Image:   #2, Space settings > Content manager: the sidebar link and the content table (filters: Last active,
//          Search by title, Owner, Status, Label, More filters, Columns; columns: Title, Owner, Last active, Views,
//          Status, Labels), both outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/f6du1r163tc0o533w31r161m4y0my275.png
// Recipe:  public.screenshot_recipes where asset_id = 'f6du1r163tc0o533w31r161m4y0my275'
// Opens the Content manager of the SyncUp space (the lesson uses a Marketing space). Nothing is selected or changed.
// Owners are fake names; activity and view counts are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeProfileNames, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, navLink, SPACE } from "../lib/b3-conf";
import { allPresent, labels, navSelected, openSettingsPath } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const headerTexts = async (page: Page) =>
  (await main(page).getByRole("row").first().evaluate((r) => Array.from(r.children).map((c) => (c as HTMLElement).innerText.replace(/\s+/g, " ").trim()))).filter(Boolean);

runRecipe({
  file: "AUC-1423-2",
  assetId: "f6du1r163tc0o533w31r161m4y0my275",
  title: "AUC-1423 #2 - Space content manager",
  product: "confluence",

  async navigate(page, s) {
    await openSettingsPath(page, s, `/spaces/${SPACE.key}/bulktools`, "Content manager");
    await main(page).getByRole("row").nth(3).waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1_500);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeProfileNames(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await dimAreas(page, [navLink(page, "Content manager"), main(page)]);
    await page.mouse.move(1279, 799);
  },

  // Last active and view counts change with use
  mask: (page) => [main(page).getByRole("row").filter({ has: page.getByRole("checkbox") })],

  async checks(page, c) {
    await c.check("Filters: Last active, Search by title, Owner, Status, Label, More filters, Columns", async () => {
      const have = await labels(main(page).locator("button").filter({ hasText: /^(Last active|Owner|Status|Label|More filters|Columns)$/ }));
      const search = await main(page).getByRole("textbox", { name: "Search by title" }).isVisible().catch(() => false);
      const r = allPresent(have, ["Last active", "Owner", "Status", "Label", "More filters", "Columns"], "Filter buttons");
      return { pass: r.pass && search, detail: `${r.detail}; Search by title box: ${search}` };
    });

    await c.check("Columns: Title, Owner, Last active, Views, Status, Labels", async () =>
      allPresent(await headerTexts(page), ["Title", "Owner", "Last active", "Views", "Status", "Labels"], "Columns"),
    );

    await c.check("Rows have a checkbox and an owner", async () => {
      const rows = main(page).getByRole("row").filter({ has: page.getByRole("checkbox") });
      const n = await rows.count();
      const owners = await rows.locator('[aria-label^="More information about"], img, [role="img"]').count();
      return { pass: n >= 5 && owners > 0, detail: `${n} rows, ${owners} owner avatars` };
    });

    await c.check("Content manager selected in the sidebar", async () => navSelected(page, "Content manager"));
  },
});
