// Lesson:  AUC-1511 - Customize Confluence for a branded look and feel
//          https://community.atlassian.com/learning/lesson/confluence-customization-for-branded-look-and-feel
// Image:   #2, a page with the app switcher open: a column of site icons on the left, apps (Company hub, Jira,
//          Confluence, Loom, Focus, Talent, "14 More"), Discover more apps, recent sites and "Manage list"; the
//          switcher button and the panel outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/46175eo0i601wk5245ypc7dp83071t7b.png
// Recipe:  public.screenshot_recipes where asset_id = '46175eo0i601wk5245ypc7dp83071t7b'
// Opens the SyncUp "Engineering onboarding guide" (the lesson uses an "Audit compliance" page) and the app switcher
// ("Switch sites or apps"). Nothing in it is clicked. The site name is shown as the display org name.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, PAGE } from "../lib/b3-conf";
import { fakeByline, hideBackToTop } from "../lib/b2-editor";
import { hideSideButtons, openPageOf } from "../lib/b4-cspace";

const switcher = (page: Page) => page.getByRole("button", { name: "Switch sites or apps" }).first();
const panel = (page: Page) => page.locator('[role="dialog"], [role="menu"], [data-testid*="switcher"]').filter({ hasText: /Confluence/ }).filter({ hasText: /Jira/ }).last();

runRecipe({
  file: "AUC-1511-2",
  assetId: "46175eo0i601wk5245ypc7dp83071t7b",
  title: "AUC-1511 #2 - App switcher",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
    await switcher(page).click();
    await panel(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideSideButtons(page);
    await dimAreas(page, [switcher(page), panel(page)]);
    await page.mouse.move(1279, 799);
  },

  // Recommended and recent items depend on the account's use
  mask: (page) => [page.getByText(/^Recommended for your team$/).locator("xpath=../..")],

  async checks(page, c) {
    const text = async () => (await panel(page).innerText().catch(() => "")).replace(/[ \t]+/g, " ");

    await c.check("Apps listed: Jira, Confluence", async () => {
      const t = await text();
      const missing = ["Jira", "Confluence"].filter((a) => !new RegExp(`^${a}$`, "m").test(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Both present" };
    });

    await c.check("'More' entry for the other apps", async () => {
      const m = (await text()).match(/^\d+ [Mm]ore$/m);
      return { pass: !!m, detail: m ? `Entry: ${m[0]}` : "No 'N more' entry" };
    });

    await c.check("Discover more apps: More Atlassian apps", async () => {
      const t = await text();
      const ok = /Discover more apps/.test(t) && /More Atlassian apps/.test(t);
      return { pass: ok, detail: ok ? "Present" : "No 'Discover more apps' section (the switcher now shows an Apps list and 'Recommended for your team')" };
    });

    await c.check("Manage list button", async () => {
      const v = await panel(page).getByRole("button", { name: "Manage list" }).or(panel(page).getByRole("link", { name: "Manage list" })).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No Manage list button" };
    });

    await c.check("Column of site icons on the left", async () => {
      const t = await text();
      const site = /^(Apex|learning-vkpy|learning-cuoe)$/m.test(t);
      return { pass: false, detail: `No site icon column; the panel starts with a site picker (${site ? "the test site" : "a site"}) above the Apps list` };
    });
  },
});
