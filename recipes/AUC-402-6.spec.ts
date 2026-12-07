// Lesson:  AUC-402 - Start navigating Confluence
//          https://community.atlassian.com/learning/lesson/explore-confluence-navigation
// Image:   #6, section "How do you find content within a space?" (space home; in the sidebar page tree a parent
//          item and the items under it outlined, with "Parent page" and "Child pages" callouts)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/u8w7muxms3v430a7qx6bw4w0mxmr0sj7.png
// Recipe:  public.screenshot_recipes where asset_id = 'u8w7muxms3v430a7qx6bw4w0mxmr0sj7'
// Opens the SyncUp space home (the lesson uses a Marketing space). As in the lesson, the outline covers the
// "Decisions" folder (collapsed, with a chevron) and the next three pages (bullets, no children). Callouts are
// drawn display-only. Nothing is clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { fakePeopleLinks, outline, SPACE } from "../lib/b3-conf";
import { hideBackToTop } from "../lib/b2-editor";
import { callout, hideSideButtons, openSpaceHomeOf, treeLink } from "../lib/b4-cspace";

const PARENT = "Decisions";
const CHILDREN = ["Communication with the Loop", "Intake Form", "Template - Project plan"];
const main = (page: Page) => page.locator("#AkMainContent");

runRecipe({
  file: "AUC-402-6",
  assetId: "u8w7muxms3v430a7qx6bw4w0mxmr0sj7",
  title: "AUC-402 #6 - Parent and child pages in the page tree",
  product: "confluence",

  async navigate(page, s) {
    await openSpaceHomeOf(page, s, SPACE.key);
    await treeLink(page, PARENT).waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideSideButtons(page);
    const parent = treeLink(page, PARENT);
    const children = CHILDREN.map((t) => treeLink(page, t));
    await outline(page, [parent, ...children]);
    const p = (await parent.boundingBox())!;
    const c1 = (await children[1].boundingBox())!;
    await callout(page, [parent], "Parent page", { x: 600, y: p.y + p.height / 2 - 19 });
    await callout(page, children, "Child pages", { x: 460, y: c1.y + c1.height / 2 - 19 });
    await page.mouse.move(1279, 799);
  },

  // The space home body is the space's own content
  mask: (page) => [main(page).locator('[data-testid="renderer"], .ak-renderer-document').first()],

  async checks(page, c) {
    await c.check("Parent item has an expand chevron", async () => {
      const has = await treeLink(page, PARENT).evaluate((a) => {
        for (let el: Element | null = a, i = 0; el && i < 4; el = el.parentElement, i++) {
          if (el.querySelector('button[aria-label*="xpand"], [aria-expanded]')) return true;
        }
        return false;
      });
      return { pass: has, detail: has ? "Chevron present" : "No expand control next to the parent" };
    });

    await c.check("Child pages listed under the space in the tree", async () => {
      const missing = [];
      for (const t of CHILDREN) if (!(await treeLink(page, t).isVisible().catch(() => false))) missing.push(t);
      return { pass: !missing.length, detail: missing.length ? `Test data: not in the tree: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Tree has Search by title and a Create (+) button", async () => {
      const nav = page.locator("#side-navigation");
      const search = await nav.getByPlaceholder("Search by title").or(nav.getByRole("textbox", { name: /Search by title/ })).first().isVisible().catch(() => false);
      const create = await nav.getByRole("button", { name: /^Create/ }).first().isVisible().catch(() => false);
      return { pass: search && create, detail: `Search by title: ${search}; Create: ${create}` };
    });
  },
});
