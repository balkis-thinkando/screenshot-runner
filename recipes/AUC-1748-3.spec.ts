// Lesson:  AUC-1748 - Use mission control to analyze and respond to Confluence site activity
//          https://community.atlassian.com/learning/lesson/use-confluence-mission-control
// Image:   #3, Mission control with the Suggestions card and the Mission control sidebar link outlined
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT16TO5.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT16TO5'
// The lesson shows the page scrolled so Suggestions is at the top. Try now is never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { adminLink, hideRolesBanners, openAdminPath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, renameOrg, spotlightAreas } from "../lib/tweaks";

const suggestions = (page: Page) => page.locator('[data-testid="admin-center-suggestion-section"]');
const LESSON_SUGGESTIONS = ["Manage your active, archived, and trashed spaces", "Check high-level permissions for users or groups"];

runRecipe({
  file: "AUC-1748-3",
  assetId: "AT16TO5",
  title: "AUC-1748 #3 - Mission control suggestions",
  product: "confluence",

  async navigate(page, s) {
    await openAdminPath(page, s, "/admin/center", "Mission control");
    await suggestions(page).waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    // As in the lesson: Suggestions near the top of the window
    await suggestions(page).evaluate((el) => {
      let box = el.parentElement;
      while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      (box ?? document.scrollingElement!).scrollTop += el.getBoundingClientRect().top - 124;
    });
    await page.waitForTimeout(800);
    await spotlightAreas(page, [adminLink(page, "admin-center"), suggestions(page)]);
  },

  // The suggestions and the cards below depend on site activity
  mask: (page) => [page.locator('[data-testid="card-container"]'), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Mission control is selected in the sidebar, under Monitoring", async () => {
      const current = await adminLink(page, "admin-center").getAttribute("aria-current");
      return { pass: current === "page", detail: `aria-current=${current}` };
    });

    await c.check("Monitoring lists Mission control, Analytics, Audit log", async () => {
      const labels = await texts(page.locator('[data-testid="app-navigation-admin-container"] a'));
      const got = labels.slice(labels.indexOf("Mission control"), labels.indexOf("Mission control") + 3);
      const pass = JSON.stringify(got) === JSON.stringify(["Mission control", "Analytics", "Audit log"]);
      return { pass, detail: `Now: ${got.join(", ")}` };
    });

    await c.check("Suggestions card titled 'Suggestions'", async () => {
      const title = (await suggestions(page).innerText()).split("\n")[0].trim();
      return { pass: title === "Suggestions", detail: `"${title}"` };
    });

    await c.check(`Suggestions: ${LESSON_SUGGESTIONS.join("; ")}, each with Try now and a more actions menu`, async () => {
      const text = await suggestions(page).innerText();
      const present = LESSON_SUGGESTIONS.filter((t) => text.includes(t));
      const tryNow = await suggestions(page).getByText("Try now", { exact: true }).count();
      const more = await suggestions(page).getByRole("button", { name: /more actions/i }).count();
      const titles = await texts(suggestions(page).locator("h3, h4, strong").filter({ hasText: /^(Manage|Check|Review|Turn|Set|Try|Add|Remove|Archive) / }));
      const pass = present.length === LESSON_SUGGESTIONS.length && titles.length === LESSON_SUGGESTIONS.length && tryNow >= 2 && more >= 2;
      return { pass, detail: `Suggestions now: ${titles.join("; ")}; ${tryNow} Try now, ${more} more actions` };
    });

    await c.check("External access features card below Suggestions (Guests, Public links, Anonymous access)", async () => {
      const card = page.locator('[data-testid="card-container"]').filter({ hasText: "External access features" }).first();
      const t = await card.innerText().catch(() => "");
      const got = ["Guests", "Public links", "Anonymous access"].filter((x) => t.includes(x));
      return { pass: got.length === 3, detail: t ? `Shows: ${got.join(", ")}` : "No External access features card" };
    });
  },
});
