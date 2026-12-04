// Lesson:  AUC-1430 - Use mission control to improve your Confluence spaces
//          https://community.atlassian.com/learning/lesson/use-mission-control-to-improve-your-confluence-spaces
// Image:   #1, Space settings > Mission control (no annotations)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/746g61633oi3065m41g6eb13o3nbkv36.png
// Recipe:  public.screenshot_recipes where asset_id = '746g61633oi3065m41g6eb13o3nbkv36'
// Stand-in: the lesson uses a Marketing space; the recipe uses the SyncUp course space, where the test account is a
// space admin. The roles promotion banner (not in the lesson) is hidden; space admins get fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { SPACE, fakePeopleLinks } from "../lib/b3-conf";
import { hideRolesBanners, openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, renameOrg } from "../lib/tweaks";

const side = (page: Page) => page.locator("#side-navigation");
const main = (page: Page) => page.locator("#AkMainContent");
const card = (page: Page, title: string) => main(page).locator("h2, h3").filter({ hasText: new RegExp(`^\\s*${title}\\s*$`) }).first();

runRecipe({
  file: "AUC-1430-1",
  assetId: "746g61633oi3065m41g6eb13o3nbkv36",
  title: "AUC-1430 #1 - Space mission control",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, `/wiki/spaces/${SPACE.key}/settings/mission-control`, main(page).locator("h1", { hasText: "Mission control" }).first(), "space Mission control");
    await card(page, "Space admins").waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await fakeSignedInUser(page, FAKE_PEOPLE[5]);
    await fakePeopleLinks(page);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
  },

  // Counts and the list of admins change with site activity
  mask: (page) => [main(page).getByText(/^\d+$/), main(page).locator('[data-testid="main-stat"]'), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Sidebar: 'Space settings' header, space name and 'Jump to setting...' search", async () => {
      const hdr = await side(page).getByText("Space settings", { exact: true }).first().isVisible();
      const jump = await side(page).getByPlaceholder(/Jump to setting/).isVisible().catch(() => false);
      return { pass: hdr && jump, detail: `Header ${hdr ? "present" : "missing"}; Jump to setting ${jump ? "present" : "missing"}` };
    });

    await c.check("Sidebar top items: Mission control (selected), Automation, Content manager, Space details, Analytics", async () => {
      const labels = await texts(side(page).getByRole("link"));
      const at = labels.indexOf("Mission control");
      const got = labels.slice(at, at + 6).filter((l) => !/^(General|Space access|Content)$/.test(l));
      const want = ["Mission control", "Automation", "Content manager", "Space details", "Analytics"];
      const pass = JSON.stringify(got.slice(0, 5)) === JSON.stringify(want);
      return { pass, detail: `Now: ${got.join(", ")}` };
    });

    await c.check("Overview card: Total content, Content views, Content created and 'Refreshes daily'", async () => {
      const got = [];
      for (const t of ["Total content", "Content views", "Content created"]) if (await card(page, t).isVisible()) got.push(t);
      const ref = await main(page).getByText("Refreshes daily").first().isVisible();
      return { pass: got.length === 3 && ref, detail: `Metrics: ${got.join(", ")}; Refreshes daily ${ref}` };
    });

    await c.check("External access features: Guests, Public links, Anonymous access and 'Manage space permissions'", async () => {
      const box = card(page, "External access features").locator("xpath=ancestor::*[.//a][1]");
      const t = await box.innerText().catch(() => "");
      const items = ["Guests", "Public links", "Anonymous access"].filter((x) => t.includes(x));
      const link = await main(page).getByRole("link", { name: "Manage space permissions" }).or(main(page).getByRole("button", { name: "Manage space permissions" })).first().isVisible();
      const now = await texts(main(page).getByRole("link", { name: /^Manage space/ }).or(main(page).getByRole("button", { name: /^Manage space/ })));
      return { pass: items.length === 3 && link, detail: `Items: ${items.join(", ")}; link now: ${now.join(", ") || "none"}` };
    });

    await c.check("Space admins card listed below", async () => {
      const v = await card(page, "Space admins").isVisible();
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
