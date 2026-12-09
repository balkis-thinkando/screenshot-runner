// Lesson:  AUC-403 - Create pages in Confluence
//          https://community.atlassian.com/learning/lesson/how-to-create-a-page-in-confluence
// Image:   #6, section "Publish and update pages" (a new draft with only a title, "Saved"; the Publish button
//          outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/136367w2vuf51h5x24mpys8b05w7513a.png
// Recipe:  public.screenshot_recipes where asset_id = '136367w2vuf51h5x24mpys8b05w7513a'
// Opens the never-published draft "Team kickoff (test)" in SyncUp (batch 5 test data, 8 Dec 2026; its title is filled,
// the body is empty). Nothing is typed, clicked or published. The save status ("Saved" in the lesson, "Edited ... ago"
// for a draft opened later) is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { hideTooltips, mainToolbar } from "../lib/b2-editor";
import { B5, confPeopleTweaks, openDraftEditor } from "../lib/b5-conf";

const publish = (page: Page) => page.getByRole("button", { name: /^Publish/ }).first();
const status = (page: Page) => page.getByText(/^(Saved|Saving|Edited .* ago|Draft saved.*)$/).first();

runRecipe({
  file: "AUC-403-6",
  assetId: "136367w2vuf51h5x24mpys8b05w7513a",
  title: "AUC-403 #6 - Publish button on a new page",
  product: "confluence",

  async navigate(page, s) {
    await openDraftEditor(page, s);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await hideTooltips(page);
    await dimAreas(page, [publish(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [status(page)],

  async checks(page, c) {
    await c.check("Publish... button (a draft is published, not updated)", async () => {
      const t = (await publish(page).innerText()).trim();
      return { pass: t === "Publish...", detail: `Button: ${t}` };
    });

    await c.check("Close, Share and copy link next to Publish", async () => {
      const close = await page.getByRole("button", { name: "Close", exact: true }).first().isVisible().catch(() => false);
      const share = await page.getByRole("button", { name: /^Share/ }).first().isVisible().catch(() => false);
      const link = await page.getByRole("button", { name: "Copy link" }).first().isVisible().catch(() => false);
      return { pass: close && share && link, detail: `Close: ${close}; Share: ${share}; Copy link: ${link}` };
    });

    await c.check("Draft title in the title field", async () => {
      const v = await page.getByRole("textbox", { name: /New page|Give this page a title/ }).first().inputValue().catch(() => "");
      return { pass: v === B5.draft.title, detail: `Title field: "${v}"` };
    });

    await c.check("Save status next to the editor avatars (lesson: Saved)", async () => {
      const t = (await status(page).innerText().catch(() => "")).trim();
      return { pass: t === "Saved", detail: t ? `Status: ${t}` : "No save status shown next to the avatars" };
    });

    await c.check("Editor toolbar under the header", async () => {
      const n = await mainToolbar(page).locator("button:visible").count();
      return { pass: n > 8, detail: `${n} toolbar buttons` };
    });
    await c.check("Template and element buttons under the empty page (lesson: 1-on-1 Meeting, ..., All templates, Table, Info panel)", async () => {
      const want = ["All templates", "Table", "Info panel", "Table of contents", "More elements"];
      const have = [];
      for (const w of want) if (await page.getByRole("button", { name: w, exact: true }).first().isVisible().catch(() => false)) have.push(w);
      const rovo = await page.getByRole("textbox", { name: /Describe or select what you want to create/ }).isVisible().catch(() => false);
      return {
        pass: have.length === want.length && !rovo,
        detail: `Present: ${have.join(", ") || "none"}${rovo ? "; a Rovo box (Describe or select what you want to create) with template suggestions shows instead" : ""}`,
      };
    });
  },
});
