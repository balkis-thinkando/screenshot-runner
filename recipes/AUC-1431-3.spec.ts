// Lesson:  AUC-1431 - Manage Confluence space content using analytics
//          https://community.atlassian.com/learning/lesson/manage-confluence-space-content-using-analytics
// Image:   #3, a page with its byline outlined (owner, last updated, read time, Analytics)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/44h4702pepb2rgn02ijl0801g7gs301k.png
// Recipe:  public.screenshot_recipes where asset_id = '44h4702pepb2rgn02ijl0801g7gs301k'
// Stand-in: the lesson uses a Marketing project charter; the recipe uses the SyncUp "Engineering onboarding guide"
// (ROVO_PAGE). People on the page get fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { ROVO_PAGE } from "../lib/confluence";
import { fakePeopleLinks } from "../lib/b3-conf";
import { openSitePath } from "../lib/b4-cadmin";
import { hideBackToTop } from "../lib/b2-editor";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, renameOrg, spotlight } from "../lib/tweaks";

const byline = (page: Page) => page.locator('[data-testid="byline-single-line"]').or(page.locator('[data-testid="content-title-and-byline"] [data-testid*="byline"]')).first();
const owner = (page: Page) => page.locator('[data-testid="owner-with-contributors-dropdown-trigger"]').first();
const analytics = (page: Page) => page.locator('[data-testid="analytics-byline"]').first();

runRecipe({
  file: "AUC-1431-3",
  assetId: "44h4702pepb2rgn02ijl0801g7gs301k",
  title: "AUC-1431 #3 - Page byline with Analytics",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, `/wiki/spaces/${ROVO_PAGE.space}/pages/${ROVO_PAGE.id}`, page.locator('[data-testid="title-text"]').first(), `page ${ROVO_PAGE.id}`);
    await byline(page).waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeSignedInUser(page, FAKE_PEOPLE[5]);
    await fakePeopleLinks(page);
    // The owner in the byline is not a profile link: give it a fake name too
    await owner(page).evaluate((el, fake) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const v = n.nodeValue ?? "";
        if (/\p{L}{2,}/u.test(v) && !/^\s*(By|Owned by)\s*$/.test(v)) n.nodeValue = v.replace(/^(\s*(?:By|Owned by)\s+)?.*$/s, (_m, p) => `${p ?? ""}${fake}`);
      }
    }, FAKE_PEOPLE[0]).catch(() => {});
    await hideBackToTop(page);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    await spotlight(page, byline(page), { markers: false });
  },

  // Page body and reactions are page data
  mask: (page) => [page.locator('[data-testid="pageContentRendererTestId"]'), page.locator('[data-testid="view-page-byline-reactions"]'), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Byline starts with 'Owned by' and the owner", async () => {
      const t = (await byline(page).innerText()).replace(/\s+/g, " ");
      const owned = /\bOwned by\b/.test(t);
      const by = /\bBy\b/.test(t);
      return { pass: owned, detail: owned ? "Owned by" : by ? "Now 'By <name>' instead of 'Owned by <name>'" : "No owner in the byline" };
    });

    await c.check("Byline shows a 'Last updated' date", async () => {
      const t = await byline(page).innerText();
      const pass = /Last updated/i.test(t);
      return { pass, detail: pass ? "Present" : "No 'Last updated' text in the byline" };
    });

    await c.check("Byline shows the read time ('n min read')", async () => {
      const t = await byline(page).innerText();
      const m = t.match(/\d+\s*min( read)?/);
      return { pass: !!m && /min read/.test(m[0]), detail: m ? `"${m[0]}"` : "No read time" };
    });

    await c.check("Analytics link with chart icon at the end of the byline", async () => {
      const v = await analytics(page).isVisible();
      const label = v ? (await analytics(page).innerText()).trim() : "";
      return { pass: v && /Analytics/.test(label), detail: v ? `Label "${label}"` : "No Analytics item in the byline" };
    });
  },
});
