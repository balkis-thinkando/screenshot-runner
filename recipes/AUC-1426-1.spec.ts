// Lesson:  AUC-1426 - Export Confluence space content
//          https://community.atlassian.com/learning/lesson/export-confluence-space-content
// Image:   #1, Space settings > Look and feel > PDF export: the HTML boxes for Title, Header, Footer and PDF
//          stylesheet with Save and Discard changes, outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/273pv845j4u571j25cw52w71r856lnmb.png
// Recipe:  public.screenshot_recipes where asset_id = '273pv845j4u571j25cw52w71r856lnmb'
// Opens the PDF export formatting page of the SyncUp space settings (the lesson uses a Marketing space). Nothing
// is edited, saved or switched ("Switch to legacy formatting" changes the space setting, so it is never clicked).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, navLink, SPACE } from "../lib/b3-conf";
import { openSettingsPath } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const pdfLink = (page: Page) => navLink(page, "PDF export formatting").or(navLink(page, "PDF export")).first();

runRecipe({
  file: "AUC-1426-1",
  assetId: "273pv845j4u571j25cw52w71r856lnmb",
  title: "AUC-1426 #1 - Space PDF export formatting",
  product: "confluence",

  async navigate(page, s) {
    await openSettingsPath(page, s, `/spaces/${SPACE.key}/settings/look-and-feel/pdf-export`, "PDF export", "Look and feel");
    await main(page).getByRole("button", { name: "Save" }).waitFor({ timeout: 30_000 }).catch(() => {});
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    // The lesson outlines the editable area under the heading, down to Save
    const first = main(page).getByRole("heading", { name: /^(Title|Page options)$/ }).first();
    const save = main(page).getByRole("button", { name: "Save" }).first();
    if ((await first.isVisible().catch(() => false)) && (await save.isVisible().catch(() => false))) await dimAreas(page, [[first, save]]);
    else {
      // New formatting: the options form is taller than the window; outline what shows of it
      const parts = [first, main(page).getByText("Example preview", { exact: true }).first(), main(page).getByRole("checkbox", { name: "Page numbers" }).first()];
      const shown = [];
      for (const p of parts) if (await p.isVisible().catch(() => false)) shown.push(p);
      await dimAreas(page, [shown.length ? shown : [main(page)]]);
    }
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("HTML boxes: Title, Header, Footer, PDF stylesheet", async () => {
      const text = await main(page).innerText();
      const missing = ["Title", "Header", "Footer", "PDF stylesheet"].filter((t) => !new RegExp(`^${t}$`, "m").test(text));
      const legacy = await main(page).getByRole("button", { name: /Switch to legacy formatting/ }).isVisible().catch(() => false);
      return {
        pass: !missing.length,
        detail: missing.length
          ? `Missing: ${missing.join(", ")}.${legacy ? " The space uses the new PDF export formatting (Page options: page size, line spacing, font, margins, Page numbers, Table of contents, Header, Footer, title page toggles, example preview); the HTML editor is behind 'Switch to legacy formatting'." : ""}`
          : "All present",
      };
    });

    await c.check("Buttons: Save and Discard changes", async () => {
      const have = (await main(page).getByRole("button").allInnerTexts()).map((t) => t.trim());
      const save = have.includes("Save");
      const discard = have.includes("Discard changes");
      return { pass: save && discard, detail: `Save: ${save}; Discard changes: ${discard}${!discard && have.includes("Clear changes") ? " (now 'Clear changes')" : ""}` };
    });

    await c.check("Look and feel > PDF export selected in the sidebar", async () => {
      const name = ((await pdfLink(page).innerText().catch(() => "")) || "").trim();
      const cur = await pdfLink(page).getAttribute("aria-current").catch(() => null);
      return { pass: cur === "page" && name === "PDF export", detail: `Link "${name}", aria-current: ${cur}` };
    });
  },
});
