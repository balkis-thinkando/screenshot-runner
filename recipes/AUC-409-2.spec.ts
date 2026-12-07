// Lesson:  AUC-409 - Collaborate in Confluence
//          https://community.atlassian.com/learning/lesson/collaborate-in-confluence
// Image:   #2, page view with the More actions menu open and Export hovered: the submenu Export to Word, Export
//          to PDF ("Export to PDF" outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1TPKU.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1TPKU'
// Opens the SyncUp "Engineering onboarding guide" (the lesson uses an Employee Onboarding page), opens More actions
// and hovers Export. Nothing is exported. Byline names are fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { fakePeopleLinks, itemTexts, moreActionsMenu, openMoreActions, PAGE } from "../lib/b3-conf";
import { fakeByline, hideBackToTop, hideTooltips } from "../lib/b2-editor";
import { dimWithOutline, hideSideButtons, openPageOf } from "../lib/b4-cspace";

const exportItem = (page: Page) => moreActionsMenu(page).getByRole("menuitem", { name: /^Export/ }).first();
const pdfItem = (page: Page) => page.getByRole("menuitem", { name: /PDF/ }).or(page.getByRole("button", { name: /Export to PDF/ })).first();
const subMenu = (page: Page) => pdfItem(page).locator('xpath=ancestor::*[@role="menu" or @role="dialog" or @role="group"][1]');

runRecipe({
  file: "AUC-409-2",
  assetId: "AT1TPKU",
  title: "AUC-409 #2 - Export submenu in More actions",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
    await openMoreActions(page);
    await exportItem(page).hover();
    await pdfItem(page).waitFor({ timeout: 8_000 }).catch(() => {});
    // Opening the submenu with a click when hovering does not (it only opens the list of formats)
    if (!(await pdfItem(page).isVisible().catch(() => false))) await exportItem(page).click();
    await pdfItem(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideTooltips(page);
    await hideSideButtons(page);
    await dimWithOutline(page, [moreActionsMenu(page), subMenu(page)], [pdfItem(page)]);
  },

  // Byline dates and read counts change
  mask: (page) => [page.locator('[data-testid="badge-style-analytics-byline"]'), page.getByText(/^(Last updated|Published|Edited|Updated) |^Unpublished changes$/).first()],

  async checks(page, c) {
    await c.check("Export submenu: Export to Word, Export to PDF", async () => {
      const have = await itemTexts(subMenu(page).getByRole("menuitem").or(subMenu(page).getByRole("button")));
      const ok = have.some((t) => /^Export to PDF/.test(t)) && have.some((t) => /^Export to Word/.test(t));
      return { pass: ok, detail: `Submenu: ${have.join(", ")}` };
    });

    await c.check("Export in the More actions menu", async () => {
      const t = (await exportItem(page).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: !!t, detail: t ? `Item: ${t}` : "No Export item" };
    });

    await c.check("More actions items around Export: Duplicate, Move, Convert, Archive and delete", async () => {
      const have = await itemTexts(moreActionsMenu(page).getByRole("menuitem"));
      const missing = ["Duplicate", "Move", "Convert", "Archive and delete"].filter((w) => !have.some((h) => h.startsWith(w)));
      return { pass: !missing.length, detail: `Items: ${have.join(", ")}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}` };
    });
  },
});
