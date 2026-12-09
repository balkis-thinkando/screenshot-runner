// Lesson:  AUC-1425 - Organize Confluence space content
//          https://community.atlassian.com/learning/lesson/organize-confluence-space-content
// Image:   #2, section "Use labels to group pages to manage and find them more easily" (the bottom of a page: Add a
//          comment, the label AUDIT, Add a reaction; the label outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT14QG1.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QG1'
// Opens "Restricted budget notes (test)" in SyncUp (label "audit", batch 5 test data, 8 Dec 2026); the page is short,
// so its footer with the label shows without scrolling. Nothing is clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, openB5Page, scrollToTop } from "../lib/b5-conf";

const main = (page: Page) => page.locator("#AkMainContent");
const label = (page: Page) => main(page).getByRole("button", { name: "audit", exact: true }).or(main(page).getByRole("link", { name: "audit", exact: true })).first();
const comment = (page: Page) => main(page).getByRole("button", { name: /Add a (general )?comment/ }).first();

runRecipe({
  file: "AUC-1425-2",
  assetId: "AT14QG1",
  title: "AUC-1425 #2 - Page label at the bottom of a page",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.restricted);
    await label(page).waitFor({ timeout: 30_000 });
    // Bring the footer up as in the lesson (no-op when the page is short)
    await scrollToTop(page, comment(page), 560);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [label(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Label audit in the page footer", async () => {
      const t = (await label(page).innerText().catch(() => "")).trim();
      return { pass: t.toLowerCase() === "audit", detail: t ? `Label: ${t}` : "No audit label" };
    });

    await c.check("Label shown in capitals, as a tag (lesson: AUDIT)", async () => {
      const tt = await label(page).evaluate((e) => getComputedStyle(e).textTransform + "/" + getComputedStyle(e.querySelector("span") ?? e).textTransform).catch(() => "");
      return { pass: /uppercase/.test(tt), detail: `Text transform: ${tt || "unknown"}` };
    });

    await c.check("Add a comment on the left of the footer", async () => {
      const t = (await comment(page).innerText().catch(() => "")).trim();
      return { pass: t === "Add a comment", detail: t ? `Comment button: ${t}` : "Missing" };
    });

    await c.check("Add a reaction next to the label", async () => {
      const v = await main(page).getByRole("button", { name: /Add a reaction/ }).last().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
