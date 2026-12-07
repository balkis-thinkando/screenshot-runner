// Lesson:  AUC-1431 - Manage Confluence space content using analytics
//          https://community.atlassian.com/learning/lesson/manage-confluence-space-content-using-analytics
// Image:   #1, space home with Apps expanded in the sidebar (Apps section outlined, arrow to Analytics)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/d14lli4l8e674883u6x5ycv11xyx8y71.png
// Recipe:  public.screenshot_recipes where asset_id = 'd14lli4l8e674883u6x5ycv11xyx8y71'
// Stand-in: the lesson uses a Marketing space home; the recipe uses the SyncUp course space. Apps is only
// expanded in the sidebar (display state); nothing in it is opened.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { SPACE, fakePeopleLinks } from "../lib/b3-conf";
import { openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, markers, renameOrg, spotlight } from "../lib/tweaks";

const side = (page: Page) => page.locator("#side-navigation");
const apps = (page: Page) => side(page).getByRole("button", { name: /^Apps/ }).or(side(page).getByRole("link", { name: /^Apps$/ })).first();
// The expanded Apps section: the Apps row down to the last app ("Explore more apps")
const appsItems = (page: Page) => side(page).getByText(/^(Your apps|Automation|Calendars|Analytics|Explore more apps)$/);

runRecipe({
  file: "AUC-1431-1",
  assetId: "d14lli4l8e674883u6x5ycv11xyx8y71",
  title: "AUC-1431 #1 - Space sidebar Apps, Analytics",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, `/wiki/spaces/${SPACE.key}/overview`, page.locator('[data-testid="title-text"], h1').first(), "the space home");
    await apps(page).waitFor({ timeout: 30_000 });
    if ((await apps(page).getAttribute("aria-expanded")) !== "true") await apps(page).click();
    await side(page).getByText("Your apps", { exact: true }).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeSignedInUser(page, FAKE_PEOPLE[5]);
    await fakePeopleLinks(page);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    // From the Apps row down to "Explore more apps" (Calendars also shows lower in the sidebar)
    await spotlight(page, apps(page).or(side(page).getByText("Explore more apps", { exact: true }).first()), { markers: false });
    const analytics = side(page).getByText("Analytics", { exact: true });
    if (await analytics.count()) await markers(page, analytics.first(), "left", [120]);
  },

  // Space home content and the page tree are space data
  mask: (page) => [page.locator("#AkMainContent"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Sidebar: For you, Recent, Starred, Spaces, Apps", async () => {
      const labels = await texts(side(page).locator("a, button"));
      const want = ["For you", "Recent", "Starred", "Spaces", "Apps"];
      const got = labels.filter((l) => want.includes(l));
      return { pass: JSON.stringify(got.slice(0, 5)) === JSON.stringify(want), detail: `Now: ${got.join(", ")}` };
    });

    await c.check("Apps expands to 'Your apps': Automation, Calendars, Analytics, Explore more apps", async () => {
      const all = await texts(appsItems(page));
      const got = all.slice(0, all.indexOf("Explore more apps") + 1);
      const want = ["Your apps", "Automation", "Calendars", "Analytics", "Explore more apps"];
      const miss = want.filter((w) => !got.includes(w));
      return { pass: !miss.length, detail: `Now: ${got.join(", ")}${miss.length ? `; missing: ${miss.join(", ")}` : ""}` };
    });

    await c.check("Space home opens on the space title and its overview", async () => {
      const title = await page.locator('[data-testid="title-text"], #AkMainContent h1').first().isVisible();
      return { pass: title, detail: title ? "Space title shown" : "No space title" };
    });
  },
});
