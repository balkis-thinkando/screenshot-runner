// Lesson:  AUC-1511 - Customize Confluence for a branded look and feel
//          https://community.atlassian.com/learning/lesson/confluence-customization-for-branded-look-and-feel
// Image:   #3, Confluence administration > Look and feel > Header and footer, with a header and a footer typed
//          in (not saved); the sidebar link and the form outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1qh2845dcqx0k7j5o43ubhs251455r3f.png
// Recipe:  public.screenshot_recipes where asset_id = '1qh2845dcqx0k7j5o43ubhs251455r3f'
// Opens Header and footer and types the lesson's texts into the two boxes. Save is never clicked; the test closes
// the browser, so nothing changes on the site.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { adminNav } from "../lib/confluence";
import { dimAreas } from "../lib/b3-conf";
import { openWikiPath } from "../lib/b4-cspace";

const HEADER = "The information on this page is for customer-use only. Please do not share or distribute this material.";
const FOOTER = "For support, reach out to support@acme.inc.";
const main = (page: Page) => page.locator("#AkMainContent");
const box = (page: Page, name: string) => main(page).getByRole("textbox", { name }).first();
const navItem = (page: Page) => page.locator(adminNav).getByRole("link", { name: "Header and footer", exact: true }).first();
const title = (page: Page) => main(page).getByRole("heading", { name: "Header and footer" }).first();

runRecipe({
  file: "AUC-1511-3",
  assetId: "1qh2845dcqx0k7j5o43ubhs251455r3f",
  title: "AUC-1511 #3 - Header and footer administration",
  product: "confluence",

  async navigate(page, s) {
    await openWikiPath(page, s, "/admin/header-and-footer", title(page), "Header and footer");
    await box(page, "Header").fill(HEADER);
    await box(page, "Footer").click();
    await box(page, "Footer").fill(FOOTER);
    await page.waitForTimeout(500);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await navItem(page).scrollIntoViewIfNeeded().catch(() => {});
    const save = main(page).getByRole("button", { name: "Discard changes" }).first();
    await dimAreas(page, [navItem(page), [title(page), box(page, "Header"), save]]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Header and Footer boxes (wiki markup)", async () => {
      const h = await box(page, "Header").isVisible().catch(() => false);
      const f = await box(page, "Footer").isVisible().catch(() => false);
      const wiki = await main(page).getByText("wiki markup", { exact: true }).first().isVisible().catch(() => false);
      return { pass: h && f && wiki, detail: `Header box: ${h}; Footer box: ${f}; wiki markup link: ${wiki}` };
    });

    await c.check("Save and Discard changes buttons", async () => {
      const save = await main(page).getByRole("button", { name: "Save" }).first().isVisible().catch(() => false);
      const discard = await main(page).getByRole("button", { name: "Discard changes" }).first().isVisible().catch(() => false);
      return { pass: save && discard, detail: `Save: ${save}; Discard changes: ${discard}` };
    });

    await c.check("Look and feel > Header and footer selected in the sidebar", async () => {
      const cur = await navItem(page).getAttribute("aria-current").catch(() => null);
      return { pass: cur === "page", detail: `aria-current: ${cur}` };
    });

    await c.check("Look and feel group: Customize navigation, Themes, PDF export, Header and footer, Default space logo", async () => {
      const want = ["Customize navigation", "Themes", "PDF export", "Header and footer", "Default space logo"];
      const missing = [];
      for (const w of want) if (!(await page.locator(adminNav).getByRole("link", { name: w, exact: true }).first().isVisible().catch(() => false))) missing.push(w);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
