// Lesson:  AUC-1744 - Grant and remove access to Confluence spaces
//          https://community.atlassian.com/learning/lesson/grant-and-remove-access-to-confluence-spaces
// Image:   #4, section "Spot page restrictions" (a restricted page: the Share button with a red lock, outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14QEM.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QEM'
// Opens "Restricted budget notes (test)" in SyncUp (view and edit restricted to the test account, batch 5 test data,
// 8 Dec 2026). Nothing is clicked. The publish time is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, openB5Page } from "../lib/b5-conf";

const share = (page: Page) => page.locator("#AkMainContent").getByRole("button", { name: /^Share/ }).first();
const copyLink = (page: Page) => page.locator("#AkMainContent").getByRole("button", { name: "Copy link" }).first();

runRecipe({
  file: "AUC-1744-4",
  assetId: "AT14QEM",
  title: "AUC-1744 #4 - Share button with a red lock on a restricted page",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.restricted);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [[share(page), copyLink(page)]]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [page.locator("#AkMainContent").getByText(/^(Published|Updated) /).first()],

  async checks(page, c) {
    await c.check("Share button says the page is restricted", async () => {
      const label = (await share(page).getAttribute("aria-label").catch(() => null)) ?? (await share(page).innerText());
      return { pass: /Restricted/i.test(label), detail: `Share button: ${label.slice(0, 80)}` };
    });

    await c.check("Lock icon on the Share button is red", async () => {
      const color = await share(page).locator("svg").first().evaluate((s) => getComputedStyle(s).color).catch(() => "");
      const m = /rgb\((\d+), (\d+), (\d+)/.exec(color);
      const red = !!m && Number(m[1]) > 150 && Number(m[2]) < 110 && Number(m[3]) < 110;
      return { pass: red, detail: `Icon colour: ${color || "unknown"}` };
    });

    await c.check("Copy link button next to Share", async () => {
      const v = await copyLink(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Edit and More actions buttons in the page header", async () => {
      const edit = await page.locator("#AkMainContent").getByRole("link", { name: /Edit/ }).or(page.locator("#AkMainContent").getByRole("button", { name: /^Edit/ })).first().isVisible().catch(() => false);
      const more = await page.locator("#AkMainContent").getByRole("button", { name: "More actions", exact: true }).first().isVisible().catch(() => false);
      return { pass: edit && more, detail: `Edit: ${edit}; More actions: ${more}` };
    });
  },
});
